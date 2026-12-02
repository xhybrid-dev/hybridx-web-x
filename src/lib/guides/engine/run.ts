// src/lib/guides/engine/run.ts
//
// The drafting engine (docs/content-engine-plan.md, step 4): one step per tick
// of the hourly maintenance job, every stage saved before the next, so a
// failure or a timeout loses at most one stage and nothing publishes by
// accident. Publishing is never the engine's to do: it hands Jon a draft and
// stops.
//
// Each tick, in order:
//   1. advance an article already under way (see Stage): code checks (one fix
//      if they fail), the review, the writer's fix of every note, and a second
//      review if the first found something serious; or a revision Jon asked
//      for from his comments;
//   2. otherwise revise an article left "revising" without a run (older data);
//   3. otherwise suggest links from older articles to one Jon has approved
//      (backlinks.ts), one article per tick;
//   4. otherwise start a new draft from the topic queue, if the pipeline has
//      room: fewer than two waiting for review, and fewer than three waiting or
//      scheduled ahead, which keeps pace with three slots a week;
//   5. send any email that is due, within the email hours: reviews, reminders
//      and link suggestions.
//
// Jon can also move an article on himself, from its admin page, one stage per
// request (stepArticle), draft a topic at once (draftTopicNow), and send an
// article back to the writer the moment he has commented (startRevision):
// nothing he asks for waits for the hour.
//
// At most MODEL_CALLS_PER_TICK model calls per tick, to stay well inside the
// job's time limit. Off unless CONTENT_ENGINE_MODE is "on"; the admin Pause
// switch stops drafting, revising and emails without a deploy. A lease lock
// keeps two overlapping ticks from working the same article.
//
// The model calls and the email sender are passed in (EngineDeps), so this file
// can be tested with stand-ins and never imports a model SDK itself.
//
// The request running a tick may be cut off by the platform at any point, so
// every model call is counted before it starts (a cut-off call counts as a
// failed try), no new call starts late in a tick, and the next tick recovers
// anything left half-done: a topic stuck "drafting" goes back in the queue, a
// draft saved without its run gets one.
//
// A draft that throws counts against its topic only if the writer still
// answers a one-word ping, so an outage leaves the queue as it was. Whatever
// a run did or held back on, out of time included, goes in its note for the
// admin; /api/admin/engine-check turns that into a diagnosis (diagnose.ts).

import { adminFirestore } from '@/lib/firebase-admin';
import { SEASON } from '@/lib/facts';
import {
  linkSources,
  listBacklinkStates,
  listProposals,
  proposalsFrom,
  saveBacklinkState,
  saveProposals,
  targetsNeedingLinks,
  withSourceTitles,
  type BacklinkState,
} from '../backlinks';
import { checkDraft, type CheckResult, type Issue } from '../checks';
import type { EngineEmail, ReviewEmailKind } from '../email';
import { inEmailHours } from '../email';
import { ensureQueueSeeded, listTopics, nextTopic, setTopic, type Topic } from '../queue';
import { slugify } from '../review';
import type { EngineSettings } from '../slots';
import {
  getEngineSettings,
  getGuide,
  listAllGuides,
  listComments,
  listPublishedGuides,
  resolveComment,
  reviewAddress,
  saveGuide,
  updateGuideState,
} from '../store';
import { RESERVED_GUIDE_SLUGS } from '../topics';
import { GuideSchema, type Guide } from '../types';
import type { EngineModels, ModelReview, ReviewOutcome } from './models';
import { draftPrompt, editContext, fixPrompt, linkPrompt, revisePrompt, reviewPrompt, type BriefTopic } from './prompts';
import { applyEdits, toContent, type DraftContent } from './shape';

export const RUNS_COLLECTION = 'guideRuns';
const LOCK = { collection: 'contentSettings', id: 'engineLock' } as const;
const LOCK_MS = 10 * 60_000;
export const MODEL_CALLS_PER_TICK = 2;
const MAX_ATTEMPTS = 3;
const REMINDER_AFTER_MS = 3 * 86_400_000;
/** No model call starts later than this into a tick. */
export const CALL_WINDOW_MS = 25_000;
/** A topic still "drafting" after this was cut off, and goes back in the queue. */
const STALLED_AFTER_MS = 30 * 60_000;

/**
 * Where an article is in the pipeline. Each stage makes at most one model
 * call, so a stage fits in one request whether the hourly job or Jon's own
 * click runs it:
 *
 *   revise  the writer applies Jon's open comments (a revision only)
 *   check   the code checks; one writer fix if they fail
 *   review  the reviewer reads it (a later round is told its earlier notes)
 *   fix     the writer addresses the review notes, serious and minor, and any
 *           check problem left; a serious note sends it back to review, up
 *           to maxReviews rounds
 *   notify  ready for Jon: emailed by the hourly job, or shown at once when
 *           Jon is watching
 *   done
 */
export type Stage = 'revise' | 'check' | 'review' | 'fix' | 'notify' | 'done';

export interface Run {
  slug: string;
  topicId?: string;
  kind: 'draft' | 'revision';
  stage: Stage;
  /** Revision rounds from Jon's comments after the first draft. */
  round: number;
  checkFixes: number;
  /** Writer fixes after a review, in this run. */
  reviewFixes: number;
  /** Reviews done in this run. */
  reviewRound?: number;
  /** How many reviews this run may have: 2 for a draft, 0 or 1 for a revision, as Jon chose. */
  maxReviews?: number;
  /** The review round whose notes a fix was started for, so a cut-off fix is not retried. */
  fixedRound?: number;
  /** Failed model calls at the current stage. */
  attempts: number;
  checks?: CheckResult;
  review?: ReviewOutcome;
  /** The notes of earlier review rounds, oldest first, for the admin and for the re-review. */
  earlierReviews?: ReviewOutcome[];
  changedBlocks?: number[];
  gaveUp?: boolean;
  error?: string;
  /** Started from the admin, with Jon watching: no "ready" email when it finishes there. */
  startedBy?: 'jon' | 'engine';
  notifiedAt?: string;
  reminderSentAt?: string;
  updatedAt: string;
}

/** Stages in which the engine still has work to do on an article. */
export const ACTIVE_STAGES: Stage[] = ['revise', 'check', 'review', 'fix'];
export const DRAFT_REVIEWS = 2;

export interface EngineDeps {
  models: EngineModels;
  send(email: EngineEmail): Promise<void>;
  now(): Date;
  /** Overrides CALL_WINDOW_MS, for tests. */
  callWindowMs?: number;
}

export function engineOn(): boolean {
  return process.env.CONTENT_ENGINE_MODE === 'on';
}

/* ── Storage ────────────────────────────────────────────────────────────── */

const clean = <T extends object>(o: T) => JSON.parse(JSON.stringify(o)) as T;

export async function getRun(slug: string): Promise<Run | null> {
  const snap = await adminFirestore.collection(RUNS_COLLECTION).doc(slug).get();
  return snap.exists ? (snap.data() as Run) : null;
}

async function saveRun(run: Run, now: Date): Promise<void> {
  await adminFirestore.collection(RUNS_COLLECTION).doc(run.slug).set(clean({ ...run, updatedAt: now.toISOString() }));
}

async function runsAt(stage: Run['stage']): Promise<Run[]> {
  const snap = await adminFirestore.collection(RUNS_COLLECTION).where('stage', '==', stage).get();
  return snap.docs.map((d) => d.data() as Run);
}

async function takeLock(now: Date, ms = LOCK_MS): Promise<boolean> {
  const ref = adminFirestore.collection(LOCK.collection).doc(LOCK.id);
  return adminFirestore.runTransaction(async (tx) => {
    const snap = await tx.get(ref);
    const until = Number((snap.data() as { lockedUntil?: number } | undefined)?.lockedUntil ?? 0);
    if (until > now.getTime()) return false;
    tx.set(ref, { lockedUntil: now.getTime() + ms });
    return true;
  });
}

/* ── What the last run did ──────────────────────────────────────────────── */

const STATUS = { collection: 'contentSettings', id: 'engineStatus' } as const;

export interface EngineStatus {
  at: string;
  /** Why the run did nothing at all (paused). */
  skipped?: string;
  /** What threw, if the run failed. */
  error?: string;
  /** What it did or why it held back, one line each. Empty: nothing was due. */
  log: string[];
}

/** Best effort: noting a run must never fail the run. */
async function saveStatus(status: EngineStatus): Promise<void> {
  try {
    await adminFirestore.collection(STATUS.collection).doc(STATUS.id).set(clean(status));
  } catch (e) {
    console.error('[guides/engine] could not record the run:', message(e));
  }
}

/** The last run's note, for the admin queue. Null before the first run. */
export async function getEngineStatus(): Promise<EngineStatus | null> {
  const snap = await adminFirestore.collection(STATUS.collection).doc(STATUS.id).get();
  return snap.exists ? (snap.data() as EngineStatus) : null;
}

/** When the lease lock lapses, in epoch ms; 0 when free. For the engine check. */
export async function getLockedUntil(): Promise<number> {
  const snap = await adminFirestore.collection(LOCK.collection).doc(LOCK.id).get();
  return Number((snap.data() as { lockedUntil?: number } | undefined)?.lockedUntil ?? 0);
}

/** Runs not yet finished (checks, review, or an email still to send). For the engine check. */
export async function listActiveRuns(): Promise<Run[]> {
  return [...(await listInFlight()), ...(await runsAt('notify'))];
}

/** Runs the engine still has work to do on. */
export async function listInFlight(): Promise<Run[]> {
  return (await Promise.all(ACTIVE_STAGES.map(runsAt))).flat();
}

async function releaseLock(): Promise<void> {
  await adminFirestore.collection(LOCK.collection).doc(LOCK.id).set({ lockedUntil: 0 });
}

/* ── Helpers ────────────────────────────────────────────────────────────── */

const contentOf = (g: Guide): DraftContent => ({ title: g.title, description: g.description, point: g.point, blocks: g.blocks });
const sameContent = (a: DraftContent, b: DraftContent) => JSON.stringify(a) === JSON.stringify(b);
const message = (e: unknown) => (e instanceof Error ? e.message : String(e)).slice(0, 300);

/** What the schema says about a candidate article, as fixable issues. */
function schemaIssues(candidate: Record<string, unknown>, now: Date): Issue[] {
  const result = GuideSchema.safeParse({ ...candidate, revision: 1, updatedAt: now.toISOString() });
  if (result.success) return [];
  return result.error.issues.slice(0, 15).map((i) => {
    const [first, index, ...rest] = i.path;
    const block = first === 'blocks' && typeof index === 'number' ? index + 1 : undefined;
    return { code: 'schema', block, message: `${block ? rest.join('.') || 'block' : i.path.join('.')}: ${i.message}` };
  });
}

/** Saves new content for an article as its next revision, keeping its status. */
async function saveContent(guide: Guide, content: DraftContent, now: Date): Promise<Guide> {
  const { revision: _r, updatedAt: _u, ...rest } = guide;
  return saveGuide({ ...rest, ...content }, now);
}

/** 1-based blocks that differ between two versions. */
export function changedBlocks(before: Guide['blocks'], after: Guide['blocks']): number[] {
  const out: number[] = [];
  for (let i = 0; i < Math.max(before.length, after.length); i++) {
    if (JSON.stringify(before[i]) !== JSON.stringify(after[i])) out.push(i + 1);
  }
  return out;
}

async function uniqueSlug(title: string): Promise<string> {
  let base = slugify(title) || 'article';
  if ((RESERVED_GUIDE_SLUGS as readonly string[]).includes(base)) base = `${base}-guide`;
  let slug = base;
  for (let n = 2; await getGuide(slug); n++) slug = `${base.slice(0, 76)}-${n}`;
  return slug;
}

async function briefTopicFor(run: Pick<Run, 'topicId'>, guide: Guide): Promise<BriefTopic & Partial<Pick<Topic, 'search'>>> {
  const topic = run.topicId ? (await listTopics()).find((t) => t.id === run.topicId) : undefined;
  return topic ?? { question: guide.title, pillar: guide.pillar, proof: 'any' };
}

/** The searches a topic came from, as typed into Google: a title must not be one of them word for word. */
export function searchedAs(topic: Pick<BriefTopic, 'question' | 'source'> & Partial<Pick<Topic, 'search'>>): string[] {
  return [...(topic.source === 'search' ? [topic.question] : []), ...(topic.search?.queries ?? [])];
}

/* ── The stages ─────────────────────────────────────────────────────────── */

interface Tick {
  deps: EngineDeps;
  now: Date;
  calls: number;
  /** The calls this tick started with: a review starts only on a full budget, so the fix it may ask for fits too. */
  budget: number;
  /** Wall-clock start, for the call window: real time, not the injected clock. */
  startedMs: number;
  published: Guide[];
  /** Articles on their way to publishing: a draft is checked against these too, so it cannot duplicate one still waiting for review. */
  pipeline: Guide[];
  log: string[];
  /** Set once the call window has closed, so the log says so once. */
  outOfTime?: boolean;
}

async function newTick(deps: EngineDeps, now: Date, calls: number): Promise<Tick> {
  return {
    deps,
    now,
    calls,
    budget: calls,
    startedMs: Date.now(),
    published: await listPublishedGuides(now.getTime()),
    pipeline: (await listAllGuides()).filter((g) => ['awaiting_review', 'revising', 'scheduled'].includes(g.status)),
    log: [],
  };
}

/** The note a run leaves when the call window closed on it. */
export const OUT_OF_TIME = 'stopped starting model calls';

/**
 * Takes one model call from the tick's budget, if there is budget and time
 * left. Running out of time is noted: a run that is always too slow to reach
 * its model call otherwise looks exactly like one with nothing to do.
 */
const spend = (t: Tick) => {
  if (t.calls <= 0) return false;
  const elapsed = Date.now() - t.startedMs;
  const window = t.deps.callWindowMs ?? CALL_WINDOW_MS;
  if (elapsed >= window) {
    if (!t.outOfTime) t.log.push(`${OUT_OF_TIME} ${Math.round(elapsed / 1000)} s into the run (none starts after ${Math.round(window / 1000)} s)`);
    t.outOfTime = true;
    return false;
  }
  t.calls--;
  return true;
};

/**
 * Low value is never publishable, whatever verdict the model gave: it is a
 * serious problem, so the writer gets another go and the reviewer a second
 * reading (run.ts sends serious notes back).
 */
export function valueGate(r: ModelReview): ModelReview {
  if (r.value !== 'low') return r;
  const notes = r.notes.some((n) => n.severity === 'serious')
    ? r.notes
    : [{ block: 0, quote: '', problem: 'Low value: generic, or nothing the athlete would do differently. Add the non-obvious insight and a concrete thing to do this week.', severity: 'serious' as const }, ...r.notes].slice(0, 10);
  return { ...r, verdict: 'needs-fixes', notes };
}

const notesOf = (r: ReviewOutcome | undefined) => (r && !('skipped' in r) ? r.notes : []);

/**
 * Takes a run as far as the tick's model budget allows, one stage at a time
 * (see Stage). Every stage is saved before the next, and every model call is
 * counted before it starts.
 */
async function advance(run: Run, guide: Guide, t: Tick): Promise<void> {
  const topic = await briefTopicFor(run, guide);
  // A fix needs the topic and the facts, not the whole brief again.
  const context = () => editContext(topic, t.published, { links: false });
  const maxReviews = run.maxReviews ?? (run.kind === 'draft' ? DRAFT_REVIEWS : 1);

  for (;;) {
    if (run.stage === 'revise') {
      const revised = await reviseStage(run, guide, topic, t);
      if (!revised) return;
      guide = revised;
      continue;
    }

    if (run.stage === 'check') {
      const checks = checkDraft(guide, t.published, { fromModel: true, inProgress: t.pipeline, searchedAs: searchedAs(topic) });
      if (checks.errors.length && run.checkFixes < 1 && spend(t)) {
        run.checkFixes++;
        await saveRun(run, t.now); // counted first: a cut-off fix is not retried every hour
        try {
          const fixed = applyEdits(contentOf(guide), await t.deps.models.edit(fixPrompt(context(), contentOf(guide), checks.errors)));
          if (sameContent(fixed, contentOf(guide))) {
            t.log.push(`${run.slug}: the fix for ${checks.errors.length} check problem(s) changed nothing`);
          } else if (!schemaIssues({ ...guide, ...fixed }, t.now).length) {
            guide = await saveContent(guide, fixed, t.now);
            t.log.push(`${run.slug}: fixed ${checks.errors.length} check problem(s)`);
            continue;
          }
        } catch (e) {
          run.error = `fix after checks failed: ${message(e)}`;
        }
      }
      run.checks = checks;
      run.stage = (run.reviewRound ?? 0) < maxReviews ? 'review' : 'notify';
      await saveRun(run, t.now);
      continue;
    }

    if (run.stage === 'review') {
      if (t.deps.models.canReview && !t.deps.models.canReview()) {
        run.review = { skipped: 'no reviewer is set up' };
        run.stage = 'notify';
      } else if (run.attempts >= MAX_ATTEMPTS) {
        run.review = { skipped: `the review did not finish after ${MAX_ATTEMPTS} tries` };
        run.stage = 'notify';
      } else {
        // A review starts only on a full budget, so that it and the fix it
        // may ask for fit in one hourly tick.
        if (t.calls < t.budget || !spend(t)) return;
        run.attempts++;
        await saveRun(run, t.now); // counted first: a cut-off review counts as a try
        const earlier = notesOf(run.review).length ? (run.review as ModelReview) : undefined;
        try {
          const raw = await t.deps.models.review(
            reviewPrompt(topic.question, guide.pillar, contentOf(guide), { earlier, flagged: run.checks?.errors ?? [] }),
          );
          const review = 'skipped' in raw ? raw : valueGate(raw);
          if (run.review) run.earlierReviews = [...(run.earlierReviews ?? []), run.review];
          run.review = review;
          run.attempts = 0;
          run.reviewRound = (run.reviewRound ?? 0) + 1;
          run.stage = 'fix';
          const n = notesOf(review);
          t.log.push(`${run.slug}: review ${run.reviewRound}${'value' in review && review.value ? ` (value ${review.value})` : ''}: ${n.length ? `${n.filter((x) => x.severity === 'serious').length} serious, ${n.filter((x) => x.severity === 'minor').length} minor` : 'nothing to fix'}`);
        } catch (e) {
          run.error = `review failed: ${message(e)}`;
          if (run.attempts < MAX_ATTEMPTS) {
            await saveRun(run, t.now);
            return;
          }
          run.review = { skipped: `the review failed ${MAX_ATTEMPTS} times (${message(e)})` };
          run.stage = 'notify';
        }
      }
      await saveRun(run, t.now);
      continue;
    }

    if (run.stage === 'fix') {
      // The writer gets another go at everything the reviewer said, serious
      // and minor, in one edit, with any check problem still standing. Check
      // problems alone had their fix at the check stage: no second call for them.
      const notes = notesOf(run.review);
      const leftovers = run.checks?.errors ?? [];
      const round = run.reviewRound ?? 0;
      let changed = false;
      if (notes.length && run.fixedRound !== round) {
        if (!spend(t)) return;
        run.fixedRound = round;
        run.reviewFixes++;
        await saveRun(run, t.now); // counted first: a cut-off fix is not retried
        const problems = [
          ...leftovers.map((i) => ({ block: i.block, message: i.message })),
          ...notes.map((n) => ({ block: n.block || undefined, message: `${n.severity === 'serious' ? 'SERIOUS' : 'Minor'}: "${n.quote}": ${n.problem}` })),
        ];
        try {
          const fixed = applyEdits(contentOf(guide), await t.deps.models.edit(fixPrompt(context(), contentOf(guide), problems)));
          const issues = schemaIssues({ ...guide, ...fixed }, t.now);
          if (sameContent(fixed, contentOf(guide))) {
            t.log.push(`${run.slug}: the fix for ${problems.length} review note(s) changed nothing`);
          } else if (issues.length) {
            run.error = `the fix after review did not fit the article format: ${issues[0].message}`;
          } else {
            const before = guide.blocks;
            guide = await saveContent(guide, fixed, t.now);
            run.checks = checkDraft(guide, t.published, { fromModel: true, inProgress: t.pipeline, searchedAs: searchedAs(topic) });
            run.changedBlocks = [...new Set([...(run.changedBlocks ?? []), ...changedBlocks(before, guide.blocks)])].sort((a, b) => a - b);
            changed = true;
            t.log.push(`${run.slug}: the writer addressed ${problems.length} review note(s)`);
          }
        } catch (e) {
          run.error = `fix after review failed: ${message(e)}`;
        }
      }
      // Back to the reviewer only if something serious was found, the writer
      // changed the article, and a round is left. Minor notes are trusted to the fix.
      const serious = notes.some((n) => n.severity === 'serious');
      run.stage = serious && changed && round < maxReviews ? 'review' : 'notify';
      await saveRun(run, t.now);
      continue;
    }

    if (run.stage === 'notify') {
      if (guide.status === 'drafting' || guide.status === 'revising') {
        await updateGuideState(guide.slug, { status: 'awaiting_review' });
      }
      await saveRun(run, t.now);
    }
    return;
  }
}

/** The writer applies Jon's open comments. Returns the revised article, or null if it stopped. */
async function reviseStage(run: Run, guide: Guide, topic: BriefTopic, t: Tick): Promise<Guide | null> {
  const comments = (await listComments(guide.slug)).filter((c) => c.status === 'open');
  if (!comments.length) {
    await updateGuideState(guide.slug, { status: 'awaiting_review' });
    run.stage = 'done';
    await saveRun(run, t.now);
    t.log.push(`${guide.slug}: no open comments, so nothing to revise`);
    return null;
  }
  if (run.attempts >= MAX_ATTEMPTS) {
    await updateGuideState(guide.slug, { status: 'awaiting_review' });
    run.gaveUp = true;
    run.error = run.error ?? `the revision did not finish after ${MAX_ATTEMPTS} tries`;
    run.stage = 'notify';
    await saveRun(run, t.now);
    t.log.push(`${guide.slug}: revision failed ${MAX_ATTEMPTS} times; handed back to Jon`);
    return null;
  }
  if (!spend(t)) return null;
  run.attempts++;
  await saveRun(run, t.now); // counted first: a cut-off revision counts as a try
  let revised: DraftContent;
  try {
    // Jon may ask for a link, so a revision is told which links are allowed.
    revised = applyEdits(contentOf(guide), await t.deps.models.edit(revisePrompt(editContext(topic, t.published, { links: true }), contentOf(guide), comments)));
  } catch (e) {
    run.error = `revision failed: ${message(e)}`;
    await saveRun(run, t.now);
    t.log.push(`${guide.slug}: ${run.error}`);
    return null;
  }
  const issues = schemaIssues({ ...guide, ...revised }, t.now);
  if (issues.length) {
    run.error = `the revision did not fit the article format: ${issues[0].message}`;
    await saveRun(run, t.now);
    t.log.push(`${guide.slug}: ${run.error}`);
    return null;
  }
  const saved = await saveContent(guide, revised, t.now);
  await Promise.all(comments.map((c) => resolveComment(c.id)));
  run.changedBlocks = changedBlocks(guide.blocks, saved.blocks);
  run.attempts = 0;
  run.error = undefined;
  run.stage = 'check';
  await saveRun(run, t.now);
  t.log.push(`${guide.slug}: revision ${run.round} from ${comments.length} comment(s)`);
  return saved;
}

/** A new run that revises an article from Jon's open comments. */
function revisionRun(guide: Guide, previous: Run | null, opts: { reReview: boolean; by: 'jon' | 'engine' }): Run {
  return {
    slug: guide.slug,
    topicId: previous?.topicId,
    kind: 'revision',
    stage: 'revise',
    round: (previous?.round ?? 0) + 1,
    checkFixes: 0,
    reviewFixes: 0,
    reviewRound: 0,
    maxReviews: opts.reReview ? 1 : 0,
    attempts: 0,
    startedBy: opts.by,
    updatedAt: '',
  };
}

async function failTopic(topic: Topic, reason: string, t: Tick): Promise<void> {
  const failures = (topic.failures ?? 0) + 1;
  await setTopic(
    topic.id,
    failures >= 2
      ? { status: 'skipped', failures, lastError: reason, skipReason: `The drafting model could not produce a usable draft twice (${reason}).` }
      : { status: 'queued', failures, lastError: reason },
    t.now,
  );
  t.log.push(`topic "${topic.question}": ${reason}`);
}

/** The note a run leaves when the writer did not answer a one-word ping. */
export const WRITER_DOWN = 'the writer (Gemini) is not answering';

/**
 * A write that threw. It counts against the topic only if the writer still
 * answers a one-word ping: if it does not (a bad key, a spent quota, a retired
 * model), the topic goes back unchanged. Otherwise an outage of under three
 * days would skip the whole queue, two failures a topic, and stay that way
 * after the outage ended.
 */
async function writeFailed(topic: Topic, reason: string, t: Tick): Promise<void> {
  if (t.deps.models.ping && spend(t)) {
    try {
      await t.deps.models.ping();
    } catch (e) {
      await setTopic(topic.id, { status: 'queued', lastError: reason }, t.now);
      t.log.push(`${WRITER_DOWN}: ${message(e)}. "${topic.question}" stays in the queue, unchanged`);
      return;
    }
  }
  return failTopic(topic, reason, t);
}

/**
 * Drafts one topic: the next in the queue, or the one Jon asked for now. A
 * draft Jon asked for never counts a failure against its topic (he is there to
 * see it and try again) and stops after the write: his page takes it through
 * the checks and the review, step by step, where he can watch.
 */
async function draft(t: Tick, opts: { topic?: Topic; manual?: boolean } = {}): Promise<string | undefined> {
  await ensureQueueSeeded(t.now);
  const topic = opts.topic ?? (await nextTopic());
  if (!topic) {
    t.log.push('queue empty: nothing to draft');
    return;
  }
  if (!spend(t)) return;
  await setTopic(topic.id, { status: 'drafting' }, t.now);
  const brief = draftPrompt(topic, t.published);
  const failed = async (reason: string, wrote: boolean) => {
    if (opts.manual) {
      await setTopic(topic.id, { status: 'queued', lastError: reason }, t.now);
      t.log.push(`topic "${topic.question}": ${reason}`);
    } else if (wrote) await failTopic(topic, reason, t);
    else await writeFailed(topic, reason, t);
  };

  let content: DraftContent;
  try {
    content = toContent(await t.deps.models.write(brief));
  } catch (e) {
    await failed(message(e), false);
    return;
  }
  const slug = await uniqueSlug(content.title || topic.question);
  const candidate = () => ({ ...content, slug, status: 'drafting', pillar: topic.pillar });
  let issues = schemaIssues(candidate(), t.now);
  if (issues.length && spend(t)) {
    try {
      content = applyEdits(content, await t.deps.models.edit(fixPrompt(editContext(topic, t.published, { links: false }), content, issues)));
      issues = schemaIssues(candidate(), t.now);
    } catch (e) {
      await failed(message(e), true);
      return;
    }
  }
  if (issues.length) {
    await failed(`the draft did not fit the article format: ${issues[0].message}`, true);
    return;
  }

  const guide = await saveGuide({ ...content, slug, status: 'drafting', pillar: topic.pillar, season: SEASON }, t.now);
  // The run is saved with the article, so a cut-off from here on resumes.
  const run: Run = {
    slug,
    topicId: topic.id,
    kind: 'draft',
    stage: 'check',
    round: 0,
    checkFixes: 0,
    reviewFixes: 0,
    reviewRound: 0,
    maxReviews: DRAFT_REVIEWS,
    attempts: 0,
    startedBy: opts.manual ? 'jon' : 'engine',
    updatedAt: t.now.toISOString(),
  };
  await saveRun(run, t.now);
  await setTopic(topic.id, { status: 'drafted', guideSlug: slug, lastError: undefined }, t.now);
  t.log.push(`${slug}: drafted from "${topic.question}"`);
  if (!opts.manual) await advance(run, guide, t);
  return slug;
}


/**
 * Suggests links from older articles to the next approved article that has
 * none yet. Returns false if there was nothing to do, so the tick can draft
 * instead; true if it used the tick, whether or not the call succeeded.
 */
async function proposeLinks(guides: Guide[], t: Tick): Promise<boolean> {
  const states = await listBacklinkStates();
  const seen = new Set(states.filter((s) => s.status !== 'pending').map((s) => s.target));
  for (const target of targetsNeedingLinks(guides, seen, t.now)) {
    const state: BacklinkState = states.find((s) => s.target === target.slug) ?? { target: target.slug, status: 'pending', attempts: 0, proposed: 0, updatedAt: '' };
    const sources = linkSources(target, t.published);
    if (!sources.length) {
      await saveBacklinkState({ ...state, status: 'none', note: 'no published article is related enough' }, t.now);
      continue;
    }
    if (state.attempts >= MAX_ATTEMPTS) {
      await saveBacklinkState({ ...state, status: 'failed' }, t.now);
      t.log.push(`${target.slug}: gave up suggesting links after ${MAX_ATTEMPTS} tries`);
      continue;
    }
    if (!spend(t)) return true;
    const attempts = state.attempts + 1;
    await saveBacklinkState({ ...state, attempts }, t.now); // counted first: a cut-off call counts as a try
    try {
      const { proposals, refused } = proposalsFrom(target, sources, await t.deps.models.link(linkPrompt(target, sources)), t.now);
      await saveProposals(proposals);
      await saveBacklinkState(
        { ...state, attempts, status: proposals.length ? 'done' : 'none', proposed: proposals.length, note: refused.join('; ').slice(0, 500) || undefined },
        t.now,
      );
      t.log.push(`${target.slug}: ${proposals.length} link suggestion(s) from older articles${refused.length ? `; refused ${refused.length}: ${refused.join('; ')}` : ''}`);
    } catch (e) {
      await saveBacklinkState({ ...state, attempts, note: `link suggestions failed: ${message(e)}` }, t.now);
      t.log.push(`${target.slug}: link suggestions failed: ${message(e)}`);
    }
    return true;
  }
  return false;
}

/** Puts back what a cut-off tick left half-done. */
async function recoverStalled(t: Tick): Promise<void> {
  for (const topic of await listTopics()) {
    if (topic.status === 'drafting' && t.now.getTime() - Date.parse(topic.updatedAt) > STALLED_AFTER_MS) {
      await failTopic(topic, 'the drafting request was cut off before it finished', t);
    }
  }
  for (const guide of await listAllGuides()) {
    if (guide.status === 'drafting' && !(await getRun(guide.slug))) {
      const topicId = (await listTopics()).find((x) => x.guideSlug === guide.slug)?.id;
      await saveRun({ slug: guide.slug, topicId, kind: 'draft', stage: 'check', round: 0, checkFixes: 0, reviewFixes: 0, attempts: 0, updatedAt: '' }, t.now);
      t.log.push(`${guide.slug}: recovered a draft saved without its run`);
    }
  }
}

/** Where the pipeline stands, and whether it has room for another draft. */
export function pipelineStatus(guides: Pick<Guide, 'status' | 'publishAt'>[], now: Date): { room: boolean; waiting: number; ahead: number } {
  const waiting = guides.filter((g) => g.status === 'drafting' || g.status === 'awaiting_review' || g.status === 'revising').length;
  const ahead = guides.filter((g) => g.status === 'scheduled' && g.publishAt && Date.parse(g.publishAt) > now.getTime()).length;
  return { room: waiting < 2 && waiting + ahead < 3, waiting, ahead };
}

/** Whether the pipeline has room for another draft. */
export function pipelineHasRoom(guides: Pick<Guide, 'status' | 'publishAt'>[], now: Date): boolean {
  return pipelineStatus(guides, now).room;
}

async function sendDue(settings: EngineSettings, t: Tick): Promise<void> {
  if (!inEmailHours(t.now, settings)) return;
  const to = reviewAddress(settings);
  if (!to) {
    t.log.push('no review address: set one in settings or ADMIN_EMAILS');
    return;
  }
  const sendOne = async (run: Run, kind: ReviewEmailKind, patch: Partial<Run>) => {
    const guide = await getGuide(run.slug);
    // Already dealt with in admin (approved, turned down, deleted): no email.
    if (!guide || guide.status !== 'awaiting_review') {
      await saveRun({ ...run, ...patch }, t.now);
      return;
    }
    await t.deps.send({ kind, to, guide, checks: run.checks, review: run.review, changedBlocks: run.changedBlocks, error: run.error });
    await saveRun({ ...run, ...patch }, t.now);
    t.log.push(`${run.slug}: emailed (${kind})`);
  };

  for (const run of await runsAt('notify')) {
    const kind: ReviewEmailKind = run.gaveUp ? 'gave-up' : run.kind === 'revision' ? 'revised' : 'ready';
    await sendOne(run, kind, { stage: 'done', notifiedAt: t.now.toISOString() });
  }
  for (const run of await runsAt('done')) {
    if (run.reminderSentAt || !run.notifiedAt || t.now.getTime() - Date.parse(run.notifiedAt) < REMINDER_AFTER_MS) continue;
    if ((await getGuide(run.slug))?.status !== 'awaiting_review') continue;
    await sendOne(run, 'reminder', { reminderSentAt: t.now.toISOString() });
  }

  for (const state of await listBacklinkStates()) {
    if (state.status !== 'done' || state.emailedAt) continue;
    const guide = await getGuide(state.target);
    const waiting = (await listProposals({ target: state.target })).filter((p) => p.status === 'proposed');
    // Already decided in admin, or the article is gone: no email.
    if (guide && waiting.length) {
      await t.deps.send({ kind: 'links', to, guide, proposals: await withSourceTitles(waiting) });
      t.log.push(`${state.target}: emailed ${waiting.length} link suggestion(s)`);
    }
    await saveBacklinkState({ ...state, emailedAt: t.now.toISOString() }, t.now);
  }
}

/** One tick of the engine. Called by the hourly maintenance job. */
export async function runEngineStep(deps: EngineDeps): Promise<{ skipped?: string; log?: string[] }> {
  if (!engineOn()) return { skipped: 'CONTENT_ENGINE_MODE is not "on"' };
  const now = deps.now();
  if (!(await takeLock(now))) return { skipped: 'another tick is running' };
  try {
    const settings = await getEngineSettings();
    if (settings.paused) {
      await saveStatus({ at: now.toISOString(), skipped: 'paused in settings', log: [] });
      return { skipped: 'paused in settings' };
    }
    const t = await newTick(deps, now, MODEL_CALLS_PER_TICK);
    await recoverStalled(t);

    const inFlight = await listInFlight();
    if (inFlight.length) {
      for (const run of inFlight) {
        const guide = await getGuide(run.slug);
        if (guide && t.calls > 0) await advance(run, guide, t);
      }
    } else {
      const guides = await listAllGuides();
      // An article left "revising" without a run (from before revisions were
      // started by a button) is revised as it always was, review included.
      const revising = guides.find((g) => g.status === 'revising');
      if (revising) {
        const run = revisionRun(revising, await getRun(revising.slug), { reReview: true, by: 'engine' });
        await saveRun(run, now);
        await advance(run, revising, t);
      } else if (await proposeLinks(guides, t)) {
        // One stage per tick: the draft waits for the next one.
      } else if (pipelineHasRoom(guides, now)) await draft(t);
      else t.log.push('pipeline full: waiting for review or for slots to pass');
    }

    await sendDue(settings, t);
    await saveStatus({ at: now.toISOString(), log: t.log });
    return { log: t.log };
  } catch (e) {
    // The hourly job reports a thrown error in its own response, which nobody
    // reads. Keep it where the admin shows it.
    await saveStatus({ at: now.toISOString(), error: message(e), log: [] });
    throw e;
  } finally {
    await releaseLock();
  }
}

/* ── Run from the admin, with Jon watching ──────────────────────────────── */
//
// The same stages, one model call per request, started by Jon's own POST (a
// server action: no GET changes anything). Neither the engine switch nor the
// Pause setting stops these: they hold back only what the engine does on its
// own. The lease lock is shared with the hourly job, held for a shorter time,
// so a request cut off mid-call blocks the next for minutes, not ten.

const STEP_LOCK_MS = 3 * 60_000;

export class EngineRequestError extends Error {}

/** The answer to one step from the admin. */
export interface StepResult {
  /** Where the article is now; null when it has no run. */
  stage: Stage | null;
  /** True if this step moved the article on. False with no error: nothing was due. */
  progressed: boolean;
  /** The hourly job (or another tab) is working: try again shortly. */
  busy?: boolean;
  /** What went wrong in this step, if anything. */
  error?: string;
  log: string[];
}

/**
 * Jon asks for a revision from his open comments, now. Optionally the
 * reviewer reads it again afterwards; by default it does not, since Jon is the
 * reviewer of a revision he asked for, and the reviewer is the costly call.
 */
export async function startRevision(slug: string, opts: { reReview: boolean }, now = new Date()): Promise<void> {
  const guide = await getGuide(slug);
  if (!guide) throw new EngineRequestError('That article does not exist.');
  if (guide.status !== 'awaiting_review') {
    throw new EngineRequestError(`Only an article waiting for your review can be sent for revision; this one is ${guide.status.replace('_', ' ')}.`);
  }
  const open = (await listComments(slug)).filter((c) => c.status === 'open');
  if (!open.length) throw new EngineRequestError('Write at least one comment first: the writer revises from your open comments.');
  await saveRun(revisionRun(guide, await getRun(slug), { reReview: opts.reReview, by: 'jon' }), now);
  await updateGuideState(slug, { status: 'revising' });
}

/** Jon asks the reviewer to read an article again (after his own edits, say), and the writer to address what it finds. */
export async function startReReview(slug: string, now = new Date()): Promise<void> {
  const guide = await getGuide(slug);
  if (!guide) throw new EngineRequestError('That article does not exist.');
  if (guide.status !== 'awaiting_review') throw new EngineRequestError('Only an article waiting for your review can be sent to the reviewer.');
  const previous = await getRun(slug);
  await saveRun(
    {
      slug,
      topicId: previous?.topicId,
      kind: 'revision',
      stage: 'check',
      round: previous?.round ?? 0,
      checkFixes: 0,
      reviewFixes: 0,
      reviewRound: 0,
      maxReviews: 1,
      attempts: 0,
      startedBy: 'jon',
      updatedAt: '',
    },
    now,
  );
  await updateGuideState(slug, { status: 'revising' });
}

/** Moves one article on by one stage (one model call at most). */
export async function stepArticle(slug: string, deps: EngineDeps): Promise<StepResult> {
  const now = deps.now();
  if (!(await takeLock(now, STEP_LOCK_MS))) return { stage: null, progressed: false, busy: true, log: [] };
  try {
    const run = await getRun(slug);
    const guide = await getGuide(slug);
    if (!run || !guide) return { stage: run?.stage ?? null, progressed: false, log: [] };
    if (!ACTIVE_STAGES.includes(run.stage)) {
      if (run.stage === 'notify') await finishQuietly(run, now);
      return { stage: 'done', progressed: false, log: [] };
    }
    const key = (r: Run) => `${r.stage}/${r.reviewRound ?? 0}/${r.checkFixes}/${r.reviewFixes}/${r.attempts}`;
    const before = key(run);
    const errorBefore = run.error;
    const t = await newTick(deps, now, 1);
    await advance(run, guide, t);
    if (run.stage === 'notify') await finishQuietly(run, now);
    const failed = run.error && run.error !== errorBefore ? run.error : undefined;
    return {
      stage: run.stage === 'notify' ? 'done' : run.stage,
      progressed: key(run) !== before && !failed,
      error: failed,
      log: t.log,
    };
  } finally {
    await releaseLock();
  }
}

/** Jon is on the page: no "ready" email, but the reminder clock starts. */
async function finishQuietly(run: Run, now: Date): Promise<void> {
  const guide = await getGuide(run.slug);
  if (guide && (guide.status === 'drafting' || guide.status === 'revising')) await updateGuideState(run.slug, { status: 'awaiting_review' });
  run.stage = 'done';
  run.notifiedAt = now.toISOString();
  await saveRun(run, now);
}

/**
 * Drafts a queued topic now, at Jon's request, whatever the pipeline holds.
 * Only the write (and a format fix if needed): the checks and the review
 * follow as steps on the article's page.
 */
export async function draftTopicNow(topicId: string, deps: EngineDeps): Promise<{ slug?: string; busy?: boolean; error?: string }> {
  const now = deps.now();
  if (!(await takeLock(now, STEP_LOCK_MS))) return { busy: true };
  try {
    const topic = (await listTopics()).find((x) => x.id === topicId);
    if (!topic || topic.status !== 'queued') return { error: 'That topic is not in the queue any more.' };
    const t = await newTick(deps, now, 2);
    const slug = await draft(t, { topic, manual: true });
    return slug ? { slug } : { error: t.log.at(-1) ?? 'The writer did not produce a draft.' };
  } finally {
    await releaseLock();
  }
}
