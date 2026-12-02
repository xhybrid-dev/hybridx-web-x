// The searches a hand-built page exists to answer (src/lib/guides/owned.ts).
//
// Two of the first six live guides answered what a hand-built page is for:
// "12-week HYROX training plan PDF" restated /free-hyrox-plan and sent its
// readers there, and "Your first HYROX training program" restated it again.
// Neither the harvest nor the duplicate checks compared anything with the
// hand-built pages, so nothing stopped them.

import { describe, expect, it } from 'vitest';
import { CANDIDATES } from '../guides/candidates';
import { ownerOf, searchWords } from '../guides/owned';
import { SITE_PAGES } from '../guides/topics';

describe('the words of a search', () => {
  it('keeps the subject, in one spelling, and drops the rest', () => {
    expect(searchWords('Free 12-week HYROX training plans (PDF)')).toEqual(['free', '12', 'week', 'hyrox', 'train', 'plan', 'pdf']);
    expect(searchWords('How do I improve my VO2 max?')).toEqual(['improve', 'vo2max']);
    expect(searchWords("HYROX penalties and no-reps: what's changed")).toEqual(['hyrox', 'penalty', 'no', 'rep', 'changed']);
  });
});

describe('the owned searches', () => {
  const phrases = SITE_PAGES.flatMap((p) => (p.owns ?? []).map((phrase) => ({ route: p.route, phrase })));

  it('belong to the page that lists them, and to no other', () => {
    for (const { route, phrase } of phrases) {
      expect(searchWords(phrase).length, phrase).toBeGreaterThan(0);
      expect(ownerOf(phrase)?.route, phrase).toBe(route);
    }
  });

  it('are listed for every pillar page and tool', () => {
    for (const p of SITE_PAGES.filter((x) => x.pillar)) expect(p.owns?.length ?? 0, p.route).toBeGreaterThan(0);
  });
});

describe('who owns a search', () => {
  it('catches the two live guides that restate the free plan', () => {
    expect(ownerOf('12-week HYROX training plan PDF')?.route).toBe('/free-hyrox-plan');
    expect(ownerOf('Your first HYROX training program')?.route).toBe('/free-hyrox-plan');
  });

  it('gives a search plus filler words to the page, in any order', () => {
    expect(ownerOf('free hyrox training plan pdf 2027')?.route).toBe('/free-hyrox-plan');
    expect(ownerOf('hyrox plan beginners')?.route).toBe('/free-hyrox-plan');
    expect(ownerOf('how do I improve my vo2 max')?.route).toBe('/build-a-bigger-engine');
    expect(ownerOf('What is ATHX?')?.route).toBe('/athx-2027');
    expect(ownerOf('predict my marathon time')?.route).toBe('/calculators/race-time-predictor');
    expect(ownerOf('hyrox split calculator')?.route).toBe('/calculators/hyrox-pacer');
  });

  it('gives the more specific page the longer search', () => {
    expect(ownerOf('hyrox training plan')?.route).toBe('/free-hyrox-plan');
    expect(ownerOf('hyrox training plan structure')?.route).toBe('/hyrox-training-plan');
    expect(ownerOf('hyrox training')?.route).toBe('/how-to-train-for-hyrox');
    expect(ownerOf('athx book')?.route).toBe('/books');
  });

  it('leaves a narrower question for an article', () => {
    for (const q of [
      'Hyrox training plan for over 50s',
      'How do I train the sled push without a sled?',
      'Singles or doubles for a first HYROX?',
      'Should I plan to compete in ATHX?',
      'Before you try 100 wall balls, can you do 100 unbroken air squats?',
      'I have 8 weeks until my HYROX: what do I cut?',
      'What shoes for hyrox?',
    ]) {
      expect(ownerOf(q), q).toBeNull();
    }
  });

  it('leaves every starting topic to the engine', () => {
    const owned = CANDIDATES.map((c) => ({ q: c.question, o: ownerOf(c.question) })).filter((x) => x.o);
    expect(owned).toEqual([]);
  });
});
