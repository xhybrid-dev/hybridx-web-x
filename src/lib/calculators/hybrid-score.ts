// src/lib/calculators/hybrid-score.ts
//
// The HybridX Athlete Score and Weakness Finder (/score): six benchmarks, a
// 0 to 100 score on each, three macro scores, one overall score, an archetype
// and the single biggest limiter. A coach's rule of thumb against HybridX
// benchmarks, not a validated model, and the page says so.
//
// The anchors, weights and archetype rules are Jon's (the Instagram score tool
// brief, 21 December 2026). Each benchmark has five anchors, the values that
// score 20, 40, 60, 80 and 100. Between anchors the score is a straight line;
// better than the 100 anchor is 100; worse than the 20 anchor carries on down
// the first segment's slope, and nothing scores below 5. 60 is "HYROX Open
// ready", the teal reference ring on the chart.
//
// The lifts are true one-rep maxes as multiples of bodyweight (Jon's choice for
// this tool: unlike the strength and engine test, it asks for a known 1RM), so
// kilograms or pounds make no difference to the score.
//
// Pinned by src/lib/__tests__/hybrid-score.test.ts. Change an anchor only with
// Jon, and update the worked examples with it.

/* ── The six axes ───────────────────────────────────────────────────────── */

export const AXES = ['aerobicRunning', 'speedVo2', 'cardiacErg', 'lowerStrength', 'posteriorStrength', 'muscularEndurance'] as const;
export type Axis = (typeof AXES)[number];

export const GENDERS = ['male', 'female'] as const;
export type Gender = (typeof GENDERS)[number];

export const ERGS = ['row', 'ski'] as const;
export type Erg = (typeof ERGS)[number];

export const UNITS = ['kg', 'lbs'] as const;
export type Unit = (typeof UNITS)[number];

export const KG_PER_LB = 0.45359237;

export interface AxisMeta {
  /** On the chart, where space is short. */
  short: string;
  /** The axis's name, as the brief and the lead record give it. */
  name: string;
  /** What the athlete enters. */
  test: string;
  /**
   * The prescription when this is the biggest limiter: two sentences, the
   * first why it matters in a race, the second what to do about it.
   */
  fix: string;
}

export const AXIS_META: Record<Axis, AxisMeta> = {
  aerobicRunning: {
    short: 'Aerobic run',
    name: 'Aerobic Running',
    test: '5 km run',
    fix: 'Eight kilometres of every HYROX race is running, so your aerobic base is where the most time is going. Add two easy runs of 40 to 55 minutes a week and one threshold session, such as 5 × 1 km with a minute’s rest, at a pace you could hold for about an hour.',
  },
  speedVo2: {
    short: 'Speed / VO2',
    name: 'Speed / VO2',
    test: '1 km run',
    fix: 'A higher top speed makes race pace cost less, which is what you feel in the later runs. Once a week, run 8 × 400 m or 5 × 800 m at your 5 km effort with 90 seconds’ rest, on a track or a treadmill.',
  },
  cardiacErg: {
    short: 'Erg',
    name: 'Cardiac / Erg Capacity',
    test: '2,000 m row or 1,000 m SkiErg',
    fix: 'Your sustained output on the rower and SkiErg is behind the rest of your numbers, and both are stations you cannot hide on. Add one or two erg sessions a week, such as 4 × 1,000 m row or 5 × 500 m SkiErg with two minutes’ rest, holding even or slightly faster splits on each rep.',
  },
  lowerStrength: {
    short: 'Squat',
    name: 'Lower-Body Strength',
    test: 'Back squat 1RM',
    fix: 'The sled push, the lunges and the wall balls all cost more heart rate when your legs are working near their limit. Squat twice a week, 4 sets of 5 at a weight you could lift 7 or 8 times, and follow one of those sessions with heavy sled pushes or Bulgarian split squats.',
  },
  posteriorStrength: {
    short: 'Deadlift',
    name: 'Posterior Strength',
    test: 'Deadlift 1RM',
    fix: 'Your hips and back drive the sled pull and the farmers carry, and hold your running posture late in the race. Deadlift twice a week, 4 sets of 4 to 6 with a trap bar or barbell, alongside heavy kettlebell swings and loaded carries.',
  },
  muscularEndurance: {
    short: 'Push-ups',
    name: 'Muscular Endurance',
    test: 'Max unbroken push-ups',
    fix: 'Upper-body stamina is what keeps the burpee broad jumps, SkiErg and wall balls moving in the back half of a race. Three times a week, finish with a 10-minute EMOM of push-ups and burpees at a number you can hold every minute, adding a rep when all ten feel controlled.',
  },
};

/* ── The anchors (Jon's, 21 December 2026) ──────────────────────────────── */

/** The scores the five anchors stand for. */
export const SCORE_ANCHORS = [20, 40, 60, 80, 100] as const;
/** No axis scores below this, however far below the first anchor. */
export const MIN_SCORE = 5;
/** HYROX Open ready: the reference ring. */
export const REFERENCE_SCORE = 60;

type Anchors = readonly [number, number, number, number, number];

export interface BenchmarkTable {
  /** Seconds, lower is better. */
  run5k: Anchors;
  run1k: Anchors;
  row2k: Anchors;
  ski1k: Anchors;
  /** One-rep max ÷ bodyweight, higher is better. */
  squat: Anchors;
  deadlift: Anchors;
  /** Reps, higher is better. */
  pushups: Anchors;
}

export const BENCHMARKS: Record<Gender, BenchmarkTable> = {
  male: {
    run5k: [1800, 1530, 1320, 1170, 1050], // 30:00 to 17:30
    run1k: [330, 285, 245, 215, 190], // 5:30 to 3:10
    row2k: [520, 480, 445, 415, 390], // 8:40 to 6:30
    ski1k: [280, 260, 240, 220, 205], // 4:40 to 3:25
    squat: [0.75, 1.0, 1.35, 1.6, 1.85],
    deadlift: [1.0, 1.35, 1.65, 1.95, 2.25],
    pushups: [10, 20, 35, 50, 65],
  },
  female: {
    run5k: [2040, 1740, 1500, 1320, 1170], // 34:00 to 19:30
    run1k: [375, 320, 275, 240, 210], // 6:15 to 3:30
    row2k: [585, 540, 500, 465, 435], // 9:45 to 7:15
    ski1k: [320, 295, 275, 255, 235], // 5:20 to 3:55
    squat: [0.5, 0.75, 1.05, 1.3, 1.55],
    deadlift: [0.75, 1.05, 1.35, 1.6, 1.85],
    pushups: [5, 12, 22, 32, 45],
  },
};

/**
 * Score one value against its five anchors. Works for either direction: the
 * anchors themselves say whether lower or higher is better.
 */
export function interpolate(value: number, anchors: Anchors): number {
  const lowerIsBetter = anchors[4] < anchors[0];
  // Turn both directions into "higher is better".
  const v = lowerIsBetter ? -value : value;
  const a = anchors.map((x) => (lowerIsBetter ? -x : x));
  const s = SCORE_ANCHORS;
  let score: number;
  if (v >= a[4]) score = 100;
  else if (v < a[0]) score = s[0] + ((s[1] - s[0]) / (a[1] - a[0])) * (v - a[0]);
  else {
    let i = 0;
    while (v > a[i + 1]) i++;
    score = s[i] + ((v - a[i]) / (a[i + 1] - a[i])) * (s[i + 1] - s[i]);
  }
  return Math.max(MIN_SCORE, Math.min(100, Math.round(score)));
}

/* ── Inputs ─────────────────────────────────────────────────────────────── */

export interface ScoreInput {
  gender: Gender;
  unit: Unit;
  /** In `unit`. */
  bodyweight: number;
  erg: Erg;
  /** Null where the athlete chose "Not tested". At most one may be. */
  values: Record<Axis, number | null>;
}

/**
 * The plausible range for each entry, in seconds, `unit` or reps. Outside it
 * the number is a typo rather than a performance (a 5 km in 5:00).
 */
export const RANGES = {
  bodyweightKg: [35, 200],
  aerobicRunning: [12 * 60, 60 * 60],
  speedVo2: [2 * 60, 10 * 60],
  row: [5 * 60, 15 * 60],
  ski: [2 * 60 + 30, 8 * 60],
  liftKg: [1, 500],
  muscularEndurance: [0, 200],
} as const;

const toKg = (n: number, unit: Unit) => (unit === 'kg' ? n : n * KG_PER_LB);

/** The first reason an input cannot be scored, or null. */
export function invalid(input: ScoreInput): string | null {
  const bw = toKg(input.bodyweight, input.unit);
  if (!(bw >= RANGES.bodyweightKg[0] && bw <= RANGES.bodyweightKg[1])) {
    return input.unit === 'kg' ? 'Enter a bodyweight between 35 and 200 kg.' : 'Enter a bodyweight between 77 and 440 lbs.';
  }
  const skipped = AXES.filter((a) => input.values[a] === null);
  if (skipped.length > 1) return 'Leave out one benchmark at most: fill in at least five of the six.';
  const v = input.values;
  const inRange = (n: number | null, [lo, hi]: readonly [number, number]) => n === null || (Number.isFinite(n) && n >= lo && n <= hi);
  if (!inRange(v.aerobicRunning, RANGES.aerobicRunning)) return 'Enter a 5 km time between 12:00 and 60:00.';
  if (!inRange(v.speedVo2, RANGES.speedVo2)) return 'Enter a 1 km time between 2:00 and 10:00.';
  if (input.erg === 'row' && !inRange(v.cardiacErg, RANGES.row)) return 'Enter a 2,000 m row time between 5:00 and 15:00.';
  if (input.erg === 'ski' && !inRange(v.cardiacErg, RANGES.ski)) return 'Enter a 1,000 m SkiErg time between 2:30 and 8:00.';
  for (const [axis, label] of [['lowerStrength', 'back squat'], ['posteriorStrength', 'deadlift']] as const) {
    const n = v[axis];
    if (n !== null && !inRange(toKg(n, input.unit), RANGES.liftKg)) return `Enter your ${label} one-rep max in ${input.unit}.`;
  }
  const pu = v.muscularEndurance;
  if (pu !== null && !(Number.isInteger(pu) && inRange(pu, RANGES.muscularEndurance))) return 'Enter your push-ups as a whole number, 0 to 200.';
  return null;
}

/* ── Scoring ────────────────────────────────────────────────────────────── */

export const ARCHETYPES = [
  'Hybrid Builder',
  'Strength-Dominant',
  'Endurance Engine',
  'Erg Specialist',
  'Balanced Hybrid',
  'Strength-Leaning Hybrid',
  'Engine-Leaning Hybrid',
] as const;
export type Archetype = (typeof ARCHETYPES)[number];

/** The overall weights. With the erg left out, its share goes to the other two in proportion. */
export const WEIGHTS = { running: 0.4, erg: 0.25, strength: 0.35 } as const;

export interface Macros {
  running: number;
  /** Null when the erg was not tested. */
  erg: number | null;
  strength: number;
}

export interface ScoreResult {
  axes: Record<Axis, number | null>;
  macros: Macros;
  overall: number;
  archetype: Archetype;
  /** The lowest-scoring tested axis. */
  limiter: { axis: Axis; score: number };
  /** The highest-scoring tested axis. */
  strongest: { axis: Axis; score: number };
  /** The axis left out, if any. */
  skipped: Axis | null;
}

const mean = (xs: number[]) => xs.reduce((a, b) => a + b, 0) / xs.length;

export function scoreAxes(input: ScoreInput): Record<Axis, number | null> {
  const t = BENCHMARKS[input.gender];
  const v = input.values;
  const bw = input.bodyweight; // the lifts are in the same unit, so the ratio needs no conversion
  const s = (n: number | null, anchors: Anchors) => (n === null ? null : interpolate(n, anchors));
  return {
    aerobicRunning: s(v.aerobicRunning, t.run5k),
    speedVo2: s(v.speedVo2, t.run1k),
    cardiacErg: s(v.cardiacErg, input.erg === 'row' ? t.row2k : t.ski1k),
    lowerStrength: s(v.lowerStrength === null ? null : v.lowerStrength / bw, t.squat),
    posteriorStrength: s(v.posteriorStrength === null ? null : v.posteriorStrength / bw, t.deadlift),
    muscularEndurance: s(v.muscularEndurance, t.pushups),
  };
}

/** The archetype, from the rules in order (the brief's section 3). */
export function classify(overall: number, m: Macros): Archetype {
  if (overall < 45) return 'Hybrid Builder';
  if (m.strength - m.running >= 15) return 'Strength-Dominant';
  if (m.running - m.strength >= 15) return 'Endurance Engine';
  if (m.erg !== null && m.erg - m.running >= 12 && m.erg - m.strength >= 12) return 'Erg Specialist';
  const tested = [m.running, m.strength, ...(m.erg === null ? [] : [m.erg])];
  if (Math.max(...tested) - Math.min(...tested) <= 12 && overall >= 55) return 'Balanced Hybrid';
  // Highest macro decides; running and the erg are both the engine. A tie goes to the engine.
  return m.strength > Math.max(m.running, m.erg ?? -1) ? 'Strength-Leaning Hybrid' : 'Engine-Leaning Hybrid';
}

export function scoreHybrid(input: ScoreInput): ScoreResult {
  const axes = scoreAxes(input);
  const tested = (keys: Axis[]) => keys.map((k) => axes[k]).filter((n): n is number => n !== null);
  const macros: Macros = {
    running: Math.round(mean(tested(['aerobicRunning', 'speedVo2']))),
    erg: axes.cardiacErg,
    strength: Math.round(mean(tested(['lowerStrength', 'posteriorStrength', 'muscularEndurance']))),
  };
  const overall =
    macros.erg === null
      ? Math.round((macros.running * WEIGHTS.running + macros.strength * WEIGHTS.strength) / (WEIGHTS.running + WEIGHTS.strength))
      : Math.round(macros.running * WEIGHTS.running + macros.erg * WEIGHTS.erg + macros.strength * WEIGHTS.strength);
  // Ties go to the axis listed first, so the same numbers always name the same limiter.
  const ranked = AXES.filter((a) => axes[a] !== null).map((axis) => ({ axis, score: axes[axis] as number }));
  const limiter = ranked.reduce((lo, x) => (x.score < lo.score ? x : lo));
  const strongest = ranked.reduce((hi, x) => (x.score > hi.score ? x : hi));
  return {
    axes,
    macros,
    overall,
    archetype: classify(overall, macros),
    limiter,
    strongest,
    skipped: AXES.find((a) => axes[a] === null) ?? null,
  };
}

/** The tier a score falls in, as the chart and the bars describe it. */
export function tierLabel(score: number): string {
  if (score >= 90) return 'Pro level';
  if (score >= 75) return 'Competitive';
  if (score >= 55) return 'HYROX Open ready';
  if (score >= 35) return 'Solid base';
  return 'Building';
}

/* ── What to do about it ────────────────────────────────────────────────── */

export interface FocusPlan {
  title: string;
  /** One line on what the archetype means. */
  summary: string;
  /** Two or three things to do. */
  bullets: string[];
}

export const ARCHETYPE_FOCUS: Record<Archetype, FocusPlan> = {
  'Hybrid Builder': {
    title: 'Build the base, consistently',
    summary: 'You are early in the build, which means everything responds quickly to steady training.',
    bullets: [
      'Train 3 or 4 days a week: alternate a full-body strength session with an easy run or erg.',
      'Keep most running easy enough to talk in full sentences; one session a week can be harder.',
      'Retest in 8 weeks before adding race simulations.',
    ],
  },
  'Strength-Dominant': {
    title: 'Build the aerobic engine',
    summary: 'You have the strength for the heavy stations; your running is what is holding the race time back.',
    bullets: [
      'Hold strength with 2 focused sessions a week, and put the rest of your time into running.',
      'Run 3 or 4 times a week, mostly easy, with one threshold session.',
      'Once a week, run 1 km straight after a station to practise running on heavy legs.',
    ],
  },
  'Endurance Engine': {
    title: 'Build station durability',
    summary: 'Your engine is a weapon, but the heavy stations will empty your legs without more strength.',
    bullets: [
      'Add 2 or 3 heavy lifting sessions a week: squat, hinge and loaded carries.',
      'Keep two of your runs, one easy and one quality, so the engine holds while strength builds.',
      'Finish a run session with sled work or lunges to train strength under fatigue.',
    ],
  },
  'Erg Specialist': {
    title: 'Take the engine onto your feet',
    summary: 'Your output on the machines is ahead of your running and strength; the job is to carry it over.',
    bullets: [
      'Pair a short erg warm-up with a threshold run, so the fitness you have turns into running.',
      'Add 2 lower-body strength sessions a week to handle the eccentric load of running.',
      'Keep one erg session a week; you only need to hold that side.',
    ],
  },
  'Balanced Hybrid': {
    title: 'Race-specific work',
    summary: 'No glaring holes: the next gains come from training the race itself.',
    bullets: [
      'Make one session a week compromised running: 1 km runs straight off a sled or an erg.',
      'Practise pacing: hold even splits across the runs rather than going out fast.',
      'Rehearse station transitions, so no time goes on the floor between them.',
    ],
  },
  'Strength-Leaning Hybrid': {
    title: 'Close the engine gap',
    summary: 'Strength is your best side, with your running and erg close behind.',
    bullets: [
      'Give 2 sessions a week to your biggest limiter below, and hold everything else.',
      'Keep 2 strength sessions; add one more run or erg session than you do now.',
      'Retest in 8 weeks and see which side moved.',
    ],
  },
  'Engine-Leaning Hybrid': {
    title: 'Close the strength gap',
    summary: 'Your engine is your best side, with strength close behind.',
    bullets: [
      'Give 2 sessions a week to your biggest limiter below, and hold everything else.',
      'Keep your quality runs; make one easy run a strength session instead.',
      'Retest in 8 weeks and see which side moved.',
    ],
  },
};

/* ── The URL and the form ───────────────────────────────────────────────── */

/** The query and form field for each axis. */
export const AXIS_FIELD: Record<Axis, string> = {
  aerobicRunning: 'k5',
  speedVo2: 'k1',
  cardiacErg: 'erg_t',
  lowerStrength: 'sq',
  posteriorStrength: 'dl',
  muscularEndurance: 'pu',
};
const TIME_AXES = new Set<Axis>(['aerobicRunning', 'speedVo2', 'cardiacErg']);
export const isTimeAxis = (a: Axis) => TIME_AXES.has(a);

/** "21:30" to seconds. "1:05:00" is not accepted: nothing here takes an hour. */
export function parseTime(text: string): number | null {
  const m = text.trim().match(/^(\d{1,2}):([0-5]\d)$/);
  return m ? Number(m[1]) * 60 + Number(m[2]) : null;
}

export function formatTime(seconds: number): string {
  const s = Math.round(seconds);
  return `${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')}`;
}

/**
 * Reads an input from query parameters or form fields. Null if anything is
 * missing, unparseable or out of range. A skipped axis is named by `skip`.
 */
export function parseScoreInput(get: (key: string) => string | null | undefined): ScoreInput | null {
  const gender = get('g') === 'f' ? 'female' : get('g') === 'm' ? 'male' : null;
  const unit = get('u') === 'lbs' ? 'lbs' : get('u') === 'kg' ? 'kg' : null;
  const erg = get('erg') === 'ski' ? 'ski' : get('erg') === 'row' ? 'row' : null;
  if (!gender || !unit || !erg) return null;
  const skip = get('skip') ?? '';
  if (skip && !(AXES as readonly string[]).includes(skip)) return null;
  const values = {} as Record<Axis, number | null>;
  for (const axis of AXES) {
    if (axis === skip) {
      values[axis] = null;
      continue;
    }
    const raw = (get(AXIS_FIELD[axis]) ?? '').trim();
    const n = isTimeAxis(axis) ? parseTime(raw) : raw === '' ? null : Number(raw);
    if (n === null || !Number.isFinite(n)) return null;
    values[axis] = n;
  }
  const input: ScoreInput = { gender, unit, erg, bodyweight: Number(get('bw') ?? NaN), values };
  return invalid(input) ? null : input;
}

export function scoreQuery(input: ScoreInput): string {
  const q = new URLSearchParams({
    g: input.gender === 'female' ? 'f' : 'm',
    u: input.unit,
    bw: String(input.bodyweight),
    erg: input.erg,
  });
  for (const axis of AXES) {
    const n = input.values[axis];
    if (n === null) q.set('skip', axis);
    else q.set(AXIS_FIELD[axis], isTimeAxis(axis) ? formatTime(n) : String(n));
  }
  return q.toString();
}

/* ── For the mailing system ─────────────────────────────────────────────── */

/** "Strength-Dominant" to "strength-dominant", for a tag. */
export const slugify = (s: string) => s.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '');

/**
 * What a lead carries: the scores as the brief's payload names them, recomputed
 * on the server from the answers rather than trusted from the browser, and two
 * tags the mailing system can segment a journey on.
 */
export function leadSegment(input: ScoreInput): { extra: Record<string, unknown>; tags: string[] } {
  const r = scoreHybrid(input);
  return {
    extra: {
      hybrid_score: r.overall,
      archetype: r.archetype,
      biggest_limiter: { axis: AXIS_META[r.limiter.axis].name, score: r.limiter.score },
      macro_scores: r.macros,
      axis_scores: r.axes,
      gender: input.gender,
      erg: input.erg,
    },
    tags: [`archetype:${slugify(r.archetype)}`, `limiter:${slugify(AXIS_META[r.limiter.axis].name)}`],
  };
}
