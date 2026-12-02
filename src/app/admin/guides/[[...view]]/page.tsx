import Link from 'next/link';
import { notFound, redirect } from 'next/navigation';
import type { Metadata } from 'next';
import LogoutButton from '@/app/admin/leads/LogoutButton';
import ArticleBody from '@/components/guides/ArticleBody';
import GuideEditor from '@/components/admin/guides/GuideEditor';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Textarea } from '@/components/ui/textarea';
import { getAdminSession } from '@/lib/admin-auth';
import { loginUrlFor } from '@/lib/admin-return';
import { canEdit, stillHasPlaceholders } from '@/lib/guides/review';
import { listBacklinkStates, listProposals, type LinkProposal } from '@/lib/guides/backlinks';
import { parseInline } from '@/lib/guides/inline';
import { SEASON } from '@/lib/facts';
import { REVIEW_INTERVAL_DAYS, describeDue, reviewsDue } from '@/lib/guides/freshness';
import { COACH_NOTE_NUDGE, hasCoachNote } from '@/lib/guides/email';
import { HARVEST_EVERY_MS, getHarvest, getHarvestState, listMetrics } from '@/lib/guides/harvest/run';
import { asQuestion } from '@/lib/guides/harvest/analyse';
import { liveSearchConsole, searchConsoleSite } from '@/lib/google/search-console';
import { CORE_UPDATES, compareUpdate, pickUpdate, updateState, type UpdateReport } from '@/lib/google/core-updates';
import CoreUpdateReport from '@/components/admin/guides/CoreUpdateReport';
import { appSourceRows, FLAG_WORDS, leadsByGuide, listClicks, performanceRows } from '@/lib/guides/performance';
import { getAppSignupsBySrc } from '@/lib/marketing-bridge';
import { guideSrc } from '@/lib/app-links';
import { ACTIVE_STAGES, DRAFT_REVIEWS, engineOn, getEngineStatus, getRun, listInFlight, pipelineStatus, type Run } from '@/lib/guides/engine/run';
import type { ReviewNote } from '@/lib/guides/engine/models';
import EngineProgress, { type ProgressStep } from '@/components/admin/guides/EngineProgress';
import PendingButton from '@/components/admin/guides/PendingButton';
import { REVIEWER_MODEL, WRITER_MODEL } from '@/ai/models';
import { BRIEF_MAX, isDraftable, isEngineSkipped, listTopics } from '@/lib/guides/queue';
import { DAY_NAMES, describeSlot, nextFreeSlot, type EngineSettings } from '@/lib/guides/slots';
import {
  getEngineSettings,
  getGuide,
  listAllGuides,
  listComments,
  listPublishedGuides,
  listRevisions,
  reviewAddress,
  takenSlots,
} from '@/lib/guides/store';
import { PILLARS, TOOLS, pillar as pillarOf } from '@/lib/guides/topics';
import type { Block, Guide, GuideStatus } from '@/lib/guides/types';
import {
  addTopicAction,
  approveGuide,
  commentOnGuide,
  decideLinkAction,
  createGuide,
  draftTopicNowAction,
  reReviewGuideNow,
  reviseGuideNow,
  stepGuideAction,
  markGuideCheckedAction,
  moveTopicAction,
  requeueEngineSkippedAction,
  requeueTopicAction,
  seedTopicsAction,
  skipTopicAction,
  rejectGuide,
  resolveGuideComment,
  retireGuide,
  saveGuideEdit,
  saveSettings,
  unscheduleGuide,
} from '../actions';

// Article review (docs/content-engine-plan.md, step 3). Behind the same
// Firebase Auth allow-list as the other admin pages, checked on every request.
// A review email links to /admin/guides/<slug>; signed out, you are sent to
// sign in and brought back here.

export const dynamic = 'force-dynamic';
export const metadata: Metadata = { title: 'Guides', robots: { index: false, follow: false } };

const BASE = '/admin/guides';
const RESERVED = new Set(['new', 'settings', 'topics', 'search', 'performance', 'freshness', 'updates']);

const STATUS_WORDS: Record<GuideStatus, string> = {
  drafting: 'Being drafted',
  awaiting_review: 'Waiting for your review',
  revising: 'Being revised after your comment',
  approved: 'Approved',
  scheduled: 'Scheduled',
  published: 'Published',
  retired: 'Retired',
  rejected: 'Turned down',
};

const DATE_TIME = new Intl.DateTimeFormat('en-GB', {
  timeZone: 'Europe/London',
  day: 'numeric',
  month: 'short',
  hour: '2-digit',
  minute: '2-digit',
  hourCycle: 'h23',
});

type Search = Record<string, string | string[] | undefined>;
const one = (v: string | string[] | undefined) => (Array.isArray(v) ? v[0] : v);

export default async function GuidesAdmin({
  params,
  searchParams,
}: {
  params: Promise<{ view?: string[] }>;
  searchParams: Promise<Search>;
}) {
  const { view = [] } = await params;
  const search = await searchParams;
  const path = `${BASE}${view.length ? '/' + view.join('/') : ''}`;
  const session = await getAdminSession();
  if (!session) redirect(loginUrlFor(path + (one(search.action) ? `?action=${one(search.action)}` : '')));

  let body: React.ReactNode;
  if (view.length === 0) body = <Queue />;
  else if (view.length === 1 && view[0] === 'new') body = await NewArticle({ error: one(search.error) });
  else if (view.length === 1 && view[0] === 'settings') body = <Settings done={one(search.done)} error={one(search.error)} />;
  else if (view.length === 1 && view[0] === 'topics') body = <Topics done={one(search.done)} error={one(search.error)} count={one(search.n)} />;
  else if (view.length === 1 && view[0] === 'search') body = <SearchView />;
  else if (view.length === 1 && view[0] === 'performance') body = <Performance />;
  else if (view.length === 1 && view[0] === 'freshness') body = <Freshness done={one(search.done)} error={one(search.error)} />;
  else if (view.length === 1 && view[0] === 'updates') body = <UpdatesView id={one(search.update)} start={one(search.start)} end={one(search.end)} />;
  else if (view.length === 1 && !RESERVED.has(view[0])) body = await Review({ slug: view[0], search });
  else if (view.length === 2 && view[1] === 'edit') body = await Edit({ slug: view[0] });
  else notFound();

  return (
    <div className="min-h-screen bg-background px-4 py-8 sm:px-6">
      <div className="mx-auto max-w-4xl space-y-6">
        <header className="flex flex-wrap items-start justify-between gap-4">
          <div>
            <h1 className="font-headline text-2xl font-bold text-primary">
              <Link href={BASE}>Guides</Link>
            </h1>
            <p className="text-sm text-muted-foreground">
              Signed in as {session.email} ·{' '}
              {session.lasting
                ? 'stays signed in for 14 days'
                : 'one-hour sign-in (14 days needs the one-off setup in docs/content-engine-plan.md, step 3)'}
            </p>
          </div>
          <div className="flex flex-wrap items-center gap-3 text-sm">
            <Link href={`${BASE}/topics`} className="underline underline-offset-4">
              Topics
            </Link>
            <Link href={`${BASE}/search`} className="underline underline-offset-4">
              Search
            </Link>
            <Link href={`${BASE}/performance`} className="underline underline-offset-4">
              Performance
            </Link>
            <Link href={`${BASE}/freshness`} className="underline underline-offset-4">
              Freshness
            </Link>
            <Link href={`${BASE}/updates`} className="underline underline-offset-4">
              Updates
            </Link>
            <Link href="/admin/site-health" className="underline underline-offset-4">
              Site health
            </Link>
            <Link href={`${BASE}/new`} className="underline underline-offset-4">
              New article
            </Link>
            <Link href={`${BASE}/settings`} className="underline underline-offset-4">
              Settings
            </Link>
            <Link href="/admin/leads" className="underline underline-offset-4">
              Leads
            </Link>
            <LogoutButton />
          </div>
        </header>
        {body}
      </div>
    </div>
  );
}

/* ── The queue ───────────────────────────────────────────────────────────── */

async function Queue() {
  const [guides, settings, taken, waitingLinks, lastRun, inFlight] = await Promise.all([
    listAllGuides(),
    getEngineSettings(),
    takenSlots(),
    listProposals({ status: 'proposed' }),
    getEngineStatus().catch(() => null),
    listInFlight().catch(() => [] as Run[]),
  ]);
  const working = new Map(inFlight.map((r) => [r.slug, r]));
  const linkTargets = [...new Set(waitingLinks.map((p) => p.target))];
  const next = nextFreeSlot(new Date(), taken, settings);
  const dueCount = reviewsDue(guides, new Date()).length;
  const withEngine = (g: Guide) => working.has(g.slug) || g.status === 'drafting' || g.status === 'revising';
  const groups: { title: string; rows: Guide[]; empty: string; note?: string }[] = [
    { title: 'Needs your review', rows: guides.filter((g) => g.status === 'awaiting_review' && !withEngine(g)), empty: 'Nothing waiting for you.' },
    {
      title: 'With the engine',
      rows: guides.filter(withEngine),
      empty: 'Nothing in progress.',
      note: 'Open one to watch it, or to carry it on now instead of waiting for the hourly run.',
    },
    {
      title: 'Scheduled',
      rows: guides.filter((g) => g.status === 'scheduled' || g.status === 'approved').sort((a, b) => (a.publishAt ?? '').localeCompare(b.publishAt ?? '')),
      empty: 'Nothing scheduled.',
    },
    { title: 'Published', rows: guides.filter((g) => g.status === 'published'), empty: 'Nothing published yet.' },
    { title: 'Turned down and retired', rows: guides.filter((g) => g.status === 'rejected' || g.status === 'retired'), empty: 'None.' },
  ];

  return (
    <div className="space-y-8">
      {dueCount > 0 && (
        <p role="status" className="rounded-md border border-amber-500/60 p-3 text-sm">
          <strong>
            {dueCount} published {dueCount === 1 ? 'guide is' : 'guides are'} due a look.
          </strong>{' '}
          <Link href={`${BASE}/freshness`} className="underline underline-offset-4">
            See which and why
          </Link>
          .
        </p>
      )}
      <p className="text-sm">
        Next free slot: <strong>{describeSlot(next)}</strong>
        {settings.paused && <> · <strong>Paused</strong>: no new drafts until you resume it in settings.</>}
      </p>
      {(() => {
        const p = pipelineStatus(guides, new Date());
        if (!engineOn() || settings.paused || p.room) return null;
        const parts = [`${p.waiting} waiting for you`, `${p.ahead} scheduled and not yet live`];
        return (
          <p role="status" className="rounded-md border p-3 text-sm">
            <strong>The engine is holding back new drafts</strong> ({parts.join(', ')}). It drafts only while fewer than two articles wait for you
            and fewer than three are waiting or scheduled ahead. Approve, schedule or turn down a waiting article, and the next hourly run drafts another. &ldquo;Draft now&rdquo; on a topic, or a new article, does not wait for room.
          </p>
        );
      })()}
      {engineOn() && (
        <p role="status" className="rounded-md border p-3 text-sm">
          <strong>Engine, last hourly run:</strong>{' '}
          {!lastRun
            ? 'not recorded yet. The next hourly run will note what it did here.'
            : (() => {
                const when = DATE_TIME.format(new Date(lastRun.at));
                if (lastRun.error) return `${when}. It failed: ${lastRun.error}`;
                if (lastRun.skipped) return `${when}. Did nothing: ${lastRun.skipped}.`;
                return `${when}. ${lastRun.log.length ? lastRun.log.join(' · ') : 'Nothing was due.'}`;
              })()}{' '}
          <a className="underline underline-offset-4" href="/api/admin/engine-check">
            Check the engine
          </a>
        </p>
      )}
      {linkTargets.length > 0 && (
        <section className="space-y-2 rounded-lg border-2 border-accent p-4 text-sm">
          <h2 className="font-headline text-lg font-bold">Links to check</h2>
          <ul className="space-y-1">
            {linkTargets.map((target) => (
              <li key={target}>
                <Link href={`${BASE}/${target}#links`} className="underline underline-offset-4">
                  {guides.find((g) => g.slug === target)?.title ?? target}
                </Link>{' '}
                · {waitingLinks.filter((p) => p.target === target).length} suggestion(s) from older articles
              </li>
            ))}
          </ul>
        </section>
      )}
      <p className="text-sm">
        <Link href={`${BASE}/new`} className="font-semibold underline underline-offset-4">
          Write a new article from a brief
        </Link>{' '}
        · drafted at once, then checked, reviewed and fixed while you watch.
      </p>
      {groups.map((group) => (
        <section key={group.title} className="space-y-3">
          <h2 className="font-headline text-lg font-bold">
            {group.title} <span className="font-normal text-muted-foreground">({group.rows.length})</span>
          </h2>
          {group.rows.length > 0 && group.note && <p className="text-sm text-muted-foreground">{group.note}</p>}
          {group.rows.length === 0 ? (
            <p className="text-sm text-muted-foreground">{group.empty}</p>
          ) : (
            <ul className="divide-y rounded-lg border">
              {group.rows.map((g) => (
                <li key={g.slug}>
                  <Link href={`${BASE}/${g.slug}`} className="flex flex-wrap items-baseline justify-between gap-2 px-4 py-3 hover:bg-secondary/60">
                    <span className="font-semibold">{g.title}</span>
                    <span className="text-sm text-muted-foreground">{statusLine(g, working.get(g.slug))}</span>
                  </Link>
                </li>
              ))}
            </ul>
          )}
        </section>
      ))}
    </div>
  );
}

const STAGE_WORDS: Record<string, string> = {
  revise: 'Revising from your comments',
  check: 'Code checks next',
  review: 'AI review next',
  fix: 'Writer fixing the review notes',
};

function statusLine(g: Guide, run?: Run): string {
  if (run && STAGE_WORDS[run.stage]) return `${STAGE_WORDS[run.stage]} · revision ${g.revision}`;
  if (g.status === 'scheduled' && g.publishAt) return `Goes live ${describeSlot(g.publishAt)}`;
  if (g.status === 'published' && g.publishedAt) return `Published ${DATE_TIME.format(new Date(g.publishedAt))}`;
  return `${STATUS_WORDS[g.status]} · revision ${g.revision}, ${DATE_TIME.format(new Date(g.updatedAt))}`;
}

/* ── One article ─────────────────────────────────────────────────────────── */

const DONE: Record<string, (g: Guide) => string> = {
  scheduled: (g) => `Approved. It goes live ${g.publishAt ? describeSlot(g.publishAt) : 'at the next slot'}.`,
  published: () => 'Published. It is live now.',
  unscheduled: () => 'Taken out of its slot. It is waiting for review again.',
  rejected: () => 'Turned down.',
  retired: (g) => (g.redirectTo ? `Retired. Its readers now go to ${g.redirectTo}.` : 'Retired. Its page is gone.'),
  commented: () => 'Comment saved. Add more if you like, then press "Revise now" to send them to the writer.',
  saved: (g) => `Saved as revision ${g.revision}.`,
  'link-applied': () => 'Link accepted, and it is in: the older article has a new revision.',
  'link-accepted': () => 'Link accepted. It goes into the older article when this one goes live.',
  'link-skipped': () => 'Link skipped.',
  'link-stale': () => 'That paragraph has changed since the suggestion, so the link was not put in.',
};

const LINK_STATUS: Record<LinkProposal['status'], string> = {
  proposed: 'Waiting for you',
  accepted: 'Accepted: goes in when this article goes live',
  skipped: 'Skipped',
  applied: 'In',
  stale: 'Not put in',
};

/** The words of the new link in a suggested paragraph. */
function linkWords(p: LinkProposal): string {
  const path = `/guides/${p.target}`;
  for (const t of parseInline(p.after)) if (t.kind === 'link' && t.href.split('#')[0] === path) return t.text;
  return '';
}

function blockSummary(b: Block): string {
  const text =
    'text' in b ? b.text : b.type === 'workout' ? b.title : b.type === 'list' ? b.items[0] ?? '' : b.type === 'table' ? b.caption ?? b.header.join(', ') : b.type === 'faq' ? b.items[0]?.question ?? '' : b.type === 'calculator' ? b.tool : b.type === 'cta' ? b.variant : 'sources';
  return text.length > 60 ? text.slice(0, 57) + '…' : text;
}

/** The path every article takes, for the strip at the top of its page. */
const PATH: { key: string; label: string }[] = [
  { key: 'draft', label: 'Drafted' },
  { key: 'engine', label: 'AI review and fixes' },
  { key: 'you', label: 'Your review' },
  { key: 'scheduled', label: 'Scheduled' },
  { key: 'published', label: 'Live' },
];

function pathPosition(guide: Guide, active: boolean): number {
  if (guide.status === 'published') return 4;
  if (guide.status === 'scheduled' || guide.status === 'approved') return 3;
  if (active || guide.status === 'drafting' || guide.status === 'revising') return 1;
  if (guide.status === 'awaiting_review') return 2;
  return -1;
}

function progressSteps(run: Run): ProgressStep[] {
  const steps: ProgressStep[] = [];
  if (run.kind === 'revision' && (run.stage === 'revise' || run.changedBlocks)) steps.push({ stage: 'revise', label: 'The writer revises it from your comments' });
  steps.push({ stage: 'check', label: 'Code checks: facts, format, links' });
  if ((run.maxReviews ?? (run.kind === 'draft' ? DRAFT_REVIEWS : 1)) > 0) {
    steps.push({ stage: 'review', label: run.kind === 'draft' ? 'AI review (a second reading if it finds anything serious)' : 'AI review' });
    steps.push({ stage: 'fix', label: 'The writer addresses the review notes' });
  }
  return steps;
}

async function Review({ slug, search }: { slug: string; search: Search }) {
  const guide = await getGuide(slug);
  if (!guide) notFound();
  const [comments, revisions, published, settings, taken, run, proposals, linkState] = await Promise.all([
    listComments(slug),
    listRevisions(slug),
    listPublishedGuides().catch(() => []),
    getEngineSettings(),
    takenSlots(),
    getRun(slug),
    listProposals({ target: slug }),
    listBacklinkStates().then((all) => all.find((s) => s.target === slug)),
  ]);
  const articles = new Set(published.map((g) => g.slug));
  const action = one(search.action);
  const done = one(search.done);
  const error = one(search.error);
  const active = !!run && ACTIVE_STAGES.includes(run.stage);
  const reviewable = !active && (guide.status === 'awaiting_review' || guide.status === 'revising');
  const placeholders = stillHasPlaceholders(guide);
  const next = nextFreeSlot(new Date(), taken, settings);
  const open = comments.filter((c) => c.status === 'open');
  const closed = comments.filter((c) => c.status !== 'open');
  const highlight = (name: string) => (action === name ? 'ring-2 ring-accent ring-offset-2 ring-offset-background' : '');
  const position = pathPosition(guide, active);
  const latestNotes = run?.review && !('skipped' in run.review) ? run.review.notes : [];
  const firstNotes = run?.earlierReviews?.flatMap((r) => ('skipped' in r ? [] : r.notes)) ?? [];

  return (
    <div className="space-y-8">
      {done && DONE[done] && (
        <p role="status" className="rounded-md border-2 border-accent bg-accent/10 p-3 text-sm font-semibold">
          {DONE[done](guide)}
        </p>
      )}
      {error && (
        <p role="alert" className="rounded-md border-2 border-foreground p-3 text-sm font-semibold">
          {error}
        </p>
      )}

      <section className="space-y-3">
        <p className="text-sm text-muted-foreground">
          {pillarOf(guide.pillar).name} · {STATUS_WORDS[guide.status]} · revision {guide.revision}
        </p>
        <h2 className="font-headline text-2xl font-bold">{guide.title}</h2>
        {position >= 0 && (
          <ol aria-label="Where this article is" className="flex flex-wrap gap-x-1 gap-y-2 text-xs">
            {PATH.map((p, i) => (
              <li
                key={p.key}
                aria-current={i === position ? 'step' : undefined}
                className={`rounded-full border px-3 py-1 ${i === position ? 'border-accent bg-accent font-semibold text-accent-foreground' : i < position ? 'bg-secondary' : 'text-muted-foreground'}`}
              >
                {p.label}
              </li>
            ))}
          </ol>
        )}
        <div className="flex flex-wrap gap-3 text-sm">
          {canEdit(guide.status) && !active && (
            <Link href={`${BASE}/${slug}/edit`} className="underline underline-offset-4">
              Edit it yourself
            </Link>
          )}
          {guide.status === 'published' && (
            <Link href={`/guides/${slug}`} className="underline underline-offset-4">
              View live page
            </Link>
          )}
        </div>
      </section>

      {/* ── The engine at work ── */}
      {active && run && <EngineProgress slug={slug} stage={run.stage} steps={progressSteps(run)} auto={one(search.run) === '1'} step={stepGuideAction} />}

      {/* ── Your review: what the AI found, your comments, and what to do next ── */}
      {reviewable && (
        <section id="review" className={`space-y-5 rounded-lg border-2 p-4 ${highlight('approve')} ${highlight('comment')}`}>
          <h3 className="font-headline text-lg font-bold">Your review</h3>

          {run && (run.review || run.checks || run.error) && (
            <div className="space-y-2 text-sm">
              <p>
                {run.review && 'skipped' in run.review
                  ? `AI review skipped: ${run.review.skipped}.`
                  : run.review
                    ? `AI reviewer: ${run.review.verdict === 'publishable' ? 'publishable' : 'still needs fixes'}${run.review.value ? `, value to an athlete: ${run.review.value}` : ''}${run.reviewRound && run.reviewRound > 1 ? ` after ${run.reviewRound} readings` : ''}. ${run.review.summary}`
                    : 'No AI review on this revision (you can ask for one below).'}{' '}
                {run.reviewFixes > 0 && `The writer has already addressed its notes${run.changedBlocks?.length ? ` (changed block${run.changedBlocks.length === 1 ? '' : 's'} ${run.changedBlocks.join(', ')})` : ''}.`}
              </p>
              {run.checks && run.checks.errors.length > 0 && (
                <p className="font-semibold">
                  {run.checks.errors.length} problem(s) the code checks still flag: see below.
                </p>
              )}
              {run.error && <p>A step failed: {run.error}</p>}
              <details className="rounded-md bg-secondary/40 p-3">
                <summary className="cursor-pointer font-semibold">What the checks and the reviewer found</summary>
                <div className="mt-2 space-y-2">
                  {run.checks && (
                    <>
                      <p>{run.checks.errors.length ? `${run.checks.errors.length} problem(s) still flagged` : 'All checks passed'} · {run.checks.words} words</p>
                      <ul className="list-disc space-y-1 pl-5">
                        {run.checks.errors.map((i, n) => (
                          <li key={`e${n}`}>
                            <strong>Problem{i.block ? ` (block ${i.block})` : ''}:</strong> {i.message}
                          </li>
                        ))}
                        {run.checks.warnings.map((i, n) => (
                          <li key={`w${n}`}>
                            For you to judge{i.block ? ` (block ${i.block})` : ''}: {i.message}
                          </li>
                        ))}
                      </ul>
                    </>
                  )}
                  {firstNotes.length > 0 && (
                    <>
                      <p className="font-semibold">First reading (sent back to the writer)</p>
                      <ReviewNotes notes={firstNotes} />
                    </>
                  )}
                  {latestNotes.length > 0 && (
                    <>
                      <p className="font-semibold">{firstNotes.length ? 'Latest reading' : 'Its notes'}{run.fixedRound === run.reviewRound ? ' (sent to the writer)' : ''}</p>
                      <ReviewNotes notes={latestNotes} />
                    </>
                  )}
                </div>
              </details>
            </div>
          )}

          {!hasCoachNote(guide) && (
            <p role="note" className="rounded-md border border-dashed p-3 text-sm">
              {COACH_NOTE_NUDGE}{' '}
              <Link href={`${BASE}/${slug}/edit`} className="font-semibold underline underline-offset-4">
                Open the editor
              </Link>
              .
            </p>
          )}

          {/* 1. Comment */}
          <div id="comments" className="space-y-3">
            <h4 className="font-semibold">1. Comment on anything that should change</h4>
            {open.length > 0 && (
              <ul className="space-y-2">
                {open.map((c) => (
                  <li key={c.id} className="rounded-lg border p-3 text-sm">
                    <p className="text-xs text-muted-foreground">
                      {c.blockIndex === null ? 'Whole article' : `Block ${c.blockIndex + 1}`} · {DATE_TIME.format(new Date(c.createdAt))}
                    </p>
                    <p className="mt-1 whitespace-pre-wrap">{c.text}</p>
                    <form action={resolveGuideComment} className="mt-2">
                      <input type="hidden" name="slug" value={slug} />
                      <input type="hidden" name="id" value={c.id} />
                      <Button type="submit" size="sm" variant="ghost">
                        Remove
                      </Button>
                    </form>
                  </li>
                ))}
              </ul>
            )}
            <form id="comment" action={commentOnGuide} className="space-y-2">
              <input type="hidden" name="slug" value={slug} />
              <label className="sr-only" htmlFor="comment-on">
                Comment on
              </label>
              <select id="comment-on" name="blockIndex" className="h-10 w-full rounded-md border bg-background px-3 text-sm" defaultValue="">
                <option value="">The whole article</option>
                {guide.blocks.map((b, i) => (
                  <option key={i} value={i}>
                    Block {i + 1}: {blockSummary(b)}
                  </option>
                ))}
              </select>
              <Textarea name="text" rows={3} placeholder="What should change?" autoFocus={action === 'comment'} aria-label="Comment" />
              <Button type="submit" variant="outline">
                Add comment
              </Button>
            </form>
          </div>

          {/* 2. Send back */}
          <div className="space-y-2">
            <h4 className="font-semibold">2. Send it back to the writer, now</h4>
            {open.length === 0 ? (
              <p className="text-sm text-muted-foreground">Add a comment first. Nothing is revised until you press the button.</p>
            ) : (
              <form action={reviseGuideNow} className="space-y-2">
                <input type="hidden" name="slug" value={slug} />
                <label className="flex items-center gap-2 text-sm">
                  <input type="checkbox" name="reReview" /> Then have the AI reviewer read it again (slower, and the costlier call)
                </label>
                <Button type="submit">
                  Revise now from {open.length === 1 ? 'this comment' : `these ${open.length} comments`}
                </Button>
              </form>
            )}
            <form action={reReviewGuideNow}>
              <input type="hidden" name="slug" value={slug} />
              <Button type="submit" size="sm" variant="ghost">
                Or: ask the AI reviewer to read it again as it stands (after your own edits)
              </Button>
            </form>
          </div>

          {/* 3. Approve */}
          <div id="approve" className="space-y-2">
            <h4 className="font-semibold">3. Or approve it</h4>
            {placeholders ? (
              <p className="text-sm">
                This article still has placeholder text. <Link className="underline" href={`${BASE}/${slug}/edit`}>Edit it</Link> before approving.
              </p>
            ) : (
              <>
                {open.length > 0 && (
                  <p className="text-sm text-muted-foreground">
                    {open.length === 1 ? 'Your comment is' : `Your ${open.length} comments are`} still open: approving publishes it as it stands.
                  </p>
                )}
                <div className="flex flex-wrap gap-2">
                  <form action={approveGuide}>
                    <input type="hidden" name="slug" value={slug} />
                    <input type="hidden" name="when" value="slot" />
                    <Button type="submit" autoFocus={action === 'approve'} variant={open.length ? 'outline' : 'default'}>
                      Approve for {describeSlot(next)}
                    </Button>
                  </form>
                  <form action={approveGuide}>
                    <input type="hidden" name="slug" value={slug} />
                    <input type="hidden" name="when" value="now" />
                    <Button type="submit" variant="outline">
                      Publish now
                    </Button>
                  </form>
                </div>
              </>
            )}
          </div>

          <details className="text-sm">
            <summary className="cursor-pointer font-semibold">Or turn it down</summary>
            <form action={rejectGuide} className="mt-2 space-y-2">
              <input type="hidden" name="slug" value={slug} />
              <Textarea name="reason" rows={2} placeholder="Why? So the topic is not offered again." aria-label="Reason" />
              <Button type="submit" variant="outline">
                Turn down
              </Button>
            </form>
          </details>
        </section>
      )}

      {guide.status === 'scheduled' && guide.publishAt && (
        <section className="space-y-3 rounded-lg border p-4">
          <h3 className="font-headline font-bold">Goes live {describeSlot(guide.publishAt)}</h3>
          <div className="flex flex-wrap gap-2">
            <form action={unscheduleGuide}>
              <input type="hidden" name="slug" value={slug} />
              <Button type="submit" variant="outline">
                Take it out of its slot (to comment or revise)
              </Button>
            </form>
          </div>
          <details className="text-sm">
            <summary className="cursor-pointer font-semibold">Or turn it down</summary>
            <form action={rejectGuide} className="mt-2 space-y-2">
              <input type="hidden" name="slug" value={slug} />
              <Textarea name="reason" rows={2} placeholder="Why? So the topic is not offered again." aria-label="Reason" />
              <Button type="submit" variant="outline">
                Turn down
              </Button>
            </form>
          </details>
        </section>
      )}

      {guide.status === 'rejected' && guide.rejectionReason && (
        <p className="rounded-lg border p-4 text-sm">
          <strong>Turned down:</strong> {guide.rejectionReason}
        </p>
      )}

      {/* ── Links from older articles to this one ── */}
      {(proposals.length > 0 || linkState) && (
        <section id="links" className="space-y-3 rounded-lg border p-4">
          <h3 className="font-headline font-bold">Links from older articles</h3>
          {proposals.length === 0 ? (
            <p className="text-sm text-muted-foreground">
              No suggestions{linkState?.note ? `: ${linkState.note}` : '.'}
            </p>
          ) : (
            <>
              <p className="text-sm text-muted-foreground">
                Each suggestion adds one link to this article inside an older one. Accepted links go in when this article is live, as a new
                revision of the older article.
              </p>
              <ul className="space-y-4">
                {proposals.map((p) => {
                  const source = published.find((g) => g.slug === p.source);
                  return (
                    <li key={p.id} className="space-y-2 rounded-md bg-secondary/40 p-3">
                      <p className="text-sm">
                        In{' '}
                        <Link className="font-semibold underline underline-offset-4" href={`${BASE}/${p.source}`}>
                          {source?.title ?? p.source}
                        </Link>
                        , block {p.block + 1} · <span className="text-muted-foreground">{LINK_STATUS[p.status]}{p.note ? ` (${p.note})` : ''}</span>
                      </p>
                      <ArticleBody slug={p.source} blocks={[{ type: 'paragraph', text: p.after }]} articles={new Set([...articles, p.target])} />
                      <p className="text-sm">
                        Link words: <strong>{linkWords(p)}</strong>
                      </p>
                      {(p.status === 'proposed' || p.status === 'accepted' || p.status === 'skipped') && (
                        <div className="flex flex-wrap gap-2">
                          {p.status !== 'accepted' && (
                            <form action={decideLinkAction}>
                              <input type="hidden" name="slug" value={slug} />
                              <input type="hidden" name="source" value={p.source} />
                              <input type="hidden" name="decision" value="accept" />
                              <Button type="submit" size="sm">
                                Accept
                              </Button>
                            </form>
                          )}
                          {p.status !== 'skipped' && (
                            <form action={decideLinkAction}>
                              <input type="hidden" name="slug" value={slug} />
                              <input type="hidden" name="source" value={p.source} />
                              <input type="hidden" name="decision" value="skip" />
                              <Button type="submit" size="sm" variant="outline">
                                Skip
                              </Button>
                            </form>
                          )}
                        </div>
                      )}
                    </li>
                  );
                })}
              </ul>
            </>
          )}
        </section>
      )}

      {/* ── The article, as it will appear, block by block ── */}
      <section className="space-y-4">
        <div className="space-y-1 rounded-lg bg-secondary/50 p-4 text-sm">
          <p className="text-xs font-semibold uppercase tracking-wide text-muted-foreground">Not shown in the article</p>
          <p>
            <strong>The point (for you and the AI only):</strong> {guide.point}
          </p>
          <p>
            <strong>Search result snippet (Google and AI tools show this under the title):</strong> {guide.description}
          </p>
        </div>
        <div className="space-y-6 rounded-lg border p-4 md:p-6">
          {guide.blocks.map((block, i) => {
            const changed = reviewable && run?.changedBlocks?.includes(i + 1);
            return (
              <div key={i} className={changed ? 'border-l-4 border-accent pl-3' : undefined}>
                <p className="mb-1 text-xs font-semibold uppercase tracking-wide text-muted-foreground">
                  Block {i + 1}
                  {changed ? ' · changed' : ''}
                </p>
                <ArticleBody slug={slug} blocks={[block]} articles={articles} />
              </div>
            );
          })}
        </div>
      </section>

      {/* ── Comments on a published article, and the history ── */}
      {!reviewable && canEdit(guide.status) && !active && guide.status !== 'scheduled' && (
        <section className="space-y-2">
          <h3 className="font-headline font-bold">Leave a note</h3>
          <form id="comment" action={commentOnGuide} className="space-y-2 rounded-lg border p-4">
            <input type="hidden" name="slug" value={slug} />
            <input type="hidden" name="blockIndex" value="" />
            <Textarea name="text" rows={2} placeholder="A note for later. It does not change the article." aria-label="Comment" />
            <Button type="submit" variant="outline">
              Save note
            </Button>
          </form>
        </section>
      )}

      {guide.status === 'published' && (
        <form action={retireGuide} className="space-y-2 rounded-lg border p-4">
          <input type="hidden" name="slug" value={slug} />
          <h3 className="font-headline font-bold">Retire it</h3>
          <p className="text-sm text-muted-foreground">Takes it off the site. Give a page to send its readers to, or leave empty to remove it.</p>
          <Input name="redirectTo" placeholder="/guides/another-article" aria-label="Send readers to" />
          <Button type="submit" variant="outline">
            Retire
          </Button>
        </form>
      )}

      <details className="space-y-2 text-sm text-muted-foreground">
        <summary className="cursor-pointer font-headline font-bold text-foreground">History</summary>
        {closed.length > 0 && (
          <ul className="mt-2 space-y-1">
            {closed.map((c) => (
              <li key={c.id}>
                Comment on {c.blockIndex === null ? 'the whole article' : `block ${c.blockIndex + 1}`} (revision {c.revision}, done): {c.text}
              </li>
            ))}
          </ul>
        )}
        <ul className="mt-2">
          {revisions.map((r) => (
            <li key={r.revision}>
              Revision {r.revision} · saved {DATE_TIME.format(new Date(r.savedAt))}
            </li>
          ))}
        </ul>
      </details>
    </div>
  );
}

function ReviewNotes({ notes }: { notes: ReviewNote[] }) {
  return (
    <ul className="list-disc space-y-1 pl-5">
      {notes.map((note, n) => (
        <li key={n}>
          <strong>
            {note.severity === 'serious' ? 'Serious' : 'Minor'}
            {note.block ? ` (block ${note.block})` : ''}:
          </strong>{' '}
          &ldquo;{note.quote}&rdquo; {note.problem}
        </li>
      ))}
    </ul>
  );
}

/* ── Editing ─────────────────────────────────────────────────────────────── */

async function Edit({ slug }: { slug: string }) {
  const guide = await getGuide(slug);
  if (!guide) notFound();
  if (!canEdit(guide.status)) redirect(`${BASE}/${slug}?error=${encodeURIComponent(`A ${guide.status} article cannot be edited.`)}`);
  return (
    <GuideEditor
      slug={slug}
      initial={{ title: guide.title, description: guide.description, point: guide.point, pillar: guide.pillar, blocks: guide.blocks }}
      save={saveGuideEdit}
    />
  );
}

/* ── A new article ───────────────────────────────────────────────────────── */

async function NewArticle({ error }: { error?: string }) {
  return (
    <form action={createGuide} className="space-y-5 rounded-lg border p-4">
      <div className="space-y-1">
        <h2 className="font-headline text-xl font-bold">New article</h2>
        <p className="text-sm text-muted-foreground">
          Give it the question and a brief. The writer drafts it straight away; then, while you watch, the code checks it, the AI reviewer reads
          it, and the writer addresses the reviewer&rsquo;s notes (a second reading if anything serious was found). It then waits for your review,
          where you can comment and send it back as often as you like. Nothing publishes without your approval.
        </p>
      </div>
      {error && (
        <p role="alert" className="text-sm font-semibold">
          {error}
        </p>
      )}
      <div className="space-y-1.5">
        <label htmlFor="title" className="text-sm font-semibold">
          1. The question it answers
        </label>
        <Input id="title" name="title" maxLength={70} placeholder="How do I train the sled push without a sled?" required />
      </div>
      <div className="space-y-1.5">
        <label htmlFor="pillar" className="text-sm font-semibold">
          2. Topic
        </label>
        <select id="pillar" name="pillar" className="h-10 w-full rounded-md border bg-background px-3 text-sm">
          {PILLARS.map((p) => (
            <option key={p.id} value={p.id}>
              {p.name}
            </option>
          ))}
        </select>
      </div>
      <div className="space-y-1.5">
        <label htmlFor="brief" className="text-sm font-semibold">
          3. Brief: who it is for, the angle, what to cover and what to leave out
        </label>
        <Textarea
          id="brief"
          name="brief"
          rows={5}
          maxLength={BRIEF_MAX}
          placeholder="For gym-goers with no sled. Use a prowler or a heavy bench push. Keep it to one workout."
        />
        <p className="text-xs text-muted-foreground">
          The writer gets this as a note from the editor. Facts it needs that the site does not hold (a product, a new event) go here too: it
          will not invent them, and every fact is still checked against the site&rsquo;s own.
        </p>
      </div>
      <div className="flex flex-wrap gap-2">
        <PendingButton name="mode" value="now" pending="Drafting… up to a minute">
          Draft it now
        </PendingButton>
        <PendingButton name="mode" value="engine" variant="outline" pending="Adding…">
          Add to the front of the queue
        </PendingButton>
        <PendingButton name="mode" value="write" variant="ghost" pending="Opening…">
          Write it myself
        </PendingButton>
      </div>
      <p className="text-xs text-muted-foreground">
        &ldquo;Add to the front of the queue&rdquo; leaves it for the hourly run, which drafts only while fewer than two articles wait for you.
      </p>
    </form>
  );
}

/* ── Settings ────────────────────────────────────────────────────────────── */

async function Settings({ done, error }: { done?: string; error?: string }) {
  const settings: EngineSettings = await getEngineSettings();
  return (
    <form action={saveSettings} className="space-y-5 rounded-lg border p-4">
      <h2 className="font-headline text-xl font-bold">Settings</h2>
      {done === 'saved' && (
        <p role="status" className="text-sm font-semibold">
          Saved.
        </p>
      )}
      {error && (
        <p role="alert" className="text-sm font-semibold">
          {error}
        </p>
      )}
      <fieldset className="space-y-2">
        <legend className="text-sm font-semibold">Publishing days (UK time)</legend>
        <div className="flex flex-wrap gap-3">
          {DAY_NAMES.map((day, i) => (
            <label key={day} className="flex items-center gap-1.5 text-sm">
              <input type="checkbox" name="publishDays" value={i} defaultChecked={settings.publishDays.includes(i)} /> {day}
            </label>
          ))}
        </div>
      </fieldset>
      <div className="grid gap-4 sm:grid-cols-3">
        <label className="space-y-1.5 text-sm">
          <span className="font-semibold">Publishing time</span>
          <Input type="time" name="publishTime" defaultValue={settings.publishTime} />
        </label>
        <label className="space-y-1.5 text-sm">
          <span className="font-semibold">Review emails from</span>
          <Input type="time" name="emailFrom" defaultValue={settings.emailFrom} />
        </label>
        <label className="space-y-1.5 text-sm">
          <span className="font-semibold">until</span>
          <Input type="time" name="emailTo" defaultValue={settings.emailTo} />
        </label>
      </div>
      <label className="block space-y-1.5 text-sm">
        <span className="font-semibold">Review emails go to</span>
        <Input type="email" name="reviewAddress" defaultValue={settings.reviewAddress} placeholder={reviewAddress({ ...settings, reviewAddress: '' }) || 'the first admin address'} />
      </label>
      <label className="flex items-center gap-2 text-sm">
        <input type="checkbox" name="paused" defaultChecked={settings.paused} />
        <span>
          <strong>Pause</strong>: no new drafts or review emails. Articles you have already approved still go live in their slots.
        </span>
      </label>
      <div className="space-y-1 rounded-md bg-secondary/50 p-3 text-sm">
        <p>
          <strong>Drafting engine:</strong>{' '}
          {engineOn() ? 'on (CONTENT_ENGINE_MODE is "on")' : 'off. It drafts nothing until CONTENT_ENGINE_MODE is set to "on" in apphosting.yaml.'}
        </p>
        <p>
          <strong>Models:</strong> {WRITER_MODEL.replace(/^googleai\//, '')} writes, {REVIEWER_MODEL.replace(/^googleai\//, '')} reviews, both on GEMINI_API_KEY
        </p>
        <p>
          <a className="underline underline-offset-4" href="/api/admin/engine-check">
            Check the engine
          </a>
          : says why nothing is being drafted, and tests the writer and the reviewer with a one-word prompt.
        </p>
      </div>
      <Button type="submit">Save settings</Button>
    </form>
  );
}

/* ── The topic queue ─────────────────────────────────────────────────────── */

const TOOL_NAMES: Record<string, string> = { 'week-planner': 'week planner', 'strength-test': 'strength and engine test', 'hyrox-pacer': 'HYROX pacer' };

async function Topics({ done, error, count }: { done?: string; error?: string; count?: string }) {
  const topics = await listTopics();
  if (!topics.length) {
    return (
      <form action={seedTopicsAction} className="space-y-3 rounded-lg border p-4">
        <h2 className="font-headline text-xl font-bold">Topics</h2>
        <p className="text-sm">The queue is empty. The engine loads the starting list of 32 questions on its first run, or you can load it now.</p>
        <Button type="submit">Load the starting list</Button>
      </form>
    );
  }
  const queued = topics.filter((t) => t.status === 'queued');
  const history = topics.filter((t) => t.status !== 'queued');
  const stopped = topics.filter(isEngineSkipped).sort((a, b) => b.updatedAt.localeCompare(a.updatedAt));
  return (
    <div className="space-y-8">
      <div>
        <h2 className="font-headline text-xl font-bold">Topics</h2>
        <p className="text-sm text-muted-foreground">
          The engine drafts from the top, passing over topics whose tool is not built yet. Each week the search harvest puts your own
          questions and anything you moved up first, then topics people are searching for, highest score first, then the rest. Anything
          you move down stays at the back.
        </p>
      </div>
      {done && (
        <p role="status" className="rounded-md border-2 border-accent bg-accent/10 p-3 text-sm font-semibold">
          {done === 'added'
            ? 'Added to the front of the queue. The engine drafts it on an hourly run while fewer than two articles are waiting for you.'
            : done === 'skipped'
              ? 'Skipped. It will not be drafted.'
              : done === 'requeued-all'
                ? `${/^\d{1,4}$/.test(count ?? '') ? count : 'The'} skipped topics are back in the queue. The engine drafts one per hourly run, only while fewer than two articles wait for you.`
                : 'Back in the queue.'}
        </p>
      )}
      {error && (
        <p role="alert" className="rounded-md border-2 border-foreground p-3 text-sm font-semibold">
          {error}
        </p>
      )}
      {stopped.length > 0 && (
        <form action={requeueEngineSkippedAction} className="space-y-2 rounded-lg border-2 border-accent p-4 text-sm">
          <p>
            <strong>The engine skipped {stopped.length} topic{stopped.length === 1 ? '' : 's'}</strong> after two failed drafts each. If the cause was an
            outage (a spent Gemini balance, a bad key) and not the topics, put them all back. Topics you skipped yourself stay skipped.
          </p>
          <p className="text-muted-foreground">Latest reason: {(stopped[0].lastError ?? 'none recorded').slice(0, 240)}</p>
          <Button type="submit">Put all {stopped.length} back in the queue</Button>
        </form>
      )}
      <form action={addTopicAction} className="space-y-2 rounded-lg border p-4">
        <label htmlFor="question" className="block text-sm font-semibold">
          Your own question, drafted next
        </label>
        <Input id="question" name="question" maxLength={160} placeholder="How long should I rest between wall ball sets?" />
        <select name="pillar" aria-label="Topic" className="h-10 w-full rounded-md border bg-background px-3 text-sm">
          {PILLARS.map((p) => (
            <option key={p.id} value={p.id}>
              {p.name}
            </option>
          ))}
        </select>
        <Textarea name="brief" rows={2} maxLength={BRIEF_MAX} aria-label="Brief (optional)" placeholder="Brief (optional): the angle, what to cover, what to leave out" />
        <Button type="submit">Add to the front</Button>
      </form>

      <section className="space-y-2">
        <h3 className="font-headline font-bold">Queued ({queued.length})</h3>
        <ol className="divide-y rounded-lg border">
          {queued.map((t, i) => (
            <li key={t.id} className="space-y-2 px-4 py-3 text-sm">
              <p>
                <span className="font-semibold">{t.question}</span>
                <span className="text-muted-foreground">
                  {' '}
                  · {pillarOf(t.pillar).name}
                  {t.tool ? ` · tool: ${TOOLS[t.tool].name}` : ''}
                  {!isDraftable(t) && t.needs ? ` · waits for the ${TOOL_NAMES[t.needs] ?? t.needs}` : ''}
                  {t.source === 'jon' ? ' · yours' : ''}
                  {t.source === 'search' ? ' · from search' : ''}
                  {t.search && t.search.score > 0 ? ` · ${t.search.impressions} impressions, position ${t.search.position}` : ''}
                  {t.volume && t.volume.avgMonthly > 0 ? ` · ${t.volume.avgMonthly.toLocaleString('en-GB')} UK searches a month ("${t.volume.keyword}")` : ''}
                  {t.held ? ` · moved ${t.held} by you` : ''}
                  {t.failures ? ` · ${t.failures} failed attempt` : ''}
                </span>
              </p>
              <div className="flex flex-wrap items-center gap-2">
                {(['up', 'down'] as const).map((direction) => (
                  <form key={direction} action={moveTopicAction}>
                    <input type="hidden" name="id" value={t.id} />
                    <input type="hidden" name="direction" value={direction} />
                    <Button type="submit" size="sm" variant="ghost" disabled={direction === 'up' ? i === 0 : i === queued.length - 1}>
                      Move {direction}
                    </Button>
                  </form>
                ))}
                <form action={draftTopicNowAction}>
                  <input type="hidden" name="id" value={t.id} />
                  <PendingButton size="sm" pending="Drafting… up to a minute">
                    Draft now
                  </PendingButton>
                </form>
                <form action={skipTopicAction} className="flex items-center gap-2">
                  <input type="hidden" name="id" value={t.id} />
                  <Input name="reason" placeholder="Why skip?" className="h-8 w-40" aria-label="Reason for skipping" />
                  <Button type="submit" size="sm" variant="outline">
                    Skip
                  </Button>
                </form>
              </div>
            </li>
          ))}
        </ol>
      </section>

      {history.length > 0 && (
        <section className="space-y-2">
          <h3 className="font-headline font-bold">Drafted and skipped</h3>
          <ul className="divide-y rounded-lg border text-sm">
            {history.map((t) => (
              <li key={t.id} className="flex flex-wrap items-center justify-between gap-2 px-4 py-3">
                <span>
                  {t.guideSlug ? <Link className="underline" href={`${BASE}/${t.guideSlug}`}>{t.question}</Link> : t.question}
                  <span className="text-muted-foreground">
                    {' '}
                    · {t.status === 'skipped' ? `skipped${t.skipReason ? `: ${t.skipReason}` : ''}` : t.status}
                  </span>
                </span>
                {t.status === 'skipped' && (
                  <form action={requeueTopicAction}>
                    <input type="hidden" name="id" value={t.id} />
                    <Button type="submit" size="sm" variant="ghost">
                      Put back
                    </Button>
                  </form>
                )}
              </li>
            ))}
          </ul>
        </section>
      )}
    </div>
  );
}

/* ── Search Console ──────────────────────────────────────────────────────── */

const DAY = new Intl.DateTimeFormat('en-GB', { timeZone: 'Europe/London', day: 'numeric', month: 'short', year: 'numeric' });

async function SearchView() {
  const [state, metrics, guides] = await Promise.all([getHarvestState(), listMetrics(), listAllGuides()]);
  const record = state.lastHarvestId ? await getHarvest(state.lastHarvestId) : null;
  const nextAt = state.lastHarvestAt ? new Date(Date.parse(state.lastHarvestAt) + HARVEST_EVERY_MS) : null;
  const groups = record?.groups ?? [];
  const refresh = groups.filter((g) => g.kind === 'refresh').slice(0, 20);
  const elsewhere = groups.filter((g) => g.kind === 'covered' && g.guideSlug && g.pages[0] && g.pages[0].page !== `/guides/${g.guideSlug}`).slice(0, 10);
  const added = new Set(record?.added.map((a) => a.question) ?? []);
  const fresh = groups.filter((g) => g.kind === 'new' && !added.has(asQuestion(g.top))).slice(0, 10);
  const owned = groups.filter((g) => g.kind === 'owned').slice(0, 10);
  const published = guides.filter((g) => g.status === 'published');
  const cell = 'px-3 py-2 text-left align-top';

  return (
    <div className="space-y-8">
      <div className="space-y-1">
        <h2 className="font-headline text-xl font-bold">Search</h2>
        <p className="text-sm text-muted-foreground">
          What people search for, read from Search Console once a week: 28 days ending three days before the harvest.
        </p>
        <p className="text-sm">
          {record ? (
            <>
              Last harvest {DAY.format(new Date(record.at))} ({record.window.startDate} to {record.window.endDate}):{' '}
              <strong>{record.clicks}</strong> clicks, <strong>{record.impressions}</strong> impressions, {record.rows} rows.
              {nextAt && <> Next after {DAY.format(nextAt)}.</>}
            </>
          ) : (
            'No harvest yet. The first runs on the hourly job once the site can read Search Console.'
          )}
        </p>
        {state.error && (
          <p role="alert" className="rounded-md border-2 border-foreground p-3 text-sm">
            <strong>The last attempt failed:</strong> {state.error} It tries again a day after the attempt.
          </p>
        )}
        <p className="text-sm">
          Keyword Planner:{' '}
          {state.volumeError
            ? `the last volume check failed: ${state.volumeError}`
            : state.volumesAt
              ? `${state.volumesChecked ?? 0} topic(s) checked ${DAY.format(new Date(state.volumesAt))}.`
              : 'not run yet. It runs with the weekly harvest once its credentials are set up (plan, step 10).'}
        </p>
        <p className="flex flex-wrap gap-4 text-sm">
          <a className="underline underline-offset-4" href="/api/admin/search-console-check">
            Check access
          </a>
          <a className="underline underline-offset-4" href="/api/admin/keyword-planner-check">
            Check Keyword Planner
          </a>
          {record && (
            <a className="underline underline-offset-4" href={`/api/admin/search-console-export?harvest=${record.id}`}>
              Download as CSV
            </a>
          )}
        </p>
      </div>

      {record && (
        <>
          <section className="space-y-2">
            <h3 className="font-headline font-bold">Added to the queue ({record.added.length})</h3>
            {record.added.length ? (
              <ul className="list-disc space-y-1 pl-5 text-sm">
                {record.added.map((a) => (
                  <li key={a.id}>
                    {a.question} · {a.impressions} impressions · score {a.score}
                  </li>
                ))}
              </ul>
            ) : (
              <p className="text-sm text-muted-foreground">Nothing new was searched for often enough this time.</p>
            )}
          </section>

          <section className="space-y-2">
            <h3 className="font-headline font-bold">Pages to improve ({refresh.length})</h3>
            <p className="text-sm text-muted-foreground">
              Ranking 4 to 20, close enough that a clearer answer can move them up, or a search a page exists to answer wherever it ranks: a second
              answer in an article would only compete with it. Each page&rsquo;s searches are its <code>owns</code> list in{' '}
              <code>src/lib/guides/topics.ts</code>. Highest score first.
            </p>
            <ul className="divide-y rounded-lg border text-sm">
              {refresh.map((g) => (
                <li key={g.key} className="space-y-1 px-4 py-3">
                  <p>
                    <strong>&ldquo;{g.top}&rdquo;</strong> · {g.impressions} impressions · position {g.position.toFixed(1)} · score {g.score}
                  </p>
                  <p className="text-muted-foreground">
                    {g.why}
                    {g.guideSlug && (
                      <>
                        {' '}
                        <Link className="underline" href={`${BASE}/${g.guideSlug}/edit`}>
                          Edit the article
                        </Link>
                      </>
                    )}
                  </p>
                </li>
              ))}
              {!refresh.length && <li className="px-4 py-3 text-muted-foreground">None this week.</li>}
            </ul>
          </section>

          {elsewhere.length > 0 && (
            <section className="space-y-2">
              <h3 className="font-headline font-bold">Answered, but searchers land elsewhere ({elsewhere.length})</h3>
              <ul className="list-disc space-y-1 pl-5 text-sm">
                {elsewhere.map((g) => (
                  <li key={g.key}>
                    &ldquo;{g.top}&rdquo;: {g.why}
                  </li>
                ))}
              </ul>
            </section>
          )}

          <section className="space-y-2">
            <h3 className="font-headline font-bold">Other searches nothing answers yet</h3>
            <p className="text-sm text-muted-foreground">Below the bar for adding automatically, or past this week&rsquo;s five. Add any you want written.</p>
            <ul className="divide-y rounded-lg border text-sm">
              {fresh.map((g) => (
                <li key={g.key} className="flex flex-wrap items-center justify-between gap-2 px-4 py-3">
                  <span>
                    <strong>&ldquo;{g.top}&rdquo;</strong> · {g.impressions} impressions · {pillarOf(g.pillar).name}
                  </span>
                  <form action={addTopicAction}>
                    <input type="hidden" name="question" value={asQuestion(g.top)} />
                    <input type="hidden" name="pillar" value={g.pillar} />
                    <Button type="submit" size="sm" variant="outline">
                      Add to the front
                    </Button>
                  </form>
                </li>
              ))}
              {!fresh.length && <li className="px-4 py-3 text-muted-foreground">None.</li>}
            </ul>
          </section>

          {owned.length > 0 && (
            <section className="space-y-2">
              <h3 className="font-headline font-bold">Already in the top three</h3>
              <ul className="list-disc space-y-1 pl-5 text-sm">
                {owned.map((g) => (
                  <li key={g.key}>
                    &ldquo;{g.top}&rdquo; · {g.page} · position {g.position.toFixed(1)} · {g.clicks} clicks
                  </li>
                ))}
              </ul>
            </section>
          )}
        </>
      )}

      <section className="space-y-2">
        <h3 className="font-headline font-bold">Articles</h3>
        {published.length ? (
          <div className="overflow-x-auto rounded-lg border">
            <table className="w-full text-sm">
              <thead className="bg-secondary/50">
                <tr>
                  <th className={cell}>Article</th>
                  <th className={cell}>Clicks</th>
                  <th className={cell}>Impressions</th>
                  <th className={cell}>Position</th>
                  <th className={cell}>Indexed</th>
                </tr>
              </thead>
              <tbody className="divide-y">
                {published.map((g) => {
                  const m = metrics.find((x) => x.slug === g.slug);
                  return (
                    <tr key={g.slug}>
                      <td className={cell}>
                        <Link className="underline" href={`${BASE}/${g.slug}`}>
                          {g.title}
                        </Link>
                        {m?.queries?.length ? <p className="text-xs text-muted-foreground">{m.queries.join(' · ')}</p> : null}
                      </td>
                      <td className={cell}>{m?.clicks ?? '–'}</td>
                      <td className={cell}>{m?.impressions ?? '–'}</td>
                      <td className={cell}>{m?.position ?? '–'}</td>
                      <td className={cell}>
                        {m?.index ? (m.index.verdict === 'PASS' ? 'Yes' : m.index.coverageState ?? m.index.verdict) : 'Not checked yet'}
                        {m?.index && <p className="text-xs text-muted-foreground">checked {DAY.format(new Date(m.index.checkedAt))}</p>}
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        ) : (
          <p className="text-sm text-muted-foreground">Nothing published yet.</p>
        )}
      </section>
    </div>
  );
}

/* ── Freshness ───────────────────────────────────────────────────────────── */

async function Freshness({ done, error }: { done?: string; error?: string }) {
  const guides = await listAllGuides();
  const now = new Date();
  const due = reviewsDue(guides, now);
  const published = guides.filter((g) => g.status === 'published');
  const withCoachNote = published.filter((g) => g.blocks.some((b) => b.type === 'callout' && b.kind === 'coach-note')).length;
  return (
    <div className="space-y-6">
      <p className="text-sm text-muted-foreground">
        A published guide is listed here when it was written for an earlier season than {SEASON}, or when nobody has looked at it for{' '}
        {REVIEW_INTERVAL_DAYS} days. Open it to check it against the rulebook and the facts; if it is still right, press &ldquo;Still correct&rdquo;.
        That puts a &ldquo;Checked&rdquo; date on the guide and leaves its content alone. To change it, open it and edit.
      </p>
      {done === 'checked' && <p role="status" className="rounded-md border p-3 text-sm">Recorded. The guide shows today as its checked date.</p>}
      {error && <p role="alert" className="rounded-md border border-destructive p-3 text-sm text-destructive">{error}</p>}
      <p className="text-sm">
        {published.length} published · <strong>{due.length}</strong> due a look · <strong>{withCoachNote}</strong> of {published.length} carry a coach&apos;s note from Jon.
      </p>
      {due.length === 0 ? (
        <p className="rounded-md border p-4 text-sm">Nothing is due. Every published guide stands against {SEASON} and has been looked at within {REVIEW_INTERVAL_DAYS} days.</p>
      ) : (
        <ul className="divide-y rounded-lg border">
          {due.map((d) => (
            <li key={d.slug} className="flex flex-wrap items-center justify-between gap-3 p-4">
              <div className="min-w-0">
                <Link href={`${BASE}/${d.slug}`} className="font-semibold underline underline-offset-4">
                  {d.title}
                </Link>
                <p className="text-sm text-muted-foreground">{describeDue(d)}</p>
              </div>
              <div className="flex items-center gap-2">
                <Button asChild variant="outline" size="sm">
                  <Link href={`${BASE}/${d.slug}/edit`}>Edit</Link>
                </Button>
                <form action={markGuideCheckedAction}>
                  <input type="hidden" name="slug" value={d.slug} />
                  <Button type="submit" size="sm">
                    Still correct
                  </Button>
                </form>
              </div>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}

/* ── Performance ─────────────────────────────────────────────────────────── */

async function Performance() {
  const [guides, metrics, clicks, leads, app] = await Promise.all([
    listAllGuides(),
    listMetrics(),
    listClicks(),
    leadsByGuide(),
    getAppSignupsBySrc(),
  ]);
  const rows = performanceRows(guides, metrics, clicks, leads, new Date(), app);
  const sources = app ? appSourceRows(app) : [];
  const titles = new Map(guides.map((g) => [guideSrc(g.slug), g.title]));
  const flagged = rows.filter((r) => r.flags.length);
  const cell = 'px-3 py-2 text-left align-top';
  const n = (v: number | undefined) => (v === undefined ? '–' : v);

  return (
    <div className="space-y-8">
      <div className="space-y-1">
        <h2 className="font-headline text-xl font-bold">Performance</h2>
        <p className="text-sm text-muted-foreground">
          Search numbers are the 28 days of the latest weekly harvest. Tool and call-to-action clicks are counted on the server for every
          reader, with nothing stored about them. Leads are sign-ups (the free plan, or the week planner) that came from an article&rsquo;s call to action or tool.
          App sign-ups are accounts the app credits to the article: the reader clicked through and signed up, or left an address here first and
          signed up later. Each account counts once: for the page it clicked through from, or else the page where it first left an address. An
          account found by email shows up the day after, once the app&rsquo;s nightly sync has matched the address. Trials and paying are where
          those accounts are today.
        </p>
        {!app && (
          <p className="text-sm font-semibold">
            The app could not be asked for its numbers just now (the bridge is down, or not set up here), so the app columns are blank.
          </p>
        )}
        {app?.truncated && <p className="text-sm font-semibold">The app counted only its first 20,000 accounts: the numbers are low.</p>}
      </div>

      {flagged.length > 0 && (
        <section className="space-y-2 rounded-lg border-2 border-accent p-4 text-sm">
          <h3 className="font-headline font-bold">Needs a look ({flagged.length})</h3>
          <ul className="space-y-2">
            {flagged.map((r) => (
              <li key={r.slug}>
                <Link className="font-semibold underline" href={`${BASE}/${r.slug}`}>
                  {r.title}
                </Link>
                {r.flags.map((f) => (
                  <p key={f} className="text-muted-foreground">
                    {FLAG_WORDS[f]}
                  </p>
                ))}
              </li>
            ))}
          </ul>
        </section>
      )}

      {rows.length ? (
        <div className="overflow-x-auto rounded-lg border">
          <table className="w-full min-w-[960px] text-sm">
            <thead className="bg-secondary/50">
              <tr>
                <th className={cell}>Article</th>
                <th className={cell}>Days live</th>
                <th className={cell}>Indexed</th>
                <th className={cell}>Clicks</th>
                <th className={cell}>Impressions</th>
                <th className={cell}>Position</th>
                <th className={cell}>Tool clicks</th>
                <th className={cell}>CTA clicks</th>
                <th className={cell}>Leads</th>
                <th className={cell}>App sign-ups</th>
                <th className={cell}>Trials</th>
                <th className={cell}>Paying</th>
              </tr>
            </thead>
            <tbody className="divide-y">
              {rows.map((r) => (
                <tr key={r.slug} className={r.flags.length ? 'bg-accent/10' : ''}>
                  <td className={cell}>
                    <Link className="underline" href={`${BASE}/${r.slug}`}>
                      {r.title}
                    </Link>
                  </td>
                  <td className={cell}>{r.days}</td>
                  <td className={cell}>{r.indexed === 'yes' ? 'Yes' : r.indexed === 'no' ? (r.coverage ?? 'No') : 'Not checked yet'}</td>
                  <td className={cell}>{n(r.clicks)}</td>
                  <td className={cell}>{n(r.impressions)}</td>
                  <td className={cell}>{n(r.position)}</td>
                  <td className={cell}>{r.toolClicks}</td>
                  <td className={cell}>{r.ctaClicks}</td>
                  <td className={cell}>{r.leads}</td>
                  <td className={cell}>{n(r.app?.signups)}</td>
                  <td className={cell}>{n(r.app?.trials)}</td>
                  <td className={cell}>{n(r.app?.paying)}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      ) : (
        <p className="text-sm text-muted-foreground">Nothing published yet.</p>
      )}

      {sources.length > 0 && (
        <section className="space-y-2">
          <h3 className="font-headline text-lg font-bold">App sign-ups by page</h3>
          <p className="text-sm text-muted-foreground">
            Every page on the site that has brought an account, articles and hand-built pages alike. &ldquo;Clicked through&rdquo; signed up from a link here;
            &ldquo;by email&rdquo; left an address here first.
          </p>
          <div className="overflow-x-auto rounded-lg border">
            <table className="w-full min-w-[640px] text-sm">
              <thead className="bg-secondary/50">
                <tr>
                  <th className={cell}>Page</th>
                  <th className={cell}>Clicked through</th>
                  <th className={cell}>By email</th>
                  <th className={cell}>Trials</th>
                  <th className={cell}>Paying</th>
                </tr>
              </thead>
              <tbody className="divide-y">
                {sources.map((r) => (
                  <tr key={r.src}>
                    <td className={cell}>{titles.get(r.src) ?? r.src}</td>
                    <td className={cell}>{r.direct.signups}</td>
                    <td className={cell}>{r.viaEmail.signups}</td>
                    <td className={cell}>{r.total.trials}</td>
                    <td className={cell}>{r.total.paying}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </section>
      )}
    </div>
  );
}

/* ── Core updates ────────────────────────────────────────────────────────── */

async function UpdatesView({ id, start, end }: { id?: string; start?: string; end?: string }) {
  const update = pickUpdate(id, start, end);
  const state = updateState(update, new Date());
  let report: UpdateReport | null = null;
  let error: string | null = null;
  if (state.kind === 'ready' && update.start && update.end) {
    try {
      report = await compareUpdate(liveSearchConsole, searchConsoleSite(), { ...update, start: update.start, end: update.end });
    } catch (e) {
      error = e instanceof Error ? e.message : String(e);
    }
  }
  const link = 'underline underline-offset-4';

  return (
    <div className="space-y-8">
      <div className="space-y-2">
        <h2 className="font-headline text-xl font-bold">Core updates</h2>
        <p className="text-sm text-muted-foreground">
          Whether a Google core update moved the site, Google&rsquo;s way: the week before it began against the first full week after it finished, read
          from Search Console (Web results). Rank trackers cannot show this reliably any more: results are personalised, and Google has tested hiding them
          from logged-out visitors.
        </p>
        <nav aria-label="Core updates" className="flex flex-wrap gap-3 text-sm">
          {CORE_UPDATES.map((u) => (
            <Link key={u.id} href={`${BASE}/updates?update=${u.id}`} className={link} aria-current={u.id === update.id ? 'page' : undefined}>
              {u.id === update.id ? <strong>{u.name}</strong> : u.name}
            </Link>
          ))}
        </nav>
      </div>

      <section className="space-y-2">
        <h3 className="font-headline font-bold">{update.id === 'custom' ? `Your dates: ${update.name}` : update.name}</h3>
        {update.start && (
          <p className="text-sm">
            Rolled out {update.start}
            {update.end ? ` to ${update.end}` : ', still rolling out'}.
          </p>
        )}
        {update.note && <p className="text-sm text-muted-foreground">{update.note}</p>}
        {state.kind === 'announced' && (
          <p className="text-sm">
            Not started yet. When the{' '}
            <a className={link} href="https://status.search.google.com/">
              Search Status Dashboard
            </a>{' '}
            shows it starting and then finishing, add its dates to <code>CORE_UPDATES</code> in <code>src/lib/google/core-updates.ts</code>, or put them
            in the form below. Change nothing on the site while it rolls out.
          </p>
        )}
        {state.kind === 'rolling' && (
          <p className="text-sm">Still rolling out. Compare once it has finished and a full week has passed. Change nothing on the site meanwhile.</p>
        )}
        {state.kind === 'settling' && (
          <p className="text-sm">
            The week after runs {state.after.startDate} to {state.after.endDate}, and Search Console&rsquo;s numbers settle about three days later: the
            comparison is ready on <strong>{state.readyOn}</strong>.
          </p>
        )}
        {error && (
          <p role="alert" className="rounded-md border-2 border-foreground p-3 text-sm">
            <strong>Search Console could not be read:</strong> {error}{' '}
            <a className={link} href="/api/admin/search-console-check">
              Check access
            </a>
          </p>
        )}
      </section>

      {report && <CoreUpdateReport report={report} />}

      <section className="space-y-2">
        <h3 className="font-headline font-bold">Compare other dates</h3>
        <p className="text-sm text-muted-foreground">
          The update&rsquo;s first and last day from the Search Status Dashboard. Compares the week before the first with the week after the last.
        </p>
        <form method="get" action={`${BASE}/updates`} className="flex flex-wrap items-end gap-3">
          <label className="space-y-1 text-sm">
            <span className="block">First day</span>
            <Input type="date" name="start" defaultValue={update.start} required />
          </label>
          <label className="space-y-1 text-sm">
            <span className="block">Last day</span>
            <Input type="date" name="end" defaultValue={update.end} required />
          </label>
          <Button type="submit" variant="outline">
            Compare
          </Button>
        </form>
      </section>
    </div>
  );
}
