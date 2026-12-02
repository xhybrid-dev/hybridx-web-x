// src/lib/google/core-updates.ts
//
// Did a core update move this site, and where? Google's own method
// (developers.google.com/search/docs/ranking/core-updates, read 2 December 2026):
//
//   1. Wait until the update has finished, then a full week more.
//   2. Compare that week with the week before the update began.
//   3. Look at the top pages and searches. A small drop (Google's example:
//      position 2 to 4) needs no drastic action, and Google advises against
//      changing content that already performs well. A large drop (4 to 29) is
//      worth reading against its self-assessment questions.
//
// Rank trackers read their own logged-out results, which personalisation and
// Google's logged-in experiments make less and less like what searchers see.
// Search Console counts what searchers were actually shown, so this reads
// Search Console: Web results only (images, video and news are separate search
// types there).
//
// Everything here is pure apart from compareUpdate, which is given the Search
// Console dependencies so the tests can use a fake. It only reads.

import { searchAnalytics, type ScRow, type SearchConsoleDeps } from './search-console';

export interface CoreUpdate {
  id: string;
  name: string;
  /** For the feedback form in Search Console (developers.google.com/search/docs/ranking/submit-feedback). */
  hashtag?: string;
  /** Rollout days from the Search Status Dashboard, YYYY-MM-DD. Absent until known. */
  start?: string;
  end?: string;
  note?: string;
}

/**
 * Newest first. When the Search Status Dashboard shows an update starting, add
 * its start; when it shows it finished, its end. The comparison is ready ten
 * days after the end: a week, and three days for the numbers to settle.
 */
export const CORE_UPDATES: readonly CoreUpdate[] = [
  {
    id: 'december-2026',
    name: 'December 2026 core update',
    hashtag: '#DecemberCoreUpdate2026',
    note:
      'Announced on 24 November 2026, before it began: aimed at how relevant content is understood and ranked, at longer and more complex questions, and at results for people with personalisation turned on.',
  },
  {
    id: 'november-2026',
    name: 'November 2026 core update',
    hashtag: '#NovemberCoreUpdate2026',
    start: '2026-11-10',
    end: '2026-11-24',
  },
];

/* ── Dates ──────────────────────────────────────────────────────────────── */

export interface DayWindow {
  startDate: string;
  endDate: string;
}

const DAY_MS = 86_400_000;
/** Search Console's numbers take about this long to settle (search-console.ts, harvestWindow). */
export const SETTLE_DAYS = 3;
const WEEK = 7;

const ISO_DAY = /^\d{4}-\d{2}-\d{2}$/;
const ms = (day: string) => Date.parse(`${day}T00:00:00Z`);
const dayOf = (t: number) => new Date(t).toISOString().slice(0, 10);
const shift = (day: string, days: number) => dayOf(ms(day) + days * DAY_MS);

/** A real calendar day written YYYY-MM-DD. */
export function isDay(value: unknown): value is string {
  return typeof value === 'string' && ISO_DAY.test(value) && dayOf(ms(value)) === value;
}

/** The week before the update began, the first full week after it finished, and the day the comparison can be made. */
export function updateWindows(start: string, end: string): { before: DayWindow; after: DayWindow; readyOn: string } {
  return {
    before: { startDate: shift(start, -WEEK), endDate: shift(start, -1) },
    after: { startDate: shift(end, 1), endDate: shift(end, WEEK) },
    readyOn: shift(end, WEEK + SETTLE_DAYS),
  };
}

export type UpdateState =
  | { kind: 'announced' }
  | { kind: 'rolling'; start: string }
  | { kind: 'settling'; readyOn: string; after: DayWindow }
  | { kind: 'ready' };

export function updateState(u: Pick<CoreUpdate, 'start' | 'end'>, now: Date): UpdateState {
  if (!u.start) return { kind: 'announced' };
  if (!u.end) return { kind: 'rolling', start: u.start };
  const w = updateWindows(u.start, u.end);
  return dayOf(now.getTime()) < w.readyOn ? { kind: 'settling', readyOn: w.readyOn, after: w.after } : { kind: 'ready' };
}

/**
 * The update to show: two valid days in order make a custom comparison (any
 * update not listed yet); otherwise the one asked for by id; otherwise the
 * newest with both dates.
 */
export function pickUpdate(id?: string, start?: string, end?: string): CoreUpdate {
  if (isDay(start) && isDay(end) && start <= end) return { id: 'custom', name: `${start} to ${end}`, start, end };
  return CORE_UPDATES.find((u) => u.id === id) ?? CORE_UPDATES.find((u) => u.start && u.end) ?? CORE_UPDATES[0];
}

/* ── The comparison ─────────────────────────────────────────────────────── */

export interface Side {
  clicks: number;
  impressions: number;
  /** Average position, weighted by impressions. */
  position: number;
}

export type Verdict = 'large-drop' | 'gone' | 'small-drop' | 'up' | 'new' | 'steady' | 'thin';

export interface Change {
  /** A path on hybridx.club (or the full address on another host), or a search as typed. */
  key: string;
  before?: Side;
  after?: Side;
  verdict: Verdict;
  /** Clicks after minus clicks before. */
  clicks: number;
}

/** Fewer impressions than this across both weeks, and a position is noise. */
export const MIN_IMPRESSIONS = 20;
/** Positions lost that make a drop large wherever it starts (Google's example lost 25). */
export const LARGE_DROP = 10;
/** Positions lost that make a drop large when they also take it off page one. */
export const OFF_PAGE_ONE_DROP = 5;
const PAGE_ONE = 10;

export function verdictFor(before?: Side, after?: Side): Verdict {
  const b = before?.impressions ? before : undefined;
  const a = after?.impressions ? after : undefined;
  if ((b?.impressions ?? 0) + (a?.impressions ?? 0) < MIN_IMPRESSIONS) return 'thin';
  if (!b) return 'new';
  if (!a) return 'gone';
  const drop = a.position - b.position;
  if (drop >= LARGE_DROP || (b.position <= PAGE_ONE && a.position > PAGE_ONE && drop >= OFF_PAGE_ONE_DROP)) return 'large-drop';
  if (drop >= 1) return 'small-drop';
  if (drop <= -1) return 'up';
  return 'steady';
}

/** What needs looking at first. */
const ORDER: Record<Verdict, number> = { 'large-drop': 0, gone: 1, 'small-drop': 2, up: 3, new: 4, steady: 5, thin: 6 };

const HOST = /^https?:\/\/(www\.)?hybridx\.club(?=\/|$)/i;
const pathOf = (url: string) => (HOST.test(url) ? url.replace(HOST, '') || '/' : url);

function sum(rows: ScRow[], key: (r: ScRow) => string): Map<string, Side> {
  const out = new Map<string, { clicks: number; impressions: number; weighted: number }>();
  for (const r of rows) {
    const k = key(r);
    const s = out.get(k) ?? { clicks: 0, impressions: 0, weighted: 0 };
    s.clicks += r.clicks;
    s.impressions += r.impressions;
    s.weighted += r.position * r.impressions;
    out.set(k, s);
  }
  return new Map([...out].map(([k, s]) => [k, { clicks: s.clicks, impressions: s.impressions, position: s.impressions ? s.weighted / s.impressions : 0 }]));
}

/** Every page (or search) in either week, compared, most in need of a look first. */
export function compareRows(before: ScRow[], after: ScRow[], by: 'page' | 'query'): Change[] {
  const key = by === 'page' ? (r: ScRow) => pathOf(r.page) : (r: ScRow) => r.query;
  const b = sum(before, key);
  const a = sum(after, key);
  return [...new Set([...b.keys(), ...a.keys()])]
    .map((k) => {
      const x = b.get(k);
      const y = a.get(k);
      return { key: k, before: x, after: y, verdict: verdictFor(x, y), clicks: (y?.clicks ?? 0) - (x?.clicks ?? 0) };
    })
    .sort((p, q) => ORDER[p.verdict] - ORDER[q.verdict] || p.clicks - q.clicks || (q.before?.impressions ?? 0) - (p.before?.impressions ?? 0));
}

/** The whole site's week, from the by-page rows. */
export function siteTotals(rows: ScRow[]): Side {
  return sum(rows, () => 'site').get('site') ?? { clicks: 0, impressions: 0, position: 0 };
}

export interface UpdateReport {
  update: CoreUpdate;
  before: DayWindow;
  after: DayWindow;
  site: { before: Side; after: Side };
  pages: Change[];
  queries: Change[];
}

/** Reads both weeks from Search Console, by page and by search, and compares them. */
export async function compareUpdate(deps: SearchConsoleDeps, site: string, update: CoreUpdate & { start: string; end: string }): Promise<UpdateReport> {
  const { before, after } = updateWindows(update.start, update.end);
  const [pagesBefore, pagesAfter, queriesBefore, queriesAfter] = await Promise.all([
    searchAnalytics(deps, site, before, ['page']),
    searchAnalytics(deps, site, after, ['page']),
    searchAnalytics(deps, site, before, ['query']),
    searchAnalytics(deps, site, after, ['query']),
  ]);
  return {
    update,
    before,
    after,
    site: { before: siteTotals(pagesBefore), after: siteTotals(pagesAfter) },
    pages: compareRows(pagesBefore, pagesAfter, 'page'),
    queries: compareRows(queriesBefore, queriesAfter, 'query'),
  };
}
