import { describe, expect, it } from 'vitest';
import {
  PLAN_SCHEDULES,
  expandSession,
  formatDuration,
  formatRest,
  type PlanWeek,
} from '@/lib/una-training-plans';
import { TRAINING_PLANS } from '@/lib/una-family';

/*
 * The weekly totals the watch itself prints for the level-2 gate runner (5K
 * 25:00, four runs: Tue, Wed, Fri, Sun), from xhybrid-dev/una-hyrox
 * hybridx-training/Tests/Host/golden/<plan>-5k-25min-level2-4days.md at commit
 * 05561d6: "Week: 4 runs, 3:19, about 31.3 km; 18 min of quality."
 *
 * The golden files are built with a recent 5K, so the VO2max block's week 1 is
 * its `recentweek` (our altFirst); the 10K and half use their normal week 1.
 */
const GOLDEN: Record<string, { time: string[]; quality: number[] }> = {
  '10k': {
    time: ['3:09', '3:26', '3:32', '2:38', '3:48', '4:07', '4:00', '2:38', '3:49', '2:59'],
    quality: [18, 30, 29, 25, 39, 46, 35, 25, 43, 68],
  },
  half: {
    time: ['3:19', '3:36', '3:49', '2:38', '4:22', '4:14', '4:30', '3:10', '5:00', '3:58', '3:46', '4:08'],
    quality: [18, 30, 35, 25, 46, 50, 45, 52, 70, 50, 44, 139],
  },
  vo2max: {
    time: ['3:07', '3:31', '3:36', '2:59', '3:50', '3:47', '3:48', '2:31'],
    quality: [15, 23, 24, 12, 25, 26, 23, 34],
  },
};

const hmm = (sec: number) => {
  const min = Math.round(sec / 60);
  return `${Math.floor(min / 60)}:${String(min % 60).padStart(2, '0')}`;
};

describe('X Training plans match the watch', () => {
  for (const [id, golden] of Object.entries(GOLDEN)) {
    const plan = PLAN_SCHEDULES[id as keyof typeof PLAN_SCHEDULES];
    const weeks: PlanWeek[] = id === 'vo2max' ? [plan.altFirst.week, ...plan.weeks.slice(1)] : plan.weeks;

    it(`${id}: ${golden.time.length} weeks`, () => {
      expect(plan.weeks).toHaveLength(golden.time.length);
    });

    it(`${id}: every week's running time and quality, as the watch prints them`, () => {
      expect(weeks.map((w) => hmm(w.totalSec))).toEqual(golden.time);
      expect(weeks.map((w) => Math.round(w.qualitySec / 60))).toEqual(golden.quality);
    });

    it(`${id}: exactly one key session a week`, () => {
      for (const w of plan.weeks) expect(w.sessions.filter((s) => s.key)).toHaveLength(1);
    });
  }

  it('the 10K and half end with the race; the VO2max block opens and closes with a 5K time trial', () => {
    expect(PLAN_SCHEDULES['10k'].weeks.at(-1)?.sessions[3].title).toBe('Race day');
    expect(PLAN_SCHEDULES.half.weeks.at(-1)?.sessions[3].detail).toBe('21.1 km, the half marathon');
    const vo2 = PLAN_SCHEDULES.vo2max.weeks;
    expect(vo2[0].sessions[3].title).toBe('5K time trial');
    expect(vo2.at(-1)?.sessions[3].title).toBe('5K time trial');
  });

  it('race week on the chart leaves the race out, so the taper shows', () => {
    for (const id of ['10k', 'half'] as const) {
      const weeks = PLAN_SCHEDULES[id].weeks;
      const race = weeks.at(-1)!;
      expect(race.hasRace).toBe(true);
      expect(race.load).toBeLessThan(Math.max(...weeks.map((w) => w.load)));
    }
  });

  it('the same ids as the plan summaries', () => {
    expect(Object.keys(PLAN_SCHEDULES)).toEqual(TRAINING_PLANS.map((p) => p.id));
  });
});

describe('Sessions in words, with no paces', () => {
  it('reads the plan-file codes', () => {
    expect(expandSession('E+S 40', 0)).toMatchObject({ title: 'Easy run + strides', minutes: 48 });
    expect(expandSession('*CRUISE 3x6', 0)).toMatchObject({
      key: true,
      detail: '3 × 6 min at threshold, 1 min jogs',
      minutes: 46,
    });
    expect(expandSession('INT 5x3', 0).detail).toBe('5 × 3 min at interval pace, 2:15 jogs');
    expect(expandSession('INT 4x4', 0).detail).toBe('4 × 4 min at interval pace, 3 min jogs');
    expect(expandSession('RP10 4x5 jog 90s', 0).detail).toBe('4 × 5 min at 10K pace, 90 s jogs');
    expect(expandSession('L 100 HM 20', 0).detail).toBe('80 min easy, last 20 min at half-marathon pace');
    expect(expandSession('HILLS 8x45s', 0)).toMatchObject({ detail: '8 × 45 s uphill, strong; jog back down', minutes: 40 });
    expect(expandSession('30/30 2x8', 0).minutes).toBe(47);
    expect(expandSession('SHAKE', 0).minutes).toBe(25);
  });

  it('never prints a pace', () => {
    for (const plan of Object.values(PLAN_SCHEDULES)) {
      for (const w of [...plan.weeks, plan.altFirst.week]) {
        for (const s of w.sessions) {
          expect(`${s.title} ${s.detail} ${s.wrap}`).not.toMatch(/\/km|\d:\d\d\s*\/|@/);
        }
      }
    }
  });

  it('formats rests and durations as people say them', () => {
    expect(formatRest(60)).toBe('1 min');
    expect(formatRest(90)).toBe('90 s');
    expect(formatRest(135)).toBe('2:15');
    expect(formatRest(180)).toBe('3 min');
    expect(formatDuration(48 * 60)).toBe('48 min');
    expect(formatDuration(199 * 60)).toBe('3 h 19');
    expect(formatDuration(300 * 60)).toBe('5 h');
  });
});
