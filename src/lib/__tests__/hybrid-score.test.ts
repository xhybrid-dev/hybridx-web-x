// The Hybrid Score (/score). The anchors, weights and archetype rules are
// Jon's (21 December 2026); these examples pin them to the number. Change an
// anchor only with Jon, and update the examples with it.

import { describe, expect, it } from 'vitest';
import {
  ARCHETYPES,
  ARCHETYPE_FOCUS,
  AXES,
  AXIS_META,
  BENCHMARKS,
  classify,
  interpolate,
  invalid,
  leadSegment,
  parseScoreInput,
  scoreHybrid,
  scoreQuery,
  type ScoreInput,
} from '@/lib/calculators/hybrid-score';
import { requireMagnet } from '@/lib/magnets';

const base = (over: Partial<ScoreInput['values']> = {}, rest: Partial<ScoreInput> = {}): ScoreInput => ({
  gender: 'male',
  unit: 'kg',
  erg: 'row',
  bodyweight: 80,
  values: {
    aerobicRunning: 1320, // 22:00, the 60 anchor
    speedVo2: 245,
    cardiacErg: 445,
    lowerStrength: 108, // 1.35 × 80
    posteriorStrength: 132, // 1.65 × 80
    muscularEndurance: 35,
    ...over,
  },
  ...rest,
});

describe('interpolation against the anchors', () => {
  const run5k = BENCHMARKS.male.run5k;

  it('scores each anchor exactly, in both directions', () => {
    [20, 40, 60, 80, 100].forEach((score, i) => {
      expect(interpolate(run5k[i], run5k)).toBe(score);
      expect(interpolate(BENCHMARKS.male.pushups[i], BENCHMARKS.male.pushups)).toBe(score);
    });
  });

  it('is a straight line between anchors', () => {
    // 23:45 is halfway between 25:30 (40) and 22:00 (60).
    expect(interpolate(1425, run5k)).toBe(50);
    expect(interpolate(1.475, BENCHMARKS.male.squat)).toBe(70);
  });

  it('caps at 100 and carries the first slope down to a floor of 5', () => {
    expect(interpolate(900, run5k)).toBe(100);
    expect(interpolate(100, BENCHMARKS.male.pushups)).toBe(100);
    // 32:15 is 135 s past the 20 anchor; the first segment is 20 points per 270 s.
    expect(interpolate(1935, run5k)).toBe(10);
    expect(interpolate(3600, run5k)).toBe(5);
    expect(interpolate(0, BENCHMARKS.male.pushups)).toBe(5);
  });

  it('uses the brief’s SkiErg anchors', () => {
    expect(BENCHMARKS.male.ski1k).toEqual([280, 260, 240, 220, 205]);
    expect(BENCHMARKS.female.ski1k).toEqual([320, 295, 275, 255, 235]);
  });
});

describe('worked examples', () => {
  it('an athlete at every 60 anchor scores 60 and is Balanced', () => {
    const r = scoreHybrid(base());
    expect(Object.values(r.axes)).toEqual([60, 60, 60, 60, 60, 60]);
    expect(r.overall).toBe(60);
    expect(r.archetype).toBe('Balanced Hybrid');
    // Ties name the first axis.
    expect(r.limiter).toEqual({ axis: 'aerobicRunning', score: 60 });
  });

  it('a strong lifter with a slow 5 km is Strength-Dominant, limited by the aerobic run', () => {
    // The prototype's "strength" preset: 88 kg, 26:15, 4:48, 7:20 row, 155 squat, 195 deadlift, 48 push-ups.
    const r = scoreHybrid(
      base(
        { aerobicRunning: 26 * 60 + 15, speedVo2: 4 * 60 + 48, cardiacErg: 7 * 60 + 20, lowerStrength: 155, posteriorStrength: 195, muscularEndurance: 48 },
        { bodyweight: 88 },
      ),
    );
    // Squat 155 / 88 = 1.76 × BW, between 1.60 (80) and 1.85 (100): 92.9. Deadlift 2.22 × BW: 97.7.
    expect(r.axes).toEqual({ aerobicRunning: 37, speedVo2: 39, cardiacErg: 63, lowerStrength: 93, posteriorStrength: 98, muscularEndurance: 77 });
    expect(r.macros).toEqual({ running: 38, erg: 63, strength: 89 });
    // 38 × 0.40 + 63 × 0.25 + 89 × 0.35 = 15.2 + 15.75 + 31.15 = 62.1
    expect(r.overall).toBe(62);
    expect(r.archetype).toBe('Strength-Dominant');
    expect(r.limiter).toEqual({ axis: 'aerobicRunning', score: 37 });
    expect(r.strongest).toEqual({ axis: 'posteriorStrength', score: 98 });
  });

  it('kg or lbs gives the same score', () => {
    const kg = base({ lowerStrength: 120, posteriorStrength: 150 });
    const lb = base({ lowerStrength: 120 / 0.45359237, posteriorStrength: 150 / 0.45359237 }, { unit: 'lbs', bodyweight: 80 / 0.45359237 });
    expect(scoreHybrid(lb)).toEqual(scoreHybrid(kg));
  });

  it('a skipped erg moves its weight to running and strength in proportion', () => {
    const r = scoreHybrid(base({ cardiacErg: null, aerobicRunning: 1170, speedVo2: 215 }));
    expect(r.macros).toEqual({ running: 80, erg: null, strength: 60 });
    // (80 × 0.40 + 60 × 0.35) / 0.75 = 70.67
    expect(r.overall).toBe(71);
    expect(r.skipped).toBe('cardiacErg');
  });

  it('a skipped axis inside a group averages the rest of the group', () => {
    const r = scoreHybrid(base({ muscularEndurance: null, lowerStrength: 148 /* 1.85 */ }));
    expect(r.macros.strength).toBe(80); // (100 + 60) / 2
  });

  it('uses the women’s tables for women', () => {
    const r = scoreHybrid(base({ aerobicRunning: 1500, speedVo2: 275, cardiacErg: 500, lowerStrength: 63, posteriorStrength: 81, muscularEndurance: 22 }, { gender: 'female', bodyweight: 60 }));
    expect(r.overall).toBe(60);
  });
});

describe('archetypes, in the brief’s order', () => {
  it('follows each rule', () => {
    expect(classify(44, { running: 80, erg: 10, strength: 20 })).toBe('Hybrid Builder');
    expect(classify(60, { running: 50, erg: 60, strength: 65 })).toBe('Strength-Dominant');
    expect(classify(60, { running: 70, erg: 60, strength: 55 })).toBe('Endurance Engine');
    expect(classify(60, { running: 55, erg: 70, strength: 58 })).toBe('Erg Specialist');
    expect(classify(55, { running: 55, erg: 50, strength: 62 })).toBe('Balanced Hybrid');
    // Spread within 12 but overall under 55: falls through to the highest macro.
    expect(classify(50, { running: 48, erg: 50, strength: 56 })).toBe('Strength-Leaning Hybrid');
    expect(classify(50, { running: 56, erg: 50, strength: 48 })).toBe('Engine-Leaning Hybrid');
    // Spread over 12, nothing else fits: the erg counts as the engine.
    expect(classify(60, { running: 50, erg: 70, strength: 60 })).toBe('Engine-Leaning Hybrid');
  });

  it('has a focus plan of two or three points for every archetype', () => {
    for (const a of ARCHETYPES) {
      expect(ARCHETYPE_FOCUS[a].bullets.length, a).toBeGreaterThanOrEqual(2);
      expect(ARCHETYPE_FOCUS[a].bullets.length, a).toBeLessThanOrEqual(3);
    }
  });

  it('gives every axis a two-sentence prescription', () => {
    for (const axis of AXES) expect(AXIS_META[axis].fix.split(/(?<=\.)\s+/).length, axis).toBe(2);
  });
});

describe('validation', () => {
  it('allows one benchmark left out, not two', () => {
    expect(invalid(base({ speedVo2: null }))).toBeNull();
    expect(invalid(base({ speedVo2: null, muscularEndurance: null }))).toMatch(/one benchmark/);
  });

  it('rejects numbers that are typos rather than performances', () => {
    expect(invalid(base({ aerobicRunning: 300 }))).toMatch(/5 km/);
    expect(invalid(base({}, { bodyweight: 20 }))).toMatch(/bodyweight/);
    expect(invalid(base({ muscularEndurance: 12.5 }))).toMatch(/whole number/);
    expect(invalid(base({ cardiacErg: 240 }, { erg: 'row' }))).toMatch(/row/);
    expect(invalid(base({ cardiacErg: 240 }, { erg: 'ski' }))).toBeNull();
  });
});

describe('the URL and the form', () => {
  it('round-trips, skipped axis included', () => {
    const fixed: ScoreInput = {
      ...base({ speedVo2: null, aerobicRunning: 1405, cardiacErg: 250, lowerStrength: 240, posteriorStrength: 300 }),
      erg: 'ski',
      unit: 'lbs',
      bodyweight: 176,
    };
    const q = new URLSearchParams(scoreQuery(fixed));
    expect(q.get('k5')).toBe('23:25');
    expect(q.get('skip')).toBe('speedVo2');
    expect(parseScoreInput((k) => q.get(k))).toEqual(fixed);
  });

  it('refuses an incomplete or tampered query', () => {
    const q = new URLSearchParams(scoreQuery(base()));
    q.delete('pu');
    expect(parseScoreInput((k) => q.get(k))).toBeNull();
    q.set('pu', '30');
    q.set('skip', 'notAnAxis');
    expect(parseScoreInput((k) => q.get(k))).toBeNull();
  });
});

describe('the hybrid_score magnet', () => {
  const magnet = requireMagnet('hybrid_score');
  const form = (input: ScoreInput) => {
    const q = new URLSearchParams(scoreQuery(input));
    return { get: (k: string) => q.get(k) };
  };

  it('emails a link that reopens the unlocked report', () => {
    if (magnet.asset.kind !== 'personal') throw new Error('expected a personal asset');
    const input = base();
    expect(magnet.asset.url(form(input))).toBe(`/score?${scoreQuery(input)}&view=report#report`);
    expect(magnet.asset.url({ get: () => null })).toBeNull();
  });

  it('recomputes the brief’s payload on the server, and tags the archetype and limiter', () => {
    const seg = magnet.segment!(form(base({ aerobicRunning: 1530 })))!;
    expect(seg.extra).toMatchObject({
      hybrid_score: 56,
      archetype: 'Balanced Hybrid',
      biggest_limiter: { axis: 'Aerobic Running', score: 40 },
      macro_scores: { running: 50, erg: 60, strength: 60 },
      axis_scores: { aerobicRunning: 40, speedVo2: 60, cardiacErg: 60, lowerStrength: 60, posteriorStrength: 60, muscularEndurance: 60 },
    });
    expect(seg.tags).toEqual(['archetype:balanced-hybrid', 'limiter:aerobic-running']);
  });

  it('only ever makes tags the mailing system keeps', () => {
    // [a-z0-9:-], at most 40 characters (magnets.test.ts).
    const TAG = /^[a-z0-9:-]{1,40}$/;
    for (const a of ARCHETYPES) expect(`archetype:${a.toLowerCase().replace(/[^a-z0-9]+/g, '-')}`).toMatch(TAG);
    for (const axis of AXES) {
      const seg = leadSegment(base({ [axis]: axis === 'muscularEndurance' ? 0 : axis.startsWith('lower') || axis.startsWith('post') ? 10 : 3500 }));
      for (const t of seg.tags) expect(t).toMatch(TAG);
    }
  });
});
