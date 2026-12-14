/*
 * X Training's three built-in plans, week by week, for the /una page.
 *
 * The weeks below are the watch's own plan files, copied code for code from
 * xhybrid-dev/una-hyrox `hybridx-training/Tools/Plans/{10k,half,vo2max}.plan`
 * (commit 05561d6, 13 December 2026). Each file is written for level 2 (about
 * 20 to 40 km a week) on four runs a week; the watch makes levels 1 and 3 from
 * it and places the four slots on the runner's own days.
 *
 * expandSession() restates the watch's builder (`PlanBuilder.cpp`): 15 min
 * warm-up, 10 min cool-down, default jogs, 6 x 20 s strides, hill jog-downs at
 * 1.5 times the climb, open warm-ups estimated at 15 min. Paces are left out on
 * purpose: the watch works them out from each runner's 5K. The only paces used
 * here are the reference runner's (5K 25:00, the level-2 gate runner of the
 * golden files), to time the few steps set by distance: repetitions, time
 * trials and the race. una-training-plans.test.ts pins every week to the
 * golden file `Tests/Host/golden/<plan>-5k-25min-level2-4days.md`.
 *
 * If a plan file changes on the watch, change its line here and let the test
 * say what moved.
 */

import { edwardsLoad, type ZoneMinutes } from '@/lib/una-maths';

export type PlanId = '10k' | 'half' | 'vo2max';

export type Phase =
  | 'base'
  | 'build'
  | 'cutback'
  | 'peak'
  | 'specific'
  | 'taper'
  | 'race'
  | 'baseline'
  | 'retest';

export const PHASE_LABEL: Record<Phase, string> = {
  base: 'Base',
  build: 'Build',
  cutback: 'Cut-back',
  peak: 'Peak',
  specific: 'Race-specific',
  taper: 'Taper',
  race: 'Race week',
  baseline: 'Baseline',
  retest: 'Retest',
};

/** The four slots of a plan-file week, on the watch's default days. */
export const SLOT_DAYS = ['Tue', 'Wed', 'Fri', 'Sun'] as const;

type WeekLine = readonly [Phase, string, string, string, string];

interface PlanFile {
  raceM: number;
  weeks: readonly WeekLine[];
  /** Week 1 in another situation, as the file's `trialweek` / `recentweek` line. */
  altFirst: { when: string; week: WeekLine };
}

/* ── The plan files (key session marked *, as in the files) ─────────────── */

const PLAN_FILES: Record<PlanId, PlanFile> = {
  '10k': {
    raceM: 10000,
    weeks: [
      ['base', 'E+S 40', 'E 35', '*CRUISE 3x6', 'L 60'],
      ['base', 'HILLS 8x45s', 'E+S 40', '*CRUISE 4x6', 'L 65'],
      ['base', 'REPS 5x400m', 'E+S 40', '*TEMPO 20', 'L 70'],
      ['cutback', 'E+S 35', 'E 35', 'E 30', '*TT5'],
      ['build', '*INT 5x3', 'E+S 40', 'CRUISE 3x8', 'L 75'],
      ['build', '*INT 4x4', 'E+S 45', 'CRUISE 3x10', 'L 80'],
      ['build', 'INT 5x3', 'E+S 45', '*RP10 4x5 jog 90s', 'L 85'],
      ['cutback', 'E+S 35', 'E 35', 'E 30', '*TT5'],
      ['peak', 'INT 4x4', 'E+S 40', '*RP10 3x9 jog 2:00', 'L 70'],
      ['race', '*RP10 4x4 jog 2:00', 'E+S 30', 'SHAKE', 'RACE'],
    ],
    altFirst: {
      when: 'If your 5K is not from the last six weeks',
      week: ['cutback', 'E+S 35', 'E 35', 'E 30', '*TT5'],
    },
  },
  half: {
    raceM: 21097.5,
    weeks: [
      ['base', 'E+S 40', 'E 35', '*CRUISE 3x6', 'L 70'],
      ['base', 'HILLS 8x45s', 'E+S 40', '*CRUISE 4x6', 'L 75'],
      ['base', 'INT 5x3', 'E+S 40', '*TEMPO 20', 'L 85'],
      ['cutback', 'E+S 35', 'E 35', 'E 30', '*TT5'],
      ['build', 'INT 4x4', 'E+S 45', '*CRUISE 3x10', 'L 95'],
      ['build', '*CRUISE 2x15', 'E 45', 'E+S 40', 'L 100 HM 20'],
      ['build', 'INT 5x3', 'E+S 45', '*RPHM 3x10 jog 2:00', 'L 105'],
      ['cutback', 'E+S 35', 'E 40', 'E 30', '*TT10'],
      ['specific', 'CRUISE 3x10', 'E+S 45', '*RPHM 2x20 jog 3:00', 'L 115'],
      ['specific', '*TEMPO 20', 'E 45', 'E+S 40', 'L 100 HM 30'],
      ['taper', '*CRUISE 3x8', 'E+S 40', 'RPHM 2x10 jog 2:00', 'L 75'],
      ['race', '*RPHM 3x8 jog 2:00', 'E+S 30', 'SHAKE', 'RACE'],
    ],
    altFirst: {
      when: 'If your 5K is not from the last six weeks',
      week: ['cutback', 'E+S 35', 'E 35', 'E 30', '*TT5'],
    },
  },
  vo2max: {
    raceM: 0,
    weeks: [
      ['baseline', 'E+S 40', 'E 35', 'E+S 35', '*TT5'],
      ['build', '*INT 5x3', 'E+S 40', '30/30 2x8', 'L 65'],
      ['build', '*INT 4x4', 'E+S 40', 'HILLS 8x60s', 'L 70'],
      ['cutback', '*INT 4x3', 'E 35', 'E+S 35', 'L 55'],
      ['build', '*INT 5x3', 'E+S 45', '30/30 2x10', 'L 75'],
      ['build', '*INT 4x4 jog 2:00', 'E+S 45', 'HILLS 10x60s', 'L 75'],
      ['peak', '*INT 5x3 jog 90s', 'E+S 45', '30/30 2x8', 'L 80'],
      ['retest', 'INT 3x3', 'E 30', 'E 30', '*TT5'],
    ],
    altFirst: {
      when: 'If you ran a 5K in the last six weeks',
      week: ['baseline', '*INT 5x2', 'E+S 40', 'HILLS 6x45s', 'L 60'],
    },
  },
};

/* ── The reference runner: only for steps set by distance ───────────────── */

/** Seconds per km for a 25:00 5K runner (PLANS.md 2.3 / the golden files). */
const REF = {
  fiveK: 300,
  tenK: 311,
  half: 327,
  repetition: 271,
  /** Recovery jogs set by distance: the slow end of easy plus 45 s/km (kJogSlowerSPerKm). */
  jog: 412 + 45,
} as const;

const WARM_UP_S = 15 * 60;
const COOL_DOWN_S = 10 * 60;
const OPEN_WARM_UP_S = 15 * 60;
const STRIDE_S = 20;
const STRIDE_EASY_S = 60;
const STRIDES = 6;
const SHAKE_STRIDES = 4;
const BETWEEN_SETS_S = 180;

/* ── Expanding a session ────────────────────────────────────────────────── */

/**
 * Where a step sits for load. Easy, warm-up, cool-down, jogs and strides are
 * zone 2; threshold, half-marathon pace and hills zone 4; 10K pace and faster
 * zone 5. An assumption about a typical runner's heart rate, made so a plan's
 * weeks can be compared with the same 1-to-5 weights X Streak gives zones.
 */
type Zone = 2 | 4 | 5;

interface Step {
  sec: number;
  zone: Zone;
  /** Counts as quality: on a step faster than easy (the watch's qualitySec). */
  quality: boolean;
}

export type SessionKind = 'easy' | 'long' | 'quality' | 'test' | 'race';

export interface PlanSession {
  code: string;
  key: boolean;
  kind: SessionKind;
  title: string;
  /** The main set, in words, with no paces. */
  detail: string;
  /** "15 min warm-up, 10 min cool-down" and the like; empty for a plain run. */
  wrap: string;
  /** Total time, rounded to the minute. */
  minutes: number;
  /** True when part of the time depends on the runner (distance steps, hill jogs). */
  approx: boolean;
  steps: Step[];
}

const easy = (sec: number): Step => ({ sec, zone: 2, quality: false });
const hard = (sec: number, zone: 4 | 5): Step => ({ sec, zone, quality: true });

/** "3x6" → [3, 360]; "8x45s" → [8, 45]; "5x400m" → [5, 400] (metres); "4:30" → 270 s. */
function parseReps(s: string): [number, number, 's' | 'm'] {
  const m = /^(\d+)x(\d+(?::\d\d)?)(s|m)?$/.exec(s);
  if (!m) throw new Error(`Bad reps "${s}"`);
  const n = Number(m[1]);
  if (m[3] === 'm') return [n, Number(m[2]), 'm'];
  if (m[3] === 's') return [n, Number(m[2]), 's'];
  return [n, parseDuration(m[2]), 's'];
}

/** "90s" → 90; "2:00" → 120; "6" (minutes) → 360. */
function parseDuration(s: string): number {
  if (s.endsWith('s')) return Number(s.slice(0, -1));
  if (s.includes(':')) {
    const [m, sec] = s.split(':').map(Number);
    return m * 60 + sec;
  }
  return Number(s) * 60;
}

const roundTo = (v: number, step: number) => Math.round(v / step) * step;

/** The jog after a rep when the file gives none (`defaultJogSec`). */
function defaultJog(kind: 'CRUISE' | 'INT' | 'RP10' | 'RPHM', repSec: number): number {
  if (kind === 'CRUISE') return Math.max(60, roundTo(repSec / 5, 30));
  if (kind === 'INT') return Math.max(60, roundTo((repSec * 3) / 4, 15));
  return 120;
}

/** 2:15, 90 s, 2 min, 1:30 — as people say them. */
export function formatRest(sec: number): string {
  if (sec < 60 || (sec < 120 && sec % 60 !== 0)) return `${sec} s`;
  if (sec % 60 === 0) return `${sec / 60} min`;
  return `${Math.floor(sec / 60)}:${String(sec % 60).padStart(2, '0')}`;
}

function formatRep(sec: number): string {
  return sec < 60 || sec % 60 !== 0 ? `${sec} s` : `${sec / 60} min`;
}

function formatKm(m: number): string {
  return m % 1000 === 0 ? `${m / 1000} km` : `${(m / 1000).toFixed(1)} km`;
}

const WRAP = '15 min warm-up · 10 min cool-down';

export function expandSession(raw: string, raceM: number): PlanSession {
  const key = raw.startsWith('*');
  const code = key ? raw.slice(1) : raw;
  const parts = code.split(/\s+/);
  const head = parts[0];
  const jogIdx = parts.indexOf('jog');
  const jogSec = jogIdx > 0 ? parseDuration(parts[jogIdx + 1]) : undefined;

  const make = (
    kind: SessionKind,
    title: string,
    detail: string,
    wrap: string,
    steps: Step[],
    approx = false,
  ): PlanSession => ({
    code: raw,
    key,
    kind,
    title,
    detail,
    wrap,
    steps,
    approx,
    minutes: Math.round(steps.reduce((a, s) => a + s.sec, 0) / 60),
  });

  const withWrap = (main: Step[]): Step[] => [easy(WARM_UP_S), ...main, easy(COOL_DOWN_S)];

  switch (head) {
    case 'E':
      return make('easy', 'Easy run', `${parts[1]} min easy`, '', [easy(Number(parts[1]) * 60)]);
    case 'E+S': {
      const steps = [easy(Number(parts[1]) * 60), easy(STRIDES * (STRIDE_S + STRIDE_EASY_S))];
      return make('easy', 'Easy run + strides', `${parts[1]} min easy, then ${STRIDES} × 20 s strides`, '', steps);
    }
    case 'L': {
      const total = Number(parts[1]);
      if (parts[2] === 'HM') {
        const fast = Number(parts[3]);
        return make(
          'long',
          'Long run, fast finish',
          `${total - fast} min easy, last ${fast} min at half-marathon pace`,
          '',
          [easy((total - fast) * 60), hard(fast * 60, 4)],
        );
      }
      return make('long', 'Long run', `${total} min easy`, '', [easy(total * 60)]);
    }
    case 'TEMPO': {
      const min = Number(parts[1]);
      return make('quality', 'Tempo run', `${min} min at threshold`, WRAP, withWrap([hard(min * 60, 4)]));
    }
    case 'CRUISE':
    case 'INT':
    case 'RP10':
    case 'RPHM': {
      const [n, rep] = parseReps(parts[1]);
      const jog = jogSec ?? defaultJog(head, rep);
      const what = {
        CRUISE: { title: 'Cruise intervals', at: 'threshold', zone: 4 as const },
        INT: { title: 'Intervals', at: 'interval pace', zone: 5 as const },
        RP10: { title: '10K pace', at: '10K pace', zone: 5 as const },
        RPHM: { title: 'Half-marathon pace', at: 'half-marathon pace', zone: 4 as const },
      }[head];
      const main: Step[] = [];
      for (let i = 0; i < n; i++) main.push(hard(rep, what.zone), easy(jog));
      return make(
        'quality',
        what.title,
        `${n} × ${formatRep(rep)} at ${what.at}, ${formatRest(jog)} jogs`,
        WRAP,
        withWrap(main),
      );
    }
    case '30/30': {
      const [sets, pairs] = parts[1].split('x').map(Number);
      const main: Step[] = [];
      for (let s = 0; s < sets; s++) {
        for (let p = 0; p < pairs; p++) main.push(hard(30, 5), easy(30));
        main.push(easy(BETWEEN_SETS_S));
      }
      return make(
        'quality',
        '30-30s',
        `${sets} sets of ${pairs} × (30 s fast, 30 s easy), 3 min easy between sets`,
        WRAP,
        withWrap(main),
      );
    }
    case 'HILLS': {
      const [n, up] = parseReps(parts[1]);
      const main: Step[] = [];
      for (let i = 0; i < n; i++) main.push(hard(up, 4), easy((up * 3) / 2));
      return make(
        'quality',
        'Hill reps',
        `${n} × ${formatRep(up)} uphill, strong; jog back down`,
        WRAP,
        withWrap(main),
        true,
      );
    }
    case 'REPS': {
      const [n, metres] = parseReps(parts[1]);
      const main: Step[] = [];
      for (let i = 0; i < n; i++) {
        main.push(hard((metres / 1000) * REF.repetition, 5), easy((metres / 1000) * REF.jog));
      }
      return make('quality', 'Repetitions', `${n} × ${metres} m fast, ${metres} m jogs`, WRAP, withWrap(main), true);
    }
    case 'TT5':
    case 'TT10': {
      const km = head === 'TT5' ? 5 : 10;
      const pace = head === 'TT5' ? REF.fiveK : REF.tenK;
      return make(
        'test',
        `${km}K time trial`,
        `${km} km flat out, to reset your paces`,
        'Warm up until you press lap · 10 min cool-down',
        [easy(OPEN_WARM_UP_S), hard(km * pace, 5), easy(COOL_DOWN_S)],
        true,
      );
    }
    case 'SHAKE':
      return make('easy', 'Shake-out', '20 min easy, 4 strides', '', [
        easy(20 * 60),
        easy(SHAKE_STRIDES * (STRIDE_S + STRIDE_EASY_S)),
      ]);
    case 'RACE': {
      const half = raceM > 15000;
      const pace = half ? REF.half : REF.tenK;
      return make(
        'race',
        'Race day',
        `${formatKm(raceM)}${half ? ', the half marathon' : ''}`,
        'Warm up until you press lap',
        [easy(OPEN_WARM_UP_S), hard((raceM / 1000) * pace, half ? 4 : 5)],
        true,
      );
    }
    default:
      throw new Error(`Unknown session "${raw}"`);
  }
}

/* ── Weeks ──────────────────────────────────────────────────────────────── */

export interface PlanWeek {
  week: number;
  phase: Phase;
  sessions: PlanSession[];
  /** Whole week, race included: seconds running and seconds of quality. */
  totalSec: number;
  qualitySec: number;
  /**
   * For the chart: the training in the week, the race itself left out so race
   * week shows the taper. Edwards load (minutes × zone) and quality share.
   */
  load: number;
  intensity: number;
  hasRace: boolean;
}

function zoneMinutes(steps: Step[]): ZoneMinutes {
  const z = [0, 0, 0, 0, 0];
  for (const s of steps) z[s.zone - 1] += s.sec / 60;
  return z as unknown as ZoneMinutes;
}

function buildWeek(line: WeekLine, week: number, raceM: number): PlanWeek {
  const [phase, ...codes] = line;
  const sessions = codes.map((c) => expandSession(c, raceM));
  const steps = sessions.flatMap((s) => s.steps);
  const training = sessions.filter((s) => s.kind !== 'race').flatMap((s) => s.steps);
  const trainingSec = training.reduce((a, s) => a + s.sec, 0);
  const trainingQ = training.filter((s) => s.quality).reduce((a, s) => a + s.sec, 0);
  return {
    week,
    phase,
    sessions,
    totalSec: steps.reduce((a, s) => a + s.sec, 0),
    qualitySec: steps.filter((s) => s.quality).reduce((a, s) => a + s.sec, 0),
    load: edwardsLoad(zoneMinutes(training)),
    intensity: trainingSec ? trainingQ / trainingSec : 0,
    hasRace: sessions.some((s) => s.kind === 'race'),
  };
}

export interface PlanSchedule {
  id: PlanId;
  weeks: PlanWeek[];
  altFirst: { when: string; week: PlanWeek };
  peakLoad: number;
  peakIntensity: number;
}

function buildPlan(id: PlanId): PlanSchedule {
  const file = PLAN_FILES[id];
  const weeks = file.weeks.map((line, i) => buildWeek(line, i + 1, file.raceM));
  return {
    id,
    weeks,
    altFirst: { when: file.altFirst.when, week: buildWeek(file.altFirst.week, 1, file.raceM) },
    peakLoad: Math.max(...weeks.map((w) => w.load)),
    peakIntensity: Math.max(...weeks.map((w) => w.intensity)),
  };
}

export const PLAN_SCHEDULES: Record<PlanId, PlanSchedule> = {
  '10k': buildPlan('10k'),
  half: buildPlan('half'),
  vo2max: buildPlan('vo2max'),
};

/** "3 h 19 min", "48 min". */
export function formatDuration(sec: number): string {
  const min = Math.round(sec / 60);
  if (min < 60) return `${min} min`;
  const h = Math.floor(min / 60);
  const m = min % 60;
  return m === 0 ? `${h} h` : `${h} h ${String(m).padStart(2, '0')}`;
}
