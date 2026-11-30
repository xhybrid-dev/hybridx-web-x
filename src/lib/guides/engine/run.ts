// src/lib/guides/engine/run.ts
//
// The drafting engine (docs/content-engine-plan.md, step 4): one step per tick
// of the hourly maintenance job, every stage saved before the next, so a
// failure or a timeout loses at most one stage and nothing publishes by
// accident. Publishing is never the engine's to do: it hands Jon a draft and
// stops.
//
// Each tick, in order:
//   1. advance a draft already under way: code checks (one fix if they fail),
//      then the second-model review (one fix if it finds something serious);
//   2. otherwise revise an article Jon has commented on (at most three rounds);
//   3. otherwise suggest links from older articles to one Jon has approved
//      (backlinks.ts), one article per tick;
//   4. otherwise start a new draft from the topic queue, if the pipeline has
//      room: fewer than two waiting for review, and fewer than three waiting or
//      scheduled ahead, which keeps pace with three slots a week;
//   5. send any email that is due, within the email hours: reviews, reminders
//      and link suggestions.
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
import type { EngineModels, ReviewOutcome } from './models';
import { draftPrompt, editContext, fixPrompt, linkPrompt, revisePrompt, reviewPrompt, type BriefTopic } from './prompts';
import { applyEdits, toContent, type DraftContent } from './shape';

export const RUNS_COLLECTION = 'guideRuns';
const LOCK = { collection: 'contentSettings', id: 'engineLock' } as const;
const LOCK_MS = 10 * 60_000;
export const MODEL_CALLS_PER_TICK = 2;
export const MAX_REVISION_ROUNDS = 3;
const MAX_ATTEMPTS = 3;
const REMINDER_AFTER_MS = 3 * 86_400_000;
/** No model call starts later than this into a tick. */
export const CALL_WINDOW_MS = 25_000;
/** A topic still "drafting" after this was cut off, and goes back in the queue. */
const STALLED_AFTER_MS = 30 * 60_000;

export interface Run {
  slug: string;
  topicId?: string;
  kind: 'draft' | 'revision';
  stage: 'check' | 'review' | 'notify' | 'done';
  /** Revision rounds after the first draft. */
  round: number;
  checkFixes: number;
  reviewFixes: number;
  /** Failed model calls at the current stage. */
  attempts: number;
  checks?: CheckResult;
  review?: ReviewOutcome;
  changedBlocks?: number[];
  gaveUp?: boolean;
  error?: string;
  notifiedAt?: string;
  reminderSentAt?: string;
  updatedAt: string;
}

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

async function takeLock(now: Date): Promise<boolean> {
  const ref = adminFirestore.collection(LOCK.collection).doc(LOCK.id);
  return adminFirestore.runTransaction(async (tx) => {
    const snap = await tx.get(ref);
    const until = Number((snap.data() as { lockedUntil?: number } | undefined)?.lockedUntil ?? 0);
    if (until > now.getTime()) return false;
    tx.set(ref, { lockedUntil: now.getTime() + LOCK_MS });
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
  return [...(await runsAt('check')), ...(await runsAt('review')), ...(await runsAt('notify'))];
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

async function briefTopicFor(run: Pick<Run, 'topicId'>, guide: Guide): Promise<BriefTopic> {
  const topic = run.topicId ? (await listTopics()).find((t) => t.id === run.topicId) : undefined;
  return topic ?? { question: guide.title, pillar: guide.pillar, proof: 'any' };
}

/* ── The stages ─────────────────────────────────────────────────────────── */

interface Tick {
  deps: EngineDeps;
  now: Date;
  calls: number;
  /** Wall-clock start, for the call window: real time, not the injected clock. */
  startedMs: number;
  published: Guide[];
  /** Articles on their way to publishing: a draft is checked against these too, so it cannot duplicate one still waiting for review. */
  pipeline: Guide[];
  log: string[];
  /** Set once the call window has closed, so the log says so once. */
  outOfTime?: boolean;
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
 * Takes a run as far as the tick's model budget allows: checks (and one fix),
 * then review (and one fix), then ready to notify.
 */
async function advance(run: Run, guide: Guide, t: Tick): Promise<void> {
  const topic = await briefTopicFor(run, guide);
  // A fix needs the topic and the facts, not the whole brief again.
  const context = editContext(topic, t.published, { links: false });

  for (;;) {
    if (run.stage === 'check') {
      const checks = checkDraft(guide, t.published, { fromModel: true, inProgress: t.pipeline });
      if (checks.errors.length && run.checkFixes < 1 && spend(t)) {
        run.checkFixes++;
        await saveRun(run, t.now); // counted first: a cut-off fix is not retried every hour
        try {
          const fixed = applyEdits(contentOf(guide), await t.deps.models.edit(fixPrompt(context, contentOf(guide), checks.errors)));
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
      run.stage = 'review';
      await saveRun(run, t.now);
      continue;
    }

    if (run.stage === 'review') {
      if (!run.review) {
        if (t.deps.models.canReview && !t.deps.models.canReview()) {
          run.review = { skipped: 'no reviewer is set up' };
        } else if (run.attempts >= MAX_ATTEMPTS) {
          run.review = { skipped: `the review did not finish after ${MAX_ATTEMPTS} tries` };
        } else {
          // The review gets a tick to itself, so that it and the fix it may ask
          // for always fit in one tick's model budget.
          if (t.calls < MODEL_CALLS_PER_TICK || !spend(t)) break;
          run.attempts++;
          await saveRun(run, t.now); // counted first: a cut-off review counts as a try
          try {
            run.review = await t.deps.models.review(reviewPrompt(topic.question, guide.pillar, contentOf(guide)));
            run.attempts = 0;
          } catch (e) {
            run.error = `review failed: ${message(e)}`;
            if (run.attempts < MAX_ATTEMPTS) {
              await saveRun(run, t.now);
              break;
            }
            run.review = { skipped: `the review failed ${MAX_ATTEMPTS} times (${message(e)})` };
          }
        }
        await saveRun(run, t.now);
      }
      const review = run.review;
      const serious = 'skipped' in review ? [] : review.notes.filter((n) => n.severity === 'serious');
      if (serious.length && run.reviewFixes < 1 && spend(t)) {
        run.reviewFixes++;
        await saveRun(run, t.now);
        try {
          const problems = serious.map((n) => ({ block: n.block || undefined, message: `"${n.quote}": ${n.problem}` }));
          const fixed = applyEdits(contentOf(guide), await t.deps.models.edit(fixPrompt(context, contentOf(guide), problems)));
          if (sameContent(fixed, contentOf(guide))) {
            t.log.push(`${run.slug}: the fix for ${serious.length} serious review note(s) changed nothing`);
          } else if (!schemaIssues({ ...guide, ...fixed }, t.now).length) {
            guide = await saveContent(guide, fixed, t.now);
            run.checks = checkDraft(guide, t.published, { fromModel: true, inProgress: t.pipeline });
            t.log.push(`${run.slug}: fixed ${serious.length} serious review note(s)`);
          }
        } catch (e) {
          run.error = `fix after review failed: ${message(e)}`;
        }
      }
      run.stage = 'notify';
    }

    if (run.stage === 'notify') {
      if (guide.status === 'drafting' || guide.status === 'revising') {
        await updateGuideState(guide.slug, { status: 'awaiting_review' });
      }
      await saveRun(run, t.now);
    }
    break;
  }
}

async function revise(guide: Guide, t: Tick): Promise<void> {
  const previous = (await getRun(guide.slug)) ?? null;
  const comments = (await listComments(guide.slug)).filter((c) => c.status === 'open');
  if (!comments.length) {
    await updateGuideState(guide.slug, { status: 'awaiting_review' });
    return;
  }
  const base: Run = previous ?? { slug: guide.slug, kind: 'revision', stage: 'done', round: 0, checkFixes: 0, reviewFixes: 0, attempts: 0, updatedAt: '' };
  const round = base.round + 1;
  if (round > MAX_REVISION_ROUNDS) {
    await updateGuideState(guide.slug, { status: 'awaiting_review' });
    await saveRun({ ...base, kind: 'revision', stage: 'notify', gaveUp: true }, t.now);
    t.log.push(`${guide.slug}: ${MAX_REVISION_ROUNDS} rounds without approval; handed back to Jon`);
    return;
  }
  if (base.attempts >= MAX_ATTEMPTS) {
    await updateGuideState(guide.slug, { status: 'awaiting_review' });
    await saveRun({ ...base, kind: 'revision', stage: 'notify', gaveUp: true, error: base.error ?? `the revision did not finish after ${MAX_ATTEMPTS} tries` }, t.now);
    return;
  }
  if (!spend(t)) return;
  const attempts = base.attempts + 1;
  await saveRun({ ...base, attempts }, t.now); // counted first: a cut-off revision counts as a try
  const topic = await briefTopicFor(base, guide);
  let revised: DraftContent;
  try {
    // Jon may ask for a link, so a revision is told which links are allowed.
    revised = applyEdits(contentOf(guide), await t.deps.models.edit(revisePrompt(editContext(topic, t.published, { links: true }), contentOf(guide), comments)));
  } catch (e) {
    await saveRun({ ...base, attempts, error: `revision failed: ${message(e)}` }, t.now);
    return;
  }
  const issues = schemaIssues({ ...guide, ...revised }, t.now);
  if (issues.length) {
    await saveRun({ ...base, attempts, error: `the revision did not fit the article format: ${issues[0].message}` }, t.now);
    return;
  }
  const saved = await saveContent(guide, revised, t.now);
  await Promise.all(comments.map((c) => resolveComment(c.id)));
  const run: Run = {
    slug: guide.slug,
    topicId: base.topicId,
    kind: 'revision',
    stage: 'check',
    round,
    checkFixes: 0,
    reviewFixes: 0,
    attempts: 0,
    changedBlocks: changedBlocks(guide.blocks, saved.blocks),
    updatedAt: t.now.toISOString(),
  };
  t.log.push(`${guide.slug}: revision ${round} from ${comments.length} comment(s)`);
  await advance(run, saved, t);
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

async function draft(t: Tick): Promise<void> {
  await ensureQueueSeeded(t.now);
  const topic = await nextTopic();
  if (!topic) {
    t.log.push('queue empty: nothing to draft');
    return;
  }
  if (!spend(t)) return;
  await setTopic(topic.id, { status: 'drafting' }, t.now);
  const brief = draftPrompt(topic, t.published);

  let content: DraftContent;
  try {
    content = toContent(await t.deps.models.write(brief));
  } catch (e) {
    return writeFailed(topic, message(e), t);
  }
  const slug = await uniqueSlug(content.title || topic.question);
  const candidate = () => ({ ...content, slug, status: 'drafting', pillar: topic.pillar });
  let issues = schemaIssues(candidate(), t.now);
  if (issues.length && spend(t)) {
    try {
      content = applyEdits(content, await t.deps.models.edit(fixPrompt(editContext(topic, t.published, { links: false }), content, issues)));
      issues = schemaIssues(candidate(), t.now);
    } catch (e) {
      return failTopic(topic, message(e), t);
    }
  }
  if (issues.length) return failTopic(topic, `the draft did not fit the article format: ${issues[0].message}`, t);

  const guide = await saveGuide({ ...content, slug, status: 'drafting', pillar: topic.pillar, season: SEASON }, t.now);
  // The run is saved with the article, so a cut-off from here on resumes.
  const run: Run = { slug, topicId: topic.id, kind: 'draft', stage: 'check', round: 0, checkFixes: 0, reviewFixes: 0, attempts: 0, updatedAt: t.now.toISOString() };
  await saveRun(run, t.now);
  await setTopic(topic.id, { status: 'drafted', guideSlug: slug }, t.now);
  t.log.push(`${slug}: drafted from "${topic.question}"`);
  await advance(run, guide, t);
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
    const t: Tick = {
      deps,
      now,
      calls: MODEL_CALLS_PER_TICK,
      startedMs: Date.now(),
      published: await listPublishedGuides(now.getTime()),
      pipeline: (await listAllGuides()).filter((g) => ['awaiting_review', 'revising', 'scheduled'].includes(g.status)),
      log: [],
    };
    await recoverStalled(t);

    const inFlight = [...(await runsAt('check')), ...(await runsAt('review'))];
    if (inFlight.length) {
      for (const run of inFlight) {
        const guide = await getGuide(run.slug);
        if (guide && t.calls > 0) await advance(run, guide, t);
      }
    } else {
      const guides = await listAllGuides();
      const revising = guides.find((g) => g.status === 'revising');
      if (revising) await revise(revising, t);
      else if (await proposeLinks(guides, t)) {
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
