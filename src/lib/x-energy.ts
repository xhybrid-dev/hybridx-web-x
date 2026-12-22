/*
 * X Energy for UNA Watch: the facts and the sums behind /una#energy and
 * /una/x-energy. Checked against x-energy/ in xhybrid-dev/una-hyrox: the store
 * listing (docs/store/LISTING.md), Energy.hpp, Morning.cpp, Sleep.hpp, Day.hpp
 * and HeartPlan.hpp. x-energy.test.ts pins the sums to the app's own output.
 *
 * Its listing's rules hold here: a wellness app, no sleep stages, nothing
 * diagnosed, no claim about stress, and no saving claimed for Battery saver.
 *
 * It is not one of the seven session apps in una-family.ts: it records no
 * sessions and writes nothing X Streak counts.
 */

/** Per minute, in points of Energy (EnergyConstants in the watch repo, divided by 1000). */
export const ENERGY_RATES = {
  rest: 0.015,
  awake: 0.045,
  awakeInNight: 0.01,
  perZone: 0.07,
  raisedExtra: 0.03,
  /** Asleep: the share of the gap to 100 regained each minute, and more per bpm below resting (up to 15). */
  sleepShare: 0.004,
  sleepSharePerBpm: 0.0002,
  sleepBpmCap: 15,
  /** Below this, every drain shrinks in proportion to what is left. */
  slowsBelow: 25,
} as const;

/** Points lost in an hour awake at a heart-rate zone (0 = below zone 1), at 25 Energy or more. */
export function drainPerHour(zone: 0 | 1 | 2 | 3 | 4 | 5): number {
  return Math.round((ENERGY_RATES.awake + ENERGY_RATES.perZone * zone) * 600) / 10;
}

/** Energy after `minutes` asleep, from `from`, with sleeping heart rate `bpmBelow` under the daytime resting rate. */
export function energyAfterSleep(from: number, minutes: number, bpmBelow: number): number {
  const bpm = Math.min(Math.max(bpmBelow, 0), ENERGY_RATES.sleepBpmCap);
  const share = ENERGY_RATES.sleepShare + ENERGY_RATES.sleepSharePerBpm * bpm;
  return Math.round(100 - (100 - from) * (1 - share) ** minutes);
}

const pct = (v: number) => Math.min(100, Math.max(0, v));

export interface ReadinessInput {
  asleepMin: number;
  needMin: number;
  /** The lowest 30 minutes of sleeping heart rate, and its normal, in bpm. */
  lowestHr: number;
  normalHr: number;
  debtMin: number;
}

/** Morning.cpp's readiness(): three parts out of 100, weighted 45, 35 and 20. */
export function readiness(i: ReadinessInput) {
  const sleep = pct(Math.floor((i.asleepMin * 100) / i.needMin));
  const heart = pct(100 - Math.round(Math.max(0, i.lowestHr - i.normalHr) * 10));
  const debt = pct(100 - Math.floor(Math.max(0, i.debtMin) / 6));
  return { sleep, heart, debt, score: Math.floor((sleep * 45 + heart * 35 + debt * 20 + 50) / 100) };
}

/** The night on the page's watch screens, so the worked example can be checked against them. */
export const EXAMPLE_NIGHT: ReadinessInput = {
  asleepMin: 4 * 60 + 54,
  needMin: 8 * 60,
  lowestHr: 44.2,
  normalHr: 41.9,
  debtMin: 8 * 60 + 54,
};

/** The watch's own words and panel colours, a fifth of the scale each. */
export const ENERGY_LEVELS = [
  { from: 0, to: 19, word: 'Drained', colour: '#FF5500' },
  { from: 20, to: 39, word: 'Low', colour: '#FFAA00' },
  { from: 40, to: 59, word: 'Balanced', colour: '#AAFFFF' },
  { from: 60, to: 79, word: 'Energised', colour: '#55FFFF' },
  { from: 80, to: 100, word: 'Fully charged', colour: '#AAFF55' },
] as const;

const shot = (name: string) => `/una/screens/energy/${name}.png`;

export interface EnergyScreen {
  id: string;
  file: string;
  title: string;
  text: string;
}

export const ENERGY_SCREENS: EnergyScreen[] = [
  {
    id: 'home',
    file: shot('home'),
    title: 'Energy',
    text: 'Your Energy now, the last 24 hours as a line and, until noon, this morning’s readiness.',
  },
  {
    id: 'last-night',
    file: shot('last-night'),
    title: 'Last night',
    text: 'How long you slept against the sleep you need, when you fell asleep and woke, and your readiness.',
  },
  {
    id: 'today',
    file: shot('today'),
    title: 'Today',
    text: 'Your lowest and highest Energy since waking, resting heart rate, naps and rest.',
  },
  {
    id: 'time-asleep',
    file: shot('time-asleep'),
    title: 'Trends',
    text: 'Time asleep over the last seven nights, with the sleep you need as a dashed line.',
  },
  {
    id: 'night-sleep',
    file: shot('night-sleep'),
    title: 'Night: sleep',
    text: 'Time awake in the night, number of wakings, Energy at bedtime and on waking, and the week’s sleep debt.',
  },
  {
    id: 'night-heart',
    file: shot('night-heart'),
    title: 'Night: heart',
    text: 'Average heart rate asleep, your lowest 30 minutes and what is normal for you, with the watch’s temperature against normal.',
  },
  {
    id: 'on-waking',
    file: shot('on-waking'),
    title: 'Energy on waking',
    text: 'How much Energy you woke with each morning. Gaps are nights with no sleep recorded.',
  },
  {
    id: 'check-in',
    file: shot('check-in'),
    title: 'Check-in',
    text: 'Optional. Record how you feel and add caffeine, alcohol, a late meal or feeling unwell.',
  },
  {
    id: 'settings',
    file: shot('settings'),
    title: 'Settings',
    text: 'Set the sleep you need, from 6 to 10 hours, and turn Battery saver on or off.',
  },
];

/** The four shown on /una. */
export const ENERGY_PICKS = ENERGY_SCREENS.slice(0, 4);

export const ENERGY_CLOCK_SCREEN = shot('clock-morning');
export const ENERGY_ICON = '/una/icons/energy.png';
export const ENERGY_PATH = '/una/x-energy';
export const ENERGY_SUMMARY =
  'X Energy tracks your sleep, naps and heart rate on UNA Watch, and turns them into an Energy score from 0 to 100 and a readiness score each morning.';
export const WELLNESS_NOTICE = 'X Energy is a wellness app, not a medical device.';
