/*
 * The X family: the seven HybridX apps for UNA Watch that work together on the
 * wrist. One source of truth for /una, /una/nerdy-bits, /training, and OG media.
 *
 * Every claim is checked against the watch repository's verified store text
 * and source code (xhybrid-dev/una-hyrox). Nothing listed under "Not claimed"
 * is claimed here: no automatic rep counting, no bike power or cadence sensors,
 * no GPX transfer from the phone, no VO2max lab accuracy claim, and no counting
 * of UNA Watch's built-in apps.
 *
 * All seven app colourways and the inviting light-theme design tokens are
 * mathematically verified for WCAG 2.1 AA (>= 4.5:1) contrast in
 * src/lib/__tests__/una-family.test.ts.
 */

export type AppSlug = 'training' | 'race' | 'run' | 'trail' | 'ride' | 'workout' | 'streak';
export type RecorderSlug = Exclude<AppSlug, 'streak'>;
export type WatchFinish = 'black' | 'white' | 'teal';

export interface WatchScreen {
  /** Canonical path under /una/screens/... (verified on disk by una-family.test.ts). */
  file: string;
  /** Backwards-compatible alias of `file` for legacy callers. */
  src: string;
  label: string;
  caption: string;
}

export interface AppPalette {
  ground: string;
  deep: string;
  lightTint: string;
  inkOnLight: string;
  inkOnDark: string;
  accent: string;
  accentSecondary?: string;
  onAccent: string;
  watch: WatchFinish;
}

export interface AppFeature {
  title: string;
  detail: string;
  /** Backwards-compatible alias of `detail` for legacy callers. */
  body: string;
  isNew?: boolean;
}

export interface AppEcosystemFlow {
  sportTag: string;
  writesFile: string;
  sendsToStreak: string[];
  receivesBack: string[];
  peerLinks?: { target: AppSlug; label: string; detail: string }[];
}

export interface UnaApp {
  slug: AppSlug;
  name: string;
  watchName: string;
  /** Short tab label (backwards-compatible with FamilyExplorer). */
  tab: string;
  role: string;
  isNew?: boolean;
  tagline: string;
  summary: string;
  athleteBenefit: string;
  palette: AppPalette;
  /** Legacy flat colour/watch mirrors for M1->M2 caller compatibility. */
  ground: string;
  ink: string;
  accent: string;
  watch: WatchFinish;
  icon: string;
  features: AppFeature[];
  /** Legacy compact ecosystem tags for M1->M2 caller compatibility. */
  together: string[];
  ecosystem: AppEcosystemFlow;
  screens: WatchScreen[];
  detailHref?: string;
  /** Legacy alias of `detailHref` for M1->M2 caller compatibility. */
  page?: string;
}

export type FamilyApp = UnaApp;

export interface TrainingPlanSpec {
  id: '10k' | 'half' | 'vo2max';
  name: string;
  weeks: string;
  headline: string;
  summary: string;
  longRunRange: string;
  keyWorkouts: string[];
  phases: { name: string; weeks: string; focus: string }[];
  streakAndRunNote: string;
}

export interface AthleteWeekPreset {
  id: string;
  title: string;
  subtitle: string;
  weeklyTarget: number;
  startingFitness: number;
  startingFatigue: number;
  days: {
    day: string;
    app: RecorderSlug | null;
    sessionTitle: string;
    detail: string;
    load: number;
    vo2Contributes?: boolean;
  }[];
}

export interface GlanceSpec {
  slug: string;
  name: string;
  icon: string;
  headline: string;
  detail: string;
  previews: { file: string; label: string }[];
}

export interface StandaloneApp {
  slug: string;
  name: string;
  role: string;
  summary: string;
  highlight: string;
  href: string;
  icon?: string;
}

/**
 * Verified WCAG 2.1 light-theme tokens blending HybridX athletics with UNA Watch
 * precision. Never place `hybridxYellow` (`#FADB5C`) or `unaOrange` (`#ED8835`)
 * directly as text on light surfaces; use `inkPrimary`, `unaTealText`, or
 * `unaOrangeText` instead.
 */
export const UNA_LIGHT_THEME = {
  canvas: '#FFFFFF',
  surface: '#F5F7F8',
  surfaceTealSoft: '#ECF5F6',
  surfaceTealTint: '#E7F4F5',
  inkPrimary: '#0E1316',
  inkSecondary: '#47555D',
  obsidian: '#0B0D0F',
  hybridxYellow: '#FADB5C',
  unaTeal: '#358D98',
  unaTealText: '#1B6B75',
  unaTealDeep: '#174146',
  unaOrange: '#ED8835',
  unaOrangeText: '#A34B08',
} as const;

export const TRAINING_MEDICAL_NOTICE =
  'Training advice is general, not medical: stop if something hurts.';

export const VO2_ESTIMATE_NOTICE =
  'VO2max is an estimate for tracking your own trend, not a lab test.';

/**
 * The apps cost nothing once you own the watch. Say it this way, not "100% free":
 * next to a hardware link, a bare "free" reads as the watch itself being free.
 */
export const FREE_ON_WATCH_LINE = 'Free on UNA Watch';

export const INDEPENDENCE_NOTICE =
  'The X family are independent apps for UNA Watch, made by HybridX. They are not made, endorsed or sponsored by UNA Watch Ltd or by HYROX. UNA and UNA Watch are trademarks of UNA Watch Ltd; HYROX is a trademark of its owner.';

export const icon = (slug: string) => `/una/icons/${slug}.png`;

export const WATCH_RENDER = {
  black: '/weigh-in/una-watch-black.png',
  white: '/trail/una-watch-white.png',
  teal: '/race/una-watch-teal.png',
} as const;

export const WATCH_RENDERS = WATCH_RENDER;

function screen(app: AppSlug, name: string, label: string, caption: string): WatchScreen {
  const file = `/una/screens/${app}/${name}.png`;
  return { file, src: file, label, caption };
}

function feat(title: string, detail: string, isNew?: boolean): AppFeature {
  return isNew ? { title, detail, body: detail, isNew } : { title, detail, body: detail };
}

type UnaAppInput = Omit<UnaApp, 'ground' | 'ink' | 'accent' | 'watch' | 'icon' | 'page'>;

function defineApp(input: UnaAppInput): UnaApp {
  return {
    ...input,
    ground: input.palette.ground,
    ink: input.palette.inkOnDark,
    accent: input.palette.accent,
    watch: input.palette.watch,
    icon: icon(input.slug),
    ...(input.detailHref ? { page: input.detailHref } : {}),
  };
}

export const RECORDERS: UnaApp[] = [
  defineApp({
    slug: 'training',
    name: 'X Training',
    watchName: 'X Training',
    tab: 'Training',
    role: 'Adaptive 10K, Half Marathon & VO2max running coach',
    isNew: true,
    tagline: 'Your plan, coached on your wrist.',
    summary:
      'Structured 10K, Half Marathon and 8-week VO2max plans built from your 5K time, run step by step outdoors or on a treadmill, that adapt when real life gets in the way.',
    athleteBenefit:
      "Open the watch and today's exact session, pace band and purpose are already waiting — no spreadsheet, no phone on the run, and a plan that adjusts sensibly if you miss a day or have a rough week.",
    palette: {
      ground: '#24123F',
      deep: '#150A26',
      lightTint: '#F4F0FB',
      inkOnLight: '#5B34B5',
      inkOnDark: '#F4F0FB',
      accent: '#7C3AED',
      accentSecondary: '#FFB020',
      onAccent: '#FFFFFF',
      watch: 'black',
    },
    features: [
      feat(
        'Three built-in plans',
        '10K (10 weeks), Half Marathon (12 weeks, with 16–20 km long-run distance floors) and an 8-week VO2max block, each at three levels on the 3 to 6 days you run.',
        true,
      ),
      feat(
        'Paces from your 5K',
        "Easy, threshold, interval and repetition bands calculated with Daniels–Gilbert equations and checked against all 66 rows of Daniels' tables — plus an optional half-marathon check that flags an endurance gap.",
      ),
      feat(
        'Guided steps & steadier alerts',
        'Live pace gauge, 5-second debounced zone alerts, easy runs that only warn if you go too fast, short-rep verdicts on the next step card, and a 1-second hold before time trials and races.',
        true,
      ),
      feat(
        'Plan memory & Changes',
        'Missed key sessions shift into a later quality slot, missed long runs are offered back the next day, mostly missed weeks repeat, and Changes lets you swap, skip or pause on your wrist.',
        true,
      ),
      feat(
        'Works outdoors or on a treadmill',
        'Run your planned sessions outside with GPS or switch on Treadmill mode indoors — works smoothly without GPS.',
        true,
      ),
      feat(
        'Session Review, Feel & Form',
        'Scores time in your target pace band, asks how the run felt (Fresh to Spent), charts your last 8 runs on the Form page, and only offers to hold the plan after 3 consecutive off-pace sessions.',
        true,
      ),
    ],
    together: ['Counts in X Streak', 'Feeds & reads VO2max with X Run', 'Pairs with X Training Glance'],
    ecosystem: {
      sportTag: 'Run',
      writesFile: 'act_training.json',
      sendsToStreak: ['Run session count toward weekly target', 'Edwards 5-zone HR training load'],
      receivesBack: [
        'Live week progress & streak on Saved screen',
        'X Run VO2max estimate & block baseline on Plan screen',
      ],
      peerLinks: [
        {
          target: 'streak',
          label: 'Counts in X Streak',
          detail:
            'Every planned or free run counts automatically with heart-rate load so your plan drives your weekly mountain climb and Form.',
        },
        {
          target: 'run',
          label: 'Two-way VO2max link with X Run',
          detail:
            'Outdoor steady minutes feed into X Run for your VO2max estimate, and X Run writes your latest estimate back so X Training tracks change across the block.',
        },
      ],
    },
    screens: [
      screen('training', 'today', 'Today', "Today's planned session with target pace, duration and purpose."),
      screen('training', 'pace-gauge', 'Pace gauge', 'Live pace gauge showing your target band and remaining step time.'),
      screen('training', 'this-week', 'This week', 'Seven-day Mon–Sun plan calendar with done, today and rest marks.'),
      screen('training', 'plan', 'Plan & VO2max', '10-week phase progress bar alongside your live X Run VO2max estimate.'),
      screen('training', 'paces', 'Paces', 'Six training paces calculated from your 5K using Daniels–Gilbert equations.'),
      screen('training', 'treadmill-rep', 'Treadmill', 'Structured rep switched to belt speed with no GPS required.'),
      screen('training', 'feel', 'How it felt', 'Post-run effort check-in rating the session from Fresh to Spent.'),
      screen('training', 'form', 'Plan Form', 'Last 8 runs plotted as on-pace compliance bars paired with feel ratings.'),
    ],
    detailHref: '/training',
  }),

  defineApp({
    slug: 'race',
    name: 'HybridX Race',
    watchName: 'HybridX Race',
    tab: 'Race',
    role: 'Purpose-built HYROX-format race & sim timer',
    tagline: 'Every split. One button.',
    summary:
      'The HYROX-format race and simulation timer. Press once at each transition so every run, station and optional Roxzone is timed and labelled on its own.',
    athleteBenefit:
      'Turn a 90-minute race from one flat blur into 16 or 31 clean Strava splits, pace indoors without GPS against your last race or target finish, and never lose a station to a sweaty double-tap.',
    palette: {
      ground: '#0B0D0F',
      deep: '#1A1A1A',
      lightTint: '#FDF8E1',
      inkOnLight: '#735500',
      inkOnDark: '#FFFFFF',
      accent: '#FADB5C',
      accentSecondary: '#0B0D0F',
      onAccent: '#0B0D0F',
      watch: 'black',
    },
    features: [
      feat(
        'Full race, halves or sims',
        'Run all 8 rounds, Rounds 1–4, Rounds 5–8 with real round numbers, or shorten runs from 100 m to 1 km for gym simulations.',
      ),
      feat(
        'Optional Roxzone splits',
        'Switch Roxzone In and Out on for 31 individual splits (never adding a stray transition after Wall Balls), or keep it to 16 clean run-and-station splits.',
      ),
      feat(
        'Zero-GPS Pace Plan',
        'Compare live against your last saved race (scaling sim run distances proportionally) or a target finish time with ahead/behind delta and projected finish.',
      ),
      feat(
        'Split lock & lossless undo',
        'A 1–10 second split lockout blocks accidental double presses, and Undo merges time and heart-rate samples back cleanly on a wrong split or early finish.',
      ),
      feat(
        'Distinct pitched audio cues',
        'Separate tones and haptics for runs, stations, Roxzone and finish so you know what just logged without staring at your wrist.',
      ),
      feat(
        'Labelled Strava & Garmin splits',
        'Writes named FIT splits for every run and all 8 stations with real distances and heart rate, ready when UNA syncs.',
      ),
    ],
    together: ['Counts in X Streak as Hybrid', 'Scores full race training load'],
    ecosystem: {
      sportTag: 'Hybrid',
      writesFile: 'act_race.json',
      sendsToStreak: ['Hybrid session count toward weekly target', 'Edwards 5-zone HR training load'],
      receivesBack: ['Live week progress, streak & Load on Saved screen'],
      peerLinks: [
        {
          target: 'streak',
          label: 'Counts in X Streak',
          detail:
            'Every full race or sim logs automatically as Hybrid with full Edwards heart-rate load so race week shows honestly in Fitness and Fatigue.',
        },
        {
          target: 'workout',
          label: 'Pair with X Workout circuits',
          detail:
            'Use X Workout for daily gym conditioning and shorter HYROX-style circuits, then step into HybridX Race for full simulations and race day.',
        },
      ],
    },
    screens: [
      screen('race', 'race-run', 'Run split', 'Active run lap with round number, split clock and pace-plan delta.'),
      screen('race', 'race-station', 'Station', 'Dedicated station timer showing exact official distance or reps.'),
      screen('race', 'split', 'Split toast', 'Instant transition confirmation with logged split time.'),
      screen('race', 'summary', 'Summary', 'Totals for runs, stations, Roxzone and heart rate plus split list.'),
      screen('race', 'on-your-marks', 'Start confirm', 'On-your-marks screen holding cleanly until the start gun.'),
      screen('race', 'menu', 'Race setup', 'Choose full race, half, sim distance, Roxzone and pace plan.'),
    ],
    detailHref: '/race',
  }),

  defineApp({
    slug: 'run',
    name: 'X Run',
    watchName: 'X Run',
    tab: 'Run',
    role: 'Everyday running with a VO2max estimate',
    tagline: 'Record your runs and follow your VO2max.',
    summary:
      'X Run records outdoor and treadmill runs, and estimates your VO2max from your steady outdoor running.',
    athleteBenefit:
      'Outdoor runs in X Trail and X Training count towards the same VO2max estimate, so it covers all your steady running.',
    palette: {
      ground: '#5C0F1A',
      deep: '#2C0710',
      lightTint: '#FBF5EF',
      inkOnLight: '#A30E1A',
      inkOnDark: '#FBF5EF',
      accent: '#C1121F',
      accentSecondary: '#E63946',
      onAccent: '#FFFFFF',
      watch: 'black',
    },
    features: [
      feat(
        'VO2max estimate',
        'Worked out on the watch from the pace and heart rate of your steady running over the last 42 days. It is an estimate for following your own trend, not a lab test.',
      ),
      feat(
        'Counts your other runs',
        'Steady outdoor running in X Trail and X Training goes into the same estimate.',
      ),
      feat(
        'Best splits',
        'Finds your fastest 1 km, 1 mile and 5 km in each outdoor run and tells you when you set a personal best.',
      ),
      feat(
        'Run summary',
        'Cadence, step length, time in each heart-rate zone, first and second half pace, and how much your heart rate drifted.',
      ),
      feat(
        'Treadmill mode',
        'Estimates speed and distance from your cadence, with no wait for GPS. Enter the distance from the treadmill afterwards to correct it.',
      ),
      feat(
        'VO2max Glance',
        'Shows your latest estimate and recent runs on the watch’s glances screen. It is a separate download.',
      ),
    ],
    together: ['Counts in X Streak', 'VO2max from X Trail & X Training', 'Feeds VO2max Glance'],
    ecosystem: {
      sportTag: 'Run',
      writesFile: 'act_run.json',
      sendsToStreak: ['Run session count toward weekly target', 'Edwards 5-zone HR training load'],
      receivesBack: [
        'Live week progress & streak on Saved screen',
        'Steady running minutes from X Trail & X Training',
      ],
      peerLinks: [
        {
          target: 'streak',
          label: 'Counts in X Streak',
          detail:
            'Outdoor and treadmill runs both count automatically with Edwards load so every run builds your streak and Fitness curve.',
        },
        {
          target: 'training',
          label: 'Publishes VO2max to X Training',
          detail:
            'Ingests steady outdoor minutes from X Training and writes your updated VO2max estimate back for X Training to show on its Plan screen.',
        },
        {
          target: 'trail',
          label: 'Ingests X Trail runs',
          detail:
            'Reads steady trail minutes so hilly off-road runs contribute to the same VO2max estimate using ACSM gradient cost.',
        },
      ],
    },
    screens: [
      screen('run', 'vo2max', 'VO2max', 'Your current estimate, whether it is rising or falling, and the runs behind it.'),
      screen('run', 'running', 'Running', 'Pace, distance, time and heart rate during the run.'),
      screen('run', 'best-splits', 'Best splits', 'Your fastest 1 km, 1 mile and 5 km, with personal bests marked.'),
      screen('run', 'lap', 'Lap detail', 'Pace, distance and heart rate for the lap.'),
      screen('run', 'recent-runs', 'Contributing runs', 'The runs that went into your estimate, from X Run, X Trail and X Training.'),
      screen('run', 'summary', 'Summary', 'Heart-rate zones, running form and heart-rate drift after the run.'),
    ],
  }),

  defineApp({
    slug: 'trail',
    name: 'X Trail',
    watchName: 'X Trail',
    tab: 'Trail',
    role: 'Wrist GPX breadcrumb navigation & trail running',
    tagline: 'Follow the route, not your phone.',
    summary:
      'Load GPX routes onto the watch and follow a bright breadcrumb line on your wrist with 10 zoom levels, turn cues, climbs left and precision-gated off-course alerts.',
    athleteBenefit:
      'Keep your phone packed away on unfamiliar trails while every steady off-road mile still logs to Strava, counts in X Streak and feeds your VO2max estimate in X Run.',
    palette: {
      ground: '#1F3A2B',
      deep: '#13251B',
      lightTint: '#EFE9DC',
      inkOnLight: '#1F4D34',
      inkOnDark: '#EFE9DC',
      accent: '#E040A0',
      accentSecondary: '#6B8F3A',
      onAccent: '#0B0D0F',
      watch: 'white',
    },
    features: [
      feat(
        '10-level wrist map zoom',
        'See your magenta GPX line heading-up or north-up, stepping cleanly across 9 radii from 60 m to 3.5 km plus a whole-route overview with one button.',
      ),
      feat(
        'GPS + compass heading fusion',
        'Tracks GPS course while moving and blends smoothly with the watch compass when you slow down or pause at trail junctions.',
      ),
      feat(
        'Precision-gated off-course alerts',
        'Shows a directional return arrow from 25 m off line and buzzes after 50 m for 5 seconds — ignoring noisy GPS fixes under tree canopy so you get fewer false alarms.',
      ),
      feat(
        'Flicker-free turn cues',
        'Locks turns to the route geometry, warning visually from 400 m ahead and buzzing at 50 m (one click left, two clicks right) for left, right, sharp turns and U-turns.',
      ),
      feat(
        'Elevation profile & climb left',
        'Draws the remaining elevation profile for GPX files with height data so you always know how much climbing sits ahead.',
      ),
      feat(
        'Full run record & VO2max feed',
        "Records GPS pace, heart rate and laps to Strava, copies GPX routes straight over USB into Routes/, and passes steady minutes into X Run's VO2max estimate.",
      ),
    ],
    together: ['Counts in X Streak', 'Feeds your VO2max in X Run'],
    ecosystem: {
      sportTag: 'Run',
      writesFile: 'act_trail.json',
      sendsToStreak: ['Run session count toward weekly target', 'Edwards 5-zone HR training load'],
      receivesBack: ['Live week progress, streak & Load on Saved screen'],
      peerLinks: [
        {
          target: 'run',
          label: 'Feeds X Run VO2max',
          detail:
            'Writes steady 1-minute outdoor windows for X Run so trail miles keep your VO2max estimate moving.',
        },
        {
          target: 'streak',
          label: 'Counts in X Streak',
          detail:
            'Counts automatically with Edwards load so long hilly weekends show fairly in your streak and Training Load.',
        },
      ],
    },
    screens: [
      screen('trail', 'map', 'Breadcrumb map', 'Live route line with heading arrow, scale bar and one-button zoom.'),
      screen('trail', 'off-course', 'Off course', 'Return arrow and distance back to the route when you stray off line.'),
      screen('trail', 'elevation', 'Climbs', 'Remaining elevation profile showing upcoming climbs on the route.'),
      screen('trail', 'navigation', 'Navigation', 'Distance done, distance to go and upcoming turn cue face.'),
      screen('trail', 'route', 'Route preview', 'Pre-run route shape, total distance and elevation summary.'),
      screen('trail', 'routes', 'Route list', 'Fast cached GPX picker holding up to 16 routes loaded via USB.'),
    ],
    detailHref: '/trail',
  }),

  defineApp({
    slug: 'ride',
    name: 'X Ride',
    watchName: 'X Ride',
    tab: 'Ride',
    role: 'Outdoor rides and indoor trainer sessions',
    tagline: 'Record your rides, outdoors or on the trainer.',
    summary:
      'X Ride records outdoor rides with GPS and indoor trainer sessions with timed intervals.',
    athleteBenefit:
      'Rides count towards the same week and training load as your runs and gym sessions.',
    palette: {
      ground: '#0E1A4F',
      deep: '#08102F',
      lightTint: '#F2F4FB',
      inkOnLight: '#1D3AC7',
      inkOnDark: '#F2F4FB',
      accent: '#2346E8',
      accentSecondary: '#FF6A1A',
      onAccent: '#FFFFFF',
      watch: 'black',
    },
    features: [
      feat(
        'Outdoor rides',
        'Records speed, distance, climbing and heart rate.',
      ),
      feat(
        'Auto-pause',
        'Stops the clock when you stop, and starts it again when you ride off. The watch buzzes once for pause and twice for resume.',
      ),
      feat(
        'Automatic laps',
        'Marks a lap every 1 to 30 minutes, or every 1 to 25 km.',
      ),
      feat(
        'Indoor sessions',
        'Ride freely, set your own work and rest intervals, or do a Tabata: eight rounds of 20 seconds on and 10 seconds off.',
      ),
      feat(
        'Heart rate',
        'Uses the watch’s sensor or a paired chest strap. Bike power and cadence sensors are not supported.',
      ),
      feat(
        'Training load',
        'Worked out from time in each heart-rate zone, as in every X app, so rides and runs can be added together.',
      ),
    ],
    together: ['Counts in X Streak as Ride', 'Shared heart-rate training load'],
    ecosystem: {
      sportTag: 'Ride',
      writesFile: 'act_ride.json',
      sendsToStreak: ['Ride session count toward weekly target', 'Edwards 5-zone HR training load'],
      receivesBack: ['Live week progress, streak & Load on Saved screen'],
      peerLinks: [
        {
          target: 'streak',
          label: 'Counts in X Streak',
          detail:
            'Counts automatically as Ride with Edwards HR load so aerobic cross-training builds Fitness without pounding your legs.',
        },
        {
          target: 'training',
          label: 'Low-impact recovery alongside X Training',
          detail:
            'Slot easy spins or turbo sessions between X Training run days to keep Fitness high while protecting your joints.',
        },
      ],
    },
    screens: [
      screen('ride', 'riding', 'Riding', 'Speed, distance, time and heart rate during an outdoor ride.'),
      screen('ride', 'auto-paused', 'Auto-paused', 'The clock stopped at a junction.'),
      screen('ride', 'intervals', 'Turbo intervals', 'Countdown for work and rest on the trainer.'),
      screen('ride', 'summary', 'Summary', 'Distance, speed, climbing, heart rate and time in each zone.'),
      screen('ride', 'saved', 'Saved', 'The ride saved, with your week so far from X Streak and the training load.'),
      screen('ride', 'menu', 'Ride setup', 'Choose outdoor or indoor, auto-pause, laps and indoor workouts.'),
    ],
  }),

  defineApp({
    slug: 'workout',
    name: 'X Workout',
    watchName: 'X Workout',
    tab: 'Workout',
    role: 'Timers for strength, intervals and circuits',
    tagline: 'Eight timers for the gym.',
    summary:
      'X Workout has eight timers for the gym: Free, Strength, Open sets, EMOM, AMRAP, Tabata, Intervals and HYROX-style Circuits.',
    athleteBenefit:
      'Gym sessions count towards your week in X Streak, marked as Strength, Hybrid or Workout.',
    palette: {
      ground: '#161618',
      deep: '#0C0C0D',
      lightTint: '#FDF1F6',
      inkOnLight: '#A80E56',
      inkOnDark: '#EDEDED',
      accent: '#FF2E88',
      accentSecondary: '#161618',
      onAccent: '#0B0D0F',
      watch: 'black',
    },
    features: [
      feat(
        'Strength sets',
        'Times your sets and your rest, and saves each set with the activity. It does not count reps.',
      ),
      feat(
        'Open sets',
        'Nothing to set up. Press one button to switch between set and rest, for up to 32 sets.',
      ),
      feat(
        'EMOM and AMRAP',
        'Any length from 1 to 60 minutes.',
      ),
      feat(
        'Tabata and intervals',
        'The classic 20 seconds on and 10 off, or your own work and rest times.',
      ),
      feat(
        'Circuits',
        '1 to 8 rounds of a 100 m to 1 km run and a HYROX-style station, each timed as its own lap.',
      ),
      feat(
        'Countdown sounds',
        'Three rising beeps before each change and a longer one at the end, with a buzz for work, rest and finish.',
      ),
    ],
    together: ['Counts in X Streak (Strength / Hybrid / Workout)', 'Writes FIT strength sets'],
    ecosystem: {
      sportTag: 'Strength / Workout / Hybrid',
      writesFile: 'act_workout.json',
      sendsToStreak: ['Auto-tagged Strength, Hybrid or Workout session', 'Edwards 5-zone HR training load'],
      receivesBack: ['Live week progress, streak & Load on Saved screen'],
      peerLinks: [
        {
          target: 'streak',
          label: 'Counts in X Streak by workout kind',
          detail:
            'Tags Strength & Open sets as Strength, Circuits as Hybrid, and HIIT/Free as Workout automatically.',
        },
        {
          target: 'race',
          label: 'Step up to HybridX Race',
          detail:
            'Train stations and short rounds in X Workout circuits, then benchmark full 8-round splits and Roxzone in HybridX Race.',
        },
      ],
    },
    screens: [
      screen('workout', 'open-sets', 'Open sets', 'Switch between set and rest with one button.'),
      screen('workout', 'strength-set', 'Strength sets', 'A set in progress, with the rest timer to follow.'),
      screen('workout', 'rest-countdown', '3-2-1 rest', 'The countdown before the next set.'),
      screen('workout', 'tabata', 'Tabata', 'Eight rounds of 20 seconds work and 10 seconds rest.'),
      screen('workout', 'circuit-station', 'Circuit', 'A station in a HYROX-style circuit.'),
      screen('workout', 'saved', 'Saved', 'The session saved, with your week so far from X Streak and the training load.'),
      screen('workout', 'menu', 'Workout picker', 'Choose one of the eight timers.'),
    ],
  }),
];

export const STREAK: UnaApp = defineApp({
  slug: 'streak',
  name: 'X Streak',
  watchName: 'X Streak',
  tab: 'Streak',
  role: 'The central ecosystem dashboard — weekly habit, summits & Fitness/Fatigue/Form',
  tagline: 'Where every session adds up.',
  summary:
    "Set a weekly target and climb from Arthur's Seat to Everest. Sessions saved in all six X activity apps count automatically into your streak and your Banister Fitness, Fatigue and Form.",
  athleteBenefit:
    'See your entire training life in one honest place on your wrist: consistency that rewards showing up, shields that respect real life, and heart-rate load that tells you when to build and when to ease off.',
  palette: {
    ground: '#0B1F33',
    deep: '#06121F',
    lightTint: '#EEF9F9',
    inkOnLight: '#0C636C',
    inkOnDark: '#F4FAFB',
    accent: '#2EC4C4',
    accentSecondary: '#1B6B75',
    onAccent: '#0B0D0F',
    watch: 'teal',
  },
  features: [
    feat(
      'Counts all six X apps automatically',
      'Save a session in X Training, HybridX Race, X Run, X Trail, X Ride or X Workout and it appears in your week automatically under its watch name — nothing to re-log (plus manual logging for anything else, today or yesterday).',
      true,
    ),
    feat(
      'Five cumulative mountain summits',
      "Every achieved week steps you up Arthur's Seat (4w), Snowdon (12w), Ben Nevis (26w), Mont Blanc (52w) and Everest (104w, plus repeat ascents). Progress is cumulative — a missed week never pushes you back down.",
    ),
    feat(
      'Fitness, Fatigue & Form (Banister)',
      'Folds Edwards heart-rate load from every X app into 42-day Fitness and 7-day Fatigue, naming your Form as Fresh, Steady, Building or Overreaching after an honest 14-day learning baseline.',
    ),
    feat(
      'Compassionate Shields',
      'Earn a shield every 4 achieved weeks (hold up to 2). Miss a busy week and X Streak asks whether to spend one to protect your streak — plus a pressure-free trial first week.',
    ),
    feat(
      'Broadcasts live progress to every app',
      'Shares your live week status straight back to every activity app so each one shows your Streak Line and Load right on its Saved screen.',
    ),
    feat(
      'Live-projecting X Streak Glance',
      'Check your mountain climb, weekly session beads and Form word straight from the glances screen — updated immediately after saving a session, even before opening X Streak.',
    ),
  ],
  together: ['Counts all six X apps automatically', 'Broadcasts Streak Line back to every app', 'Powers X Streak Glance'],
  ecosystem: {
    sportTag: 'Hub (All 6 X Apps)',
    writesFile: 'streak_now.json',
    sendsToStreak: [
      'Collects completed sessions from all six X apps automatically',
      'Deduplicates sessions & folds your rolling Training Load',
    ],
    receivesBack: [
      'Shows live week progress & streak on every app’s Saved screen',
      'Updates X Streak Glance live on your watch face',
    ],
    peerLinks: [
      {
        target: 'training',
        label: 'Counts X Training plans',
        detail:
          'Every completed X Training session counts toward your weekly target and drives your Fitness/Fatigue taper into race week.',
      },
      {
        target: 'race',
        label: 'Counts HybridX Race',
        detail: 'Captures race and sim efforts as Hybrid with full heart-rate load.',
      },
      {
        target: 'run',
        label: 'Counts X Run',
        detail: 'Logs road and treadmill runs seamlessly into your weekly beads.',
      },
      {
        target: 'trail',
        label: 'Counts X Trail',
        detail: 'Long trail adventures add fairly via heart-rate zone minutes.',
      },
      {
        target: 'ride',
        label: 'Counts X Ride',
        detail: 'Road rides and turbo intervals count alongside running and gym days.',
      },
      {
        target: 'workout',
        label: 'Counts X Workout',
        detail: 'Strength, HIIT and circuits appear tagged by session type.',
      },
    ],
  },
  screens: [
    screen('streak', 'home', 'Summit home', 'Weekly streak count, animated mountain climber and coach line.'),
    screen('streak', 'session-found', 'Auto-counted', 'Automatic "+1" pickup when you save in any of the six X apps.'),
    screen('streak', 'training-load', 'Training load', '42-day Fitness, 7-day Fatigue and Form balance in plain words.'),
    screen('streak', 'this-week', 'This week', 'Every counted session listed by watch app name, time and load.'),
    screen('streak', 'shield', 'Shields', 'Optional shield prompt protecting your streak when life intervenes.'),
    screen('streak', 'menu', 'Menu', 'Jump to This Week, Training Load, Trophies, Manual Log and Settings.'),
  ],
  detailHref: '/streak',
});

export const APPS: UnaApp[] = [...RECORDERS, STREAK];
export const FAMILY: UnaApp[] = APPS;

export const APP_BY_SLUG: Readonly<Record<AppSlug, UnaApp>> = {
  training: APPS[0],
  race: APPS[1],
  run: APPS[2],
  trail: APPS[3],
  ride: APPS[4],
  workout: APPS[5],
  streak: APPS[6],
};

export const TRAINING_PLANS: TrainingPlanSpec[] = [
  {
    id: '10k',
    name: '10K Plan',
    weeks: '10 weeks (min 6w)',
    headline: 'Build speed and threshold endurance for a faster 10K.',
    summary:
      'Time-dosed across Beginner, Intermediate and Experienced volumes on 3 to 6 running days, progressing from aerobic base and cruise intervals through 10K race-pace work and two 5K time trials into a crisp race-week taper.',
    longRunRange: 'Beginner 45–70 min · Intermediate 60–85 min · Experienced 70–100 min',
    keyWorkouts: [
      'Cruise intervals (3×6 to 3×10 min @ T)',
      'Intervals (5×3 min & 4×4 min @ I)',
      '10K race pace (4×5 min & 3×9 min)',
      '5K time trials (wks 4 & 8) for auto pace recalibration',
    ],
    phases: [
      {
        name: 'Base',
        weeks: 'Wks 1–3',
        focus: 'Easy aerobic volume, hill reps, 400 m reps & first cruise intervals',
      },
      {
        name: 'Cut-back & Test',
        weeks: 'Wk 4',
        focus: 'Reduced volume and a 5K time trial to recalibrate your paces',
      },
      {
        name: 'Build',
        weeks: 'Wks 5–7',
        focus: 'Threshold cruise intervals, VO2 intervals and 10K race-pace reps',
      },
      {
        name: 'Cut-back & Peak',
        weeks: 'Wks 8–9',
        focus: '5K tune-up test followed by peak 3×9 min at 10K pace',
      },
      {
        name: 'Race Week',
        weeks: 'Wk 10',
        focus: '~60% volume, sharp race-pace opener, shake-out strides and 10K Race',
      },
    ],
    streakAndRunNote:
      "Every outdoor run feeds X Run's VO2max estimate and counts with Edwards heart-rate load in X Streak.",
  },
  {
    id: 'half',
    name: 'Half Marathon Plan',
    weeks: '12 weeks (min 8w)',
    headline: 'Go the distance with long-run floors and race-pace finishes.',
    summary:
      'Scales long runs automatically (capped at 150 min) so you hit at least 16, 18 or 20 km across Beginner, Intermediate and Experienced volumes — plus optional half-marathon time input that flags if endurance trails your 5K speed.',
    longRunRange: 'Beginner 60–105 min (≥16 km) · Intermediate 70–115 min (≥18 km) · Experienced 80–130 min (≥20 km)',
    keyWorkouts: [
      'Long runs with 20–30 min Half Marathon fast finishes',
      'Half race pace blocks (3×10 min & 2×20 min)',
      'Cruise intervals (2×15 min & 3×10 min)',
      '5K test (wk 4) & 10K tune-up (wk 8) recalibration',
    ],
    phases: [
      {
        name: 'Base',
        weeks: 'Wks 1–4',
        focus: 'Progressive long runs, hills, cruise work and a Week 4 5K time trial',
      },
      {
        name: 'Build',
        weeks: 'Wks 5–8',
        focus: 'Long run fast finishes, half-pace blocks and a Week 8 10K tune-up',
      },
      {
        name: 'Race-Specific',
        weeks: 'Wks 9–10',
        focus: 'Peak long run (≥16/18/20 km), 2×20 min @ HM pace & 30 min fast finish',
      },
      {
        name: 'Taper & Race',
        weeks: 'Wks 11–12',
        focus: '75% then 50% volume taper so X Streak Form turns Fresh for 21.1 km',
      },
    ],
    streakAndRunNote:
      'Watch your 42-day Fitness rise through Weeks 5–10 and your Form swing Fresh in X Streak during the two-week taper.',
  },
  {
    id: 'vo2max',
    name: '8-Week VO2max Block',
    weeks: '8 weeks (fixed)',
    headline: 'Focused aerobic-ceiling block with before-and-after 5K tests.',
    summary:
      'No race date required: pairs classic 4×4 min intervals, Billat 30-30s and hill reps with an opening and closing 5K time trial — and displays your X Run VO2max estimate baseline and change on the Plan screen.',
    longRunRange: 'Beginner 45–65 min · Intermediate 60–80 min · Experienced 70–95 min',
    keyWorkouts: [
      '4×4 min & 5×3 min high-aerobic intervals',
      'Billat 30-30s (2×8 & 2×10 reps)',
      'Hill reps (6×45 s up to 10×60 s)',
      'Opening & Week 8 5K time trial comparison',
    ],
    phases: [
      {
        name: 'Baseline',
        weeks: 'Wk 1',
        focus: '5K time trial baseline (or immediate intervals + hills if your 5K is recent)',
      },
      {
        name: 'Build 1 & Cut-back',
        weeks: 'Wks 2–4',
        focus: 'Intervals, 30-30s and hills progressing into a Week 4 recovery week',
      },
      {
        name: 'Build 2 & Peak',
        weeks: 'Wks 5–7',
        focus: 'Higher density with shorter recovery jogs and 10×60 s hill reps',
      },
      {
        name: 'Retest',
        weeks: 'Wk 8',
        focus: 'Freshen up and retest 5K time trial alongside your X Run VO2max estimate trend',
      },
    ],
    streakAndRunNote:
      'X Training records your starting X Run VO2max estimate when the block begins so you can compare your 5K and VO2max trend side by side.',
  },
];

export const ATHLETE_WEEKS: AthleteWeekPreset[] = [
  {
    id: 'hyrox-prep',
    title: 'HYROX-Format Prep Week',
    subtitle: 'All six activity apps feeding one X Streak dashboard across a peak hybrid week.',
    weeklyTarget: 5,
    startingFitness: 52,
    startingFatigue: 54,
    days: [
      {
        day: 'Mon',
        app: 'workout',
        sessionTitle: 'Open Sets Strength',
        detail: '40 min compound lifts flipping Set and Rest on R2 · tagged Strength.',
        load: 48,
      },
      {
        day: 'Tue',
        app: 'training',
        sessionTitle: 'Cruise 3×8 min',
        detail: 'Structured threshold intervals on live pace gauge · counts as Run & feeds VO2max.',
        load: 84,
        vo2Contributes: true,
      },
      {
        day: 'Wed',
        app: null,
        sessionTitle: 'Rest & mobility',
        detail: 'Recovery day lets short-term Fatigue drop quickly while 42-day Fitness holds.',
        load: 0,
      },
      {
        day: 'Thu',
        app: 'ride',
        sessionTitle: 'Turbo Intervals',
        detail: '40 min indoor trainer block building aerobic load with low leg impact · Ride.',
        load: 76,
      },
      {
        day: 'Fri',
        app: 'run',
        sessionTitle: 'Easy 40 min + strides',
        detail: 'Steady aerobic road run logging cadence, splits & VO2max windows · Run.',
        load: 58,
        vo2Contributes: true,
      },
      {
        day: 'Sat',
        app: 'race',
        sessionTitle: 'Half A Sim (500 m runs)',
        detail: 'Rounds 1–4 with Roxzone splits & zero-GPS Pace Plan · tagged Hybrid.',
        load: 118,
      },
      {
        day: 'Sun',
        app: 'trail',
        sessionTitle: 'Ridge 14 km GPX loop',
        detail: 'Breadcrumb route with turn cues, climbs left & gradient VO2max windows · Run.',
        load: 112,
        vo2Contributes: true,
      },
    ],
  },
  {
    id: 'half-marathon',
    title: 'Half Marathon Block',
    subtitle: 'Peak X Training Half Marathon week paired with runner strength and honest recovery.',
    weeklyTarget: 4,
    startingFitness: 48,
    startingFatigue: 46,
    days: [
      {
        day: 'Mon',
        app: null,
        sessionTitle: 'Rest day',
        detail: 'Start the build week with rested legs before Tuesday quality work.',
        load: 0,
      },
      {
        day: 'Tue',
        app: 'training',
        sessionTitle: 'Intervals 5×3 min',
        detail: 'High-aerobic intervals with 5 s debounced zone alerts · Run & VO2max.',
        load: 88,
        vo2Contributes: true,
      },
      {
        day: 'Wed',
        app: 'workout',
        sessionTitle: 'Runner Strength & Core',
        detail: '35 min Strength sets with rising 3-2-1 rest countdowns · Strength.',
        load: 44,
      },
      {
        day: 'Thu',
        app: 'training',
        sessionTitle: 'Easy 45 min + strides',
        detail: 'Easy aerobic run with "too fast only" guardrail · Run & VO2max.',
        load: 62,
        vo2Contributes: true,
      },
      {
        day: 'Fri',
        app: null,
        sessionTitle: 'Rest day',
        detail: 'Planned recovery ahead of the back-to-back weekend sessions.',
        load: 0,
      },
      {
        day: 'Sat',
        app: 'training',
        sessionTitle: 'Cruise 3×10 min',
        detail: 'Threshold cruise intervals followed by post-run Feel & Form review · Run & VO2max.',
        load: 96,
        vo2Contributes: true,
      },
      {
        day: 'Sun',
        app: 'training',
        sessionTitle: 'Long 100 min (20 min HM)',
        detail: 'Long run hitting distance floor and closing at Half Marathon pace · Run & VO2max.',
        load: 148,
        vo2Contributes: true,
      },
    ],
  },
  {
    id: '10k-engine',
    title: '10K & Engine Build',
    subtitle: 'Speed, VO2max work and low-impact cycling building Fitness without hammering joints.',
    weeklyTarget: 4,
    startingFitness: 50,
    startingFatigue: 50,
    days: [
      {
        day: 'Mon',
        app: 'training',
        sessionTitle: '4×4 min VO2 Intervals',
        detail: 'Targeted aerobic-ceiling intervals paced on the watch gauge · Run & VO2max.',
        load: 90,
        vo2Contributes: true,
      },
      {
        day: 'Tue',
        app: 'workout',
        sessionTitle: 'Strength & Mobility Sets',
        detail: '35 min Open sets gym work keeping legs durable for fast running · Strength.',
        load: 46,
      },
      {
        day: 'Wed',
        app: null,
        sessionTitle: 'Rest day',
        detail: 'Mid-week absorption day before Thursday race-pace repetitions.',
        load: 0,
      },
      {
        day: 'Thu',
        app: 'training',
        sessionTitle: '10K Pace 4×5 min',
        detail: 'Goal 10K rhythm repeats with short-rep verdicts on the step card · Run & VO2max.',
        load: 92,
        vo2Contributes: true,
      },
      {
        day: 'Fri',
        app: 'ride',
        sessionTitle: 'Zone 2 Spin 45 min',
        detail: 'Easy outdoor spin with auto-pause adding aerobic volume without impact · Ride.',
        load: 48,
      },
      {
        day: 'Sat',
        app: 'run',
        sessionTitle: 'Easy 35 min + best-split check',
        detail: 'Relaxed road run feeding steady minutes into X Run VO2max · Run & VO2max.',
        load: 52,
        vo2Contributes: true,
      },
      {
        day: 'Sun',
        app: 'trail',
        sessionTitle: 'Rolling 12 km Trail Loop',
        detail: 'Off-road endurance run on GPX breadcrumb line with hill VO2max credit · Run & VO2max.',
        load: 98,
        vo2Contributes: true,
      },
    ],
  },
];

export const GLANCES: GlanceSpec[] = [
  {
    slug: 'streak-glance',
    name: 'X Streak Glance',
    icon: icon('streak-glance'),
    headline: 'Your week and your form.',
    detail:
      'Shows your streak, the sessions you have done this week and your form. It updates when you save a session in any X training app.',
    previews: [
      { file: '/una/screens/streak/glance-climbing.png', label: 'Climbing' },
      { file: '/una/screens/streak/glance-week-banked.png', label: 'Week banked' },
      { file: '/una/screens/streak/glance-at-risk.png', label: 'At risk' },
    ],
  },
  {
    slug: 'run-glance',
    name: 'VO2max Glance',
    icon: icon('run-glance'),
    headline: 'Your VO2max estimate and recent trend.',
    detail:
      "Shows X Run’s latest estimate, the change since your last run and a chart of recent runs.",
    previews: [
      { file: '/una/screens/run/glance-getting-fitter.png', label: 'Trending up' },
      { file: '/una/screens/run/glance-steady.png', label: 'Steady' },
      { file: '/una/screens/run/glance-first-runs.png', label: 'First runs' },
    ],
  },
  {
    slug: 'training-glance',
    name: 'X Training Glance',
    icon: icon('training-glance'),
    headline: "Today’s session and target pace.",
    detail:
      'Shows today’s session from X Training and a strip of the week: done, still to come, rest and missed.',
    previews: [
      { file: '/una/screens/training/glance-today.png', label: 'Today' },
      { file: '/una/screens/training/glance-long-run.png', label: 'Long run' },
      { file: '/una/screens/training/glance-done.png', label: 'Done' },
    ],
  },
  {
    slug: 'energy-glance',
    name: 'X Energy Glance',
    icon: icon('energy-glance'),
    headline: 'Your Energy now, and the Energy you woke with.',
    detail:
      'Shows Energy from 0 to 100 with a bar. Until noon it also shows how long you slept and this morning’s readiness. Needs X Energy.',
    previews: [
      { file: '/una/screens/energy/glance-morning.png', label: 'Morning' },
      { file: '/una/screens/energy/glance-afternoon.png', label: 'Afternoon' },
      { file: '/una/screens/energy/glance-learning.png', label: 'First nights' },
    ],
  },
];

export const STANDALONE_APPS: StandaloneApp[] = [
  {
    slug: 'weigh-in',
    name: 'X Weigh-in',
    role: 'Private weight trend & resting kcal',
    summary:
      'Fast on-watch weigh-ins with a 20% daily smoothed trend, 30-day graph, BMI, resting kcal and a companion Glance — stored privately on the watch with zero cloud sync.',
    highlight: 'Supports kg, stones & pounds, and pounds with lossless switching.',
    href: '/weigh-in',
    icon: '/weigh-in/screens/home.png',
  },
  {
    slug: 'trail-quest',
    name: 'Trail Quest',
    role: 'Retro pocket trail-running RPG',
    summary:
      'A Game Boy-inspired turn-based adventure up five stages of The Ridge with recruitable Trail Spirits, timing-needle duels and pitched watch jingles.',
    highlight: 'Built just for fun between hard training blocks.',
    href: '/trail-quest',
    icon: '/trail-quest/icon.png',
  },
];

/*
 * Hybrid Clock: the watch face (x-clock/ in the watch repo). Not one of the
 * seven apps: a face has no buttons and records nothing. It reads what the X
 * apps leave on the watch, so it sits beside X Streak as the place the family
 * is read at a glance. Copy checked against x-clock/docs/store/LISTING.md and
 * DESIGN.md, including that listing's "Not to claim": no battery figure, no
 * UNA built-in apps, no Strava, no phone settings, nothing medical, and no
 * more than a clean clock without the X apps.
 */

/** Who feeds a part of the face. `recorders` is the six activity apps together. */
export type FaceSource = 'streak' | 'training' | 'run' | 'recorders';

export interface FaceMoment {
  id: string;
  /** The headline as the face shows it (Anton, upper case); empty when silent. */
  word: string;
  /** The small line under it, as on the face. */
  line: string;
  /** The panel colour the face draws the word in (on black). */
  colour: string;
  file: string;
  /** Short label for the picker and the image's alt text. */
  label: string;
  sources: FaceSource[];
  why: string;
}

export interface FacePart {
  id: 'rim' | 'x' | 'word' | 'form' | 'vo2';
  title: string;
  detail: string;
  sources: FaceSource[];
}

export interface WatchFaceSpec {
  slug: 'hybrid-clock';
  name: string;
  kind: string;
  tagline: string;
  summary: string;
  icon: string;
  moments: FaceMoment[];
  parts: FacePart[];
  facts: { title: string; detail: string }[];
  howToChoose: string;
}

/** The face's own colours, as the panel shows them (x-clock/docs/DESIGN.md). */
export const FACE_PANEL = {
  black: '#000000',
  white: '#FFFFFF',
  silver: '#AAAAAA',
  yellow: '#FFFF55',
  red: '#FF5555',
  orange: '#FF5500',
  teal: '#00AAAA',
} as const;

function faceShot(name: string) {
  return `/una/screens/clock/${name}.png`;
}

export const HYBRID_CLOCK: WatchFaceSpec = {
  slug: 'hybrid-clock',
  name: 'Hybrid Clock',
  kind: 'Watch face',
  tagline: 'A watch face that shows your training.',
  summary:
    'Hybrid Clock shows your training week around the edge of the watch, with today’s session from X Training, your form from X Streak and your VO2max estimate from X Run.',
  icon: icon('clock'),
  moments: [
    {
      id: 'plan',
      word: 'TEMPO',
      line: '20 min 4:16/km',
      colour: FACE_PANEL.white,
      file: faceShot('plan'),
      label: 'A plan session due',
      sources: ['training'],
      why: 'X Training has a session due today, so the face names it and its pace. From 19:00 it says STILL ON. On a rest day: REST UP.',
    },
    {
      id: 'done',
      word: 'DONE',
      line: '3 of 4 this week',
      colour: FACE_PANEL.yellow,
      file: faceShot('done'),
      label: 'A session counted',
      sources: ['recorders', 'streak'],
      why: 'You saved a session in an X app and it counted, as X Streak counts one. The blade X takes the colon’s place for the rest of the day.',
    },
    {
      id: 'week',
      word: 'WEEK COMPLETE',
      line: '5-week streak',
      colour: FACE_PANEL.yellow,
      file: faceShot('week-complete'),
      label: 'Weekly target met',
      sources: ['streak'],
      why: 'Your X Streak target for the week is met. The line under it is your streak.',
    },
    {
      id: 'engine',
      word: 'ENGINE +1.0',
      line: 'VO2max, from X Run',
      colour: FACE_PANEL.red,
      file: faceShot('engine'),
      label: 'VO2max estimate rose',
      sources: ['run'],
      why: 'X Run’s VO2max estimate rose in the last 24 hours, from steady running in X Run, X Trail or X Training.',
    },
    {
      id: 'recovery',
      word: 'WORK IS DONE',
      line: 'Focus on recovery',
      colour: FACE_PANEL.orange,
      file: faceShot('recovery'),
      label: 'Form well below fitness',
      sources: ['streak'],
      why: 'Your form from X Streak’s training load is well below your fitness and no plan session is due. It is time to recover.',
    },
    {
      id: 'status',
      word: '2 OF 4',
      line: 'Form +4 steady',
      colour: FACE_PANEL.white,
      file: faceShot('status'),
      label: 'Nothing due',
      sources: ['streak'],
      why: 'With nothing else to say, the face gives the week’s count from X Streak and where your form stands.',
    },
    {
      id: 'night',
      word: '',
      line: '',
      colour: FACE_PANEL.silver,
      file: faceShot('night'),
      label: 'Night',
      sources: [],
      why: 'From 22:00 to 06:00 the colours are dimmer and there is no message. The time and your week still show.',
    },
  ],
  parts: [
    {
      id: 'rim',
      title: 'Your week, around the edge',
      detail:
        'Seven segments, one for each day, starting with Monday at twelve o’clock. Each is empty, thin or thick depending on that day’s training load. How much counts as a hard day depends on your fitness in X Streak. Today has a white mark, and the teal line inside shows the movement the watch recorded.',
      sources: ['recorders', 'streak'],
    },
    {
      id: 'x',
      title: 'The X in the time',
      detail: 'Once a session has counted today, as X Streak counts one, the HybridX blade X replaces the colon.',
      sources: ['streak'],
    },
    {
      id: 'word',
      title: 'The message',
      detail:
        'The face shows one message at a time. Today’s planned session comes first, then recovery, then progress. It never comments on a missed day.',
      sources: ['training', 'streak', 'run'],
    },
    {
      id: 'form',
      title: 'The form band',
      detail: 'Four zones from X Streak’s fitness and fatigue, with a marker where your form stands today.',
      sources: ['streak'],
    },
    {
      id: 'vo2',
      title: 'VO2max estimate',
      detail: 'X Run’s VO2max estimate and the bars of its recent trend.',
      sources: ['run'],
    },
  ],
  facts: [
    {
      title: 'Lift to light',
      detail: 'Raise your wrist and the screen lights for three seconds as the week draws itself in. Not from 22:00 to 06:00, nor on the charger.',
    },
    {
      title: 'Quiet at night',
      detail: 'From 22:00 to 06:00 the colours are dimmer and there is no message.',
    },
    {
      title: 'Follows your watch',
      detail: '12 or 24 hour time and the date order from your settings, and a word when it is charging or the battery is low.',
    },
    {
      title: 'Nothing leaves your watch',
      detail:
        'It reads what the X apps saved on the watch, not UNA’s built-in apps. On its own it is a clean clock with the date and the battery.',
    },
  ],
  howToChoose: 'Choose it in Settings, Watch Face.',
};

/** The eight numbers of one line in the shared folder, in order (nerdy page). */
export const LINE_FIELDS = [
  { key: 'start', label: 'When it started', note: 'seconds, UTC' },
  { key: 'zone', label: 'Your time zone', note: 'minutes, plus 1440' },
  { key: 'time', label: 'How long', note: 'seconds on the timer' },
  { key: 'metres', label: 'How far', note: 'metres, 0 if none' },
  { key: 'avg', label: 'Average heart rate', note: 'bpm' },
  { key: 'max', label: 'Maximum heart rate', note: 'bpm' },
  { key: 'kind', label: 'What it was', note: '1 run · 2 ride · 4 strength · 5 workout · 6 hybrid' },
  { key: 'load', label: 'Training load', note: 'zone minutes, weighted 1 to 5' },
] as const;
