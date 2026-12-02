// The core update check (src/lib/google/core-updates.ts): Google's own way to
// tell whether an update moved the site. The week before it began against the
// first full week after it finished, read from Search Console.

import { createElement } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { describe, expect, it } from 'vitest';
import CoreUpdateReport from '@/components/admin/guides/CoreUpdateReport';
import {
  CORE_UPDATES,
  compareRows,
  compareUpdate,
  isDay,
  pickUpdate,
  siteTotals,
  updateState,
  updateWindows,
  verdictFor,
} from '../google/core-updates';
import type { ScRow, SearchConsoleDeps } from '../google/search-console';

const side = (position: number, impressions = 100, clicks = 10) => ({ clicks, impressions, position });
const row = (key: { page?: string; query?: string }, impressions: number, position: number, clicks = 0): ScRow => ({
  query: key.query ?? '',
  page: key.page ? `https://hybridx.club${key.page}` : '',
  clicks,
  impressions,
  ctr: impressions ? clicks / impressions : 0,
  position,
});

describe('the weeks compared', () => {
  it('are the week before the November 2026 update and the first full week after it', () => {
    const november = CORE_UPDATES.find((u) => u.id === 'november-2026')!;
    expect([november.start, november.end]).toEqual(['2026-11-10', '2026-11-24']);
    expect(updateWindows(november.start!, november.end!)).toEqual({
      before: { startDate: '2026-11-03', endDate: '2026-11-09' },
      after: { startDate: '2026-11-25', endDate: '2026-12-01' },
      readyOn: '2026-12-04',
    });
  });

  it('are ready only once the week after has settled', () => {
    const u = { start: '2026-11-10', end: '2026-11-24' };
    expect(updateState(u, new Date('2026-12-02T09:00:00Z'))).toMatchObject({ kind: 'settling', readyOn: '2026-12-04' });
    expect(updateState(u, new Date('2026-12-04T00:30:00Z'))).toEqual({ kind: 'ready' });
    expect(updateState({ start: '2026-12-08' }, new Date('2026-12-10T09:00:00Z'))).toEqual({ kind: 'rolling', start: '2026-12-08' });
    expect(updateState({}, new Date())).toEqual({ kind: 'announced' });
  });

  it('can be any two real days, in order', () => {
    expect(pickUpdate(undefined, '2026-03-02', '2026-03-16')).toMatchObject({ id: 'custom', start: '2026-03-02', end: '2026-03-16' });
    expect(pickUpdate('december-2026', '2026-03-16', '2026-03-02').id).toBe('december-2026');
    expect(pickUpdate(undefined, '2026-02-30', '2026-03-16').id).toBe('november-2026');
    expect(isDay('2026-02-29')).toBe(false);
    expect(isDay('2028-02-29')).toBe(true);
    expect(isDay('<script>')).toBe(false);
  });

  it('every listed update has an id, a name and dates in order', () => {
    for (const u of CORE_UPDATES) {
      expect(u.id).toMatch(/^[a-z0-9-]+$/);
      if (u.start) expect(isDay(u.start)).toBe(true);
      if (u.end) expect(isDay(u.end) && u.start! <= u.end).toBe(true);
    }
  });
});

describe('what a move means', () => {
  it("follows Google's examples: 2 to 4 is small, 4 to 29 is large", () => {
    expect(verdictFor(side(2), side(4))).toBe('small-drop');
    expect(verdictFor(side(4), side(29))).toBe('large-drop');
  });

  it('counts falling off page one by five or more as large', () => {
    expect(verdictFor(side(7), side(12))).toBe('large-drop');
    expect(verdictFor(side(9.5), side(11))).toBe('small-drop');
  });

  it('says up, steady, new and gone, and stays quiet on too few impressions', () => {
    expect(verdictFor(side(9), side(5))).toBe('up');
    expect(verdictFor(side(5), side(5.6))).toBe('steady');
    expect(verdictFor(undefined, side(8))).toBe('new');
    expect(verdictFor(side(8), undefined)).toBe('gone');
    expect(verdictFor(side(3, 6), side(40, 5))).toBe('thin');
  });
});

describe('comparing the rows', () => {
  const before = [
    row({ page: '/free-hyrox-plan' }, 300, 4, 30),
    row({ page: '/calculators/hyrox-pacer' }, 200, 2, 40),
    row({ page: '/guides/old' }, 50, 9, 2),
    row({ page: '/vdot' }, 5, 20),
  ];
  const after = [
    row({ page: '/free-hyrox-plan' }, 120, 29, 2),
    row({ page: '/calculators/hyrox-pacer' }, 220, 4, 35),
    row({ page: '/vdot' }, 4, 30),
  ];

  it('puts the large drops first, then what vanished, then the small moves', () => {
    const pages = compareRows(before, after, 'page');
    expect(pages.map((p) => [p.key, p.verdict])).toEqual([
      ['/free-hyrox-plan', 'large-drop'],
      ['/guides/old', 'gone'],
      ['/calculators/hyrox-pacer', 'small-drop'],
      ['/vdot', 'thin'],
    ]);
    expect(pages[0].clicks).toBe(-28);
  });

  it('totals the site with the position weighted by impressions', () => {
    expect(siteTotals(after)).toEqual({ clicks: 37, impressions: 344, position: (120 * 29 + 220 * 4 + 4 * 30) / 344 });
  });
});

describe('reading Search Console', () => {
  it('asks for both weeks, by page and by search, for Web results', async () => {
    const asked: Record<string, unknown>[] = [];
    const deps: SearchConsoleDeps = {
      token: async () => 'token',
      fetch: (async (_url: string, init?: RequestInit) => {
        const body = JSON.parse(String(init?.body)) as { startDate: string; dimensions: string[] };
        asked.push(body);
        const first = body.startDate === '2026-11-03';
        const keys = (k: string) => (body.dimensions[0] === 'page' ? [`https://hybridx.club${k}`] : [k]);
        return Response.json({
          rows: [{ keys: keys(body.dimensions[0] === 'page' ? '/free-hyrox-plan' : 'hyrox training plan'), clicks: 5, impressions: 100, ctr: 0.05, position: first ? 4 : 29 }],
        });
      }) as typeof fetch,
    };
    const report = await compareUpdate(deps, 'sc-domain:hybridx.club', { id: 'x', name: 'x', start: '2026-11-10', end: '2026-11-24' });
    expect(asked.map((b) => [b.startDate, b.endDate, b.dimensions, b.type])).toEqual([
      ['2026-11-03', '2026-11-09', ['page'], 'web'],
      ['2026-11-25', '2026-12-01', ['page'], 'web'],
      ['2026-11-03', '2026-11-09', ['query'], 'web'],
      ['2026-11-25', '2026-12-01', ['query'], 'web'],
    ]);
    expect(report.pages[0]).toMatchObject({ key: '/free-hyrox-plan', verdict: 'large-drop' });
    expect(report.queries[0]).toMatchObject({ key: 'hyrox training plan', verdict: 'large-drop' });
    expect(report.site.before.position).toBe(4);
  });
});

describe('the report on the Updates page', () => {
  const update = { id: 'november-2026', name: 'November 2026 core update', hashtag: '#NovemberCoreUpdate2026', start: '2026-11-10', end: '2026-11-24' };
  const windows = updateWindows(update.start, update.end);
  const render = (before: ScRow[], after: ScRow[], queries: ScRow[] = []) =>
    renderToStaticMarkup(
      createElement(CoreUpdateReport, {
        report: {
          update,
          ...windows,
          site: { before: siteTotals(before), after: siteTotals(after) },
          pages: compareRows(before, after, 'page'),
          queries: compareRows(queries, [], 'query'),
        },
      }),
    );

  it('names the large drops, points to the self-assessment and gives the feedback hashtag', () => {
    const html = render([row({ page: '/free-hyrox-plan' }, 300, 4, 30)], [row({ page: '/free-hyrox-plan' }, 120, 29, 2)]);
    expect(html).toContain('1 page(s) dropped a long way and 0 disappeared.');
    expect(html).toContain('#NovemberCoreUpdate2026');
    expect(html).toContain('creating-helpful-content');
    expect(html).toContain('30 → 2 (-28)');
    expect(html).toContain('2026-11-03 to 2026-11-09 against 2026-11-25 to 2026-12-01');
  });

  it('says to leave small moves alone, and counts what was too thin to show', () => {
    const html = render(
      [row({ page: '/calculators/hyrox-pacer' }, 200, 2, 40), row({ page: '/vdot' }, 5, 20)],
      [row({ page: '/calculators/hyrox-pacer' }, 220, 4, 35), row({ page: '/vdot' }, 4, 30)],
    );
    expect(html).toContain('Google advises against changing pages that perform well after a small drop');
    expect(html).not.toContain('#NovemberCoreUpdate2026');
    expect(html).toContain('Small drop: leave it');
    expect(html).toContain('1 more with fewer than 20 impressions');
    expect(html).not.toContain('/vdot');
  });

  it('shows a search as text, never as markup', () => {
    const html = render([], [], [row({ query: '<img src=x onerror=alert(1)> hyrox' }, 50, 6)]);
    expect(html).toContain('&lt;img src=x onerror=alert(1)&gt; hyrox');
    expect(html).not.toContain('<img');
  });
});
