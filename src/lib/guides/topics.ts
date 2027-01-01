// src/lib/guides/topics.ts
//
// The topic map: every page an article may link to, the pillars articles
// cluster under, and the tools an article may embed. docs/content-engine-plan.md,
// section 4.3.
//
// An article never links to a page that is not listed here (src/lib/guides/inline.ts
// enforces it), and src/lib/__tests__/guides.test.ts fails if a page listed
// here is missing from the sitemap. Together those mean a generated link can
// only ever point at a real, indexable page.

export const PILLAR_IDS = ['hyrox', 'running-lifting', 'starting-out', 'athx', 'tools'] as const;
export type PillarId = (typeof PILLAR_IDS)[number];

export interface Pillar {
  id: PillarId;
  name: string;
  /** The page that owns the pillar: articles link up to it. */
  page: string;
  blurb: string;
}

export const PILLARS: readonly Pillar[] = [
  {
    id: 'hyrox',
    name: 'HYROX stations and race',
    page: '/how-to-train-for-hyrox',
    blurb: 'Station technique, pacing and race-day decisions.',
  },
  {
    id: 'running-lifting',
    name: 'Running and lifting together',
    page: '/hybrid-training-program',
    blurb: 'How to build strength and an engine in the same week without one wrecking the other.',
  },
  {
    id: 'starting-out',
    name: 'Starting out',
    page: '/free-hyrox-plan',
    blurb: 'Your first race, your baseline, and choosing a division.',
  },
  {
    id: 'athx',
    name: 'ATHX',
    page: '/athx-2027',
    blurb: 'The three zones, and how to prepare for all of them on one day.',
  },
  {
    id: 'tools',
    name: 'Tools',
    page: '/calculators',
    blurb: 'Free calculators that turn your numbers into paces, loads and zones.',
  },
];

export function pillar(id: PillarId): Pillar {
  return PILLARS.find((p) => p.id === id)!;
}

export interface SitePage {
  route: string;
  title: string;
  pillar?: PillarId;
  /** Shown on the /guides hub under its pillar, with this line. */
  hub?: string;
  /**
   * The searches this page exists to answer (src/lib/guides/owned.ts). A
   * search, topic or article title that asks one of these, give or take words
   * like "free" or "pdf", improves this page instead of becoming a second
   * answer to it. Word order and plurals do not matter. A phrase may belong to
   * one page only (guides-owned.test.ts).
   */
  owns?: readonly string[];
}

/**
 * Every hand-built page an article may link to: the sitemap's main-host pages,
 * minus the legal pages and the shop, which an article has no reason to send
 * anyone to. The pillar pages are listed with their pillar.
 */
export const SITE_PAGES: readonly SitePage[] = [
  { route: '/', title: 'HybridX home' },
  {
    route: '/free-hyrox-plan',
    title: 'Free 12-week HYROX plan',
    pillar: 'starting-out',
    hub: 'A personalised 12-week plan built around your race date, free as a PDF.',
    owns: [
      'hyrox training plan',
      'hyrox plan',
      '12 week hyrox training plan',
      '12 week hyrox plan',
      'hyrox training program',
      'hyrox program',
      'hyrox training schedule',
      'beginner hyrox training plan',
      'hyrox plan for beginners',
      'first hyrox training plan',
      'first hyrox training program',
    ],
  },
  {
    route: '/hyrox-training-plan',
    title: '12-week HYROX plan structure',
    pillar: 'starting-out',
    hub: 'How the 12 weeks are built, phase by phase, for each level.',
    owns: [
      'hyrox training plan structure',
      'hyrox training phases',
      'hyrox training plan phases',
      'hyrox plan phases',
      'hyrox training plan intermediate',
      'hyrox training plan advanced',
      'hyrox training week by week',
    ],
  },
  {
    route: '/how-to-train-for-hyrox',
    title: 'How to train for HYROX',
    pillar: 'hyrox',
    hub: 'The complete guide: format, phases, compromised running and the common mistakes.',
    owns: [
      'how to train for hyrox',
      'hyrox training tips',
      'prepare for hyrox',
      'compromised running',
      'hyrox compromised running',
      'hyrox race format',
      'hyrox format',
      'hyrox stations',
      'hyrox mistakes',
    ],
  },
  {
    route: '/hyrox-rule-changes-2026',
    title: 'HYROX 2026/27 rule changes',
    pillar: 'hyrox',
    hub: 'What changed this season, what it costs, and what to do about it.',
    owns: ['hyrox rule changes', 'hyrox rules', 'hyrox new rules', 'hyrox rulebook', 'hyrox penalties', 'hyrox no rep'],
  },
  {
    route: '/12-week-running-hyrox',
    title: '12-week running plan for HYROX',
    pillar: 'hyrox',
    hub: 'Faster running for HYROX: threshold, intervals and compromised runs, week by week.',
    owns: ['hyrox running plan', 'hyrox running training', 'hyrox running program', '12 week running plan hyrox', 'run faster hyrox'],
  },
  {
    route: '/hybrid-training-program',
    title: 'Hybrid athlete training programme',
    pillar: 'running-lifting',
    hub: 'The science of training strength and endurance together, with a sample week.',
    owns: [
      'hybrid training',
      'hybrid training program',
      'hybrid training plan',
      'hybrid athlete training',
      'hybrid athlete program',
      'hybrid athlete plan',
      'strength and endurance training',
      'concurrent training',
    ],
  },
  {
    route: '/build-a-bigger-engine',
    title: 'Build a bigger engine: free VO2max guide',
    pillar: 'running-lifting',
    hub: 'How to raise your VO2max, with the sessions that do it.',
    owns: ['how to improve vo2max', 'increase vo2max', 'vo2max training', 'vo2max workouts', 'norwegian 4x4', 'build a bigger engine', 'aerobic engine'],
  },
  {
    route: '/athx-2027',
    title: 'ATHX 2027',
    pillar: 'athx',
    hub: 'The three zones, how ATHX is scored, and the endurance pacing calculator.',
    owns: ['what is athx', 'athx scoring', 'athx zones', 'athx format', 'athx events', 'athx dates', 'athx endurance pacing', 'athx strength zone', 'athx metcon'],
  },
  {
    route: '/calculators',
    title: 'Free calculators',
    pillar: 'tools',
    hub: 'Every HybridX calculator in one place.',
    owns: ['fitness calculators', 'training calculators'],
  },
  {
    route: '/vdot',
    title: 'VDOT calculator',
    pillar: 'tools',
    hub: 'Your VDOT from any race, and the five training paces it gives you.',
    owns: ['vdot', 'vdot calculator', 'vdot paces', 'jack daniels calculator', 'jack daniels paces', 'daniels running formula'],
  },
  { route: '/calculators/running', title: 'Running calculators', pillar: 'tools', owns: ['running calculators'] },
  { route: '/calculators/strength', title: 'Strength calculators', pillar: 'tools', owns: ['strength calculators'] },
  { route: '/calculators/general-health', title: 'General health calculators', pillar: 'tools', owns: ['health calculators'] },
  {
    route: '/calculators/pace-calculator',
    title: 'Pace calculator',
    pillar: 'tools',
    owns: ['pace calculator', 'running pace calculator', 'pace per km', 'pace per mile'],
  },
  {
    route: '/calculators/race-time-predictor',
    title: 'Race time predictor',
    pillar: 'tools',
    owns: [
      'race time predictor',
      'race time calculator',
      'race predictor',
      'predict marathon time',
      'half marathon time predictor',
      '10k time predictor',
      '5k time predictor',
    ],
  },
  {
    route: '/calculators/split-time-calculator',
    title: 'Split time calculator',
    pillar: 'tools',
    owns: ['split time calculator', 'race split calculator', 'marathon split calculator', 'negative split calculator', 'gpx split calculator'],
  },
  {
    route: '/calculators/heart-rate-zone-calculator',
    title: 'Heart rate zone calculator',
    pillar: 'tools',
    owns: ['heart rate zones', 'heart rate zone calculator', 'heart rate training zones', 'zone 2 heart rate', 'karvonen formula', 'karvonen calculator'],
  },
  {
    route: '/calculators/one-rep-max-calculator',
    title: 'One rep max calculator',
    pillar: 'tools',
    owns: ['one rep max', 'one rep max calculator', '1rm', '1rm calculator', 'max lift calculator'],
  },
  {
    route: '/calculators/percentage-based-weight-calculator',
    title: 'Percentage-based weight calculator',
    pillar: 'tools',
    owns: ['percentage weight calculator', 'percentage of 1rm', 'percentage based training calculator', '1rm percentage chart'],
  },
  {
    route: '/calculators/powerlifting-score-calculator',
    title: 'Powerlifting score calculator',
    pillar: 'tools',
    owns: ['powerlifting score calculator', 'wilks calculator', 'wilks score', 'dots calculator', 'dots score'],
  },
  {
    route: '/calculators/body-fat-calculator',
    title: 'Body fat calculator',
    pillar: 'tools',
    owns: ['body fat calculator', 'body fat percentage', 'body fat percentage calculator', 'navy body fat calculator'],
  },
  {
    route: '/calculators/calorie-macronutrient-calculator',
    title: 'Calorie and macronutrient calculator',
    pillar: 'tools',
    owns: ['calorie calculator', 'macro calculator', 'macronutrient calculator', 'calorie and macro calculator', 'tdee calculator'],
  },
  {
    route: '/calculators/garmin-tcx-generator',
    title: 'Treadmill FIT/TCX generator',
    pillar: 'tools',
    owns: ['treadmill tcx file', 'treadmill fit file', 'tcx file generator', 'fit file generator', 'garmin treadmill workout'],
  },
  {
    route: '/calculators/week-planner',
    title: 'Week planner',
    pillar: 'tools',
    hub: 'A 3, 4 or 5-day week of running and strength, built on HybridX rules, with a calendar file.',
    owns: ['hybrid week planner', 'hybrid training schedule', 'running and lifting week', 'running and strength schedule'],
  },
  {
    route: '/calculators/hyrox-pacer',
    title: 'HYROX pacer',
    pillar: 'tools',
    hub: 'Every run and station split, the Roxzone and the halfway clock for your target finish.',
    owns: [
      'hyrox calculator',
      'hyrox pace calculator',
      'hyrox pacing',
      'hyrox pacing strategy',
      'hyrox splits',
      'hyrox split calculator',
      'hyrox target time',
      'hyrox run pace',
      'roxzone time',
    ],
  },
  {
    route: '/calculators/strength-engine-test',
    title: 'Strength and engine test',
    pillar: 'tools',
    hub: 'Is strength or your engine holding you back? Three lifts and a 5 km, and the eight weeks that follow.',
    owns: ['hyrox strength test', 'hyrox fitness test', 'hyrox benchmark', 'hyrox benchmark test', 'strength or engine'],
  },
  {
    route: '/score',
    title: 'Hybrid Athlete Score',
    pillar: 'tools',
    hub: 'Six benchmarks, one 0 to 100 score: your athlete archetype and the limiter to train first.',
    owns: ['hybrid athlete score', 'hybrid score', 'hybrid score calculator', 'hybrid athlete test'],
  },
  {
    // Dated, so on no hub: an article outlives January. The title tells the drafting engine the same.
    route: '/january-reset',
    title: 'January Reset (a free 31-day plan for January 2027 only)',
    owns: ['january reset', 'january training plan', 'january workout plan', '31 day training plan', '31 day workout plan'],
  },
  { route: '/app', title: 'The HybridX app', owns: ['hybridx app', 'hyrox app', 'hyrox training app', 'hyrox coaching app'] },
  { route: '/books', title: 'HybridX training books', owns: ['hyrox book', 'hyrox training book', 'athx book', 'hybridx books'] },
  { route: '/una', title: 'The X family for UNA Watch', owns: ['una watch apps', 'una watch hyrox'] },
  { route: '/guides', title: 'HybridX guides' },
  { route: '/guides/how-we-write', title: 'How our guides are written' },
];

const SITE_ROUTES = new Set(SITE_PAGES.map((p) => p.route));

export function isSiteRoute(route: string): boolean {
  return SITE_ROUTES.has(route);
}

/** Routes under /guides that are pages of their own, never article slugs. */
export const RESERVED_GUIDE_SLUGS = ['how-we-write'] as const;

export interface Tool {
  name: string;
  route: string;
  blurb: string;
}

/**
 * The tools an article may point to. An article's calculator block names one
 * of these; until the tools can be embedded (plan step 5), it renders as a card
 * linking to the tool's page.
 */
export const TOOLS = {
  vdot: {
    name: 'VDOT calculator',
    route: '/vdot',
    blurb: 'Enter a recent race and get your five training paces.',
  },
  pace: {
    name: 'Pace calculator',
    route: '/calculators/pace-calculator',
    blurb: 'Pace, time or distance from the other two.',
  },
  'race-time-predictor': {
    name: 'Race time predictor',
    route: '/calculators/race-time-predictor',
    blurb: 'What one race result predicts for the others.',
  },
  'split-time': {
    name: 'Split time calculator',
    route: '/calculators/split-time-calculator',
    blurb: 'The splits that add up to your target time.',
  },
  'heart-rate-zones': {
    name: 'Heart rate zone calculator',
    route: '/calculators/heart-rate-zone-calculator',
    blurb: 'Your five heart rate zones.',
  },
  'one-rep-max': {
    name: 'One rep max calculator',
    route: '/calculators/one-rep-max-calculator',
    blurb: 'Estimate your 1RM from a set you can already do.',
  },
  'percentage-weight': {
    name: 'Percentage-based weight calculator',
    route: '/calculators/percentage-based-weight-calculator',
    blurb: 'The load for any percentage of your max.',
  },
  'week-planner': {
    name: 'Week planner',
    route: '/calculators/week-planner',
    blurb: 'Pick 3, 4 or 5 days, your goal and kit, and get a week of running and strength that never stacks the hard sessions.',
  },
  'hyrox-pacer': {
    name: 'HYROX pacer',
    route: '/calculators/hyrox-pacer',
    blurb: 'Pick your division and target finish, and get every run and station split, the Roxzone budget and the halfway clock.',
  },
  'strength-test': {
    name: 'Strength and engine test',
    route: '/calculators/strength-engine-test',
    blurb: 'Three lifts and a 5 km against your division: whether strength or your engine holds you back, and an eight-week focus.',
  },
  'athx-endurance': {
    name: 'ATHX endurance pacing calculator',
    route: '/athx-2027',
    blurb: 'How your run pace trades against your SkiErg score.',
  },
} as const satisfies Record<string, Tool>;

export type ToolId = keyof typeof TOOLS;
export const TOOL_IDS = Object.keys(TOOLS) as [ToolId, ...ToolId[]];
