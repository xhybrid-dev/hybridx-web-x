import { APP_BY_SLUG, HYBRID_CLOCK, type AppSlug } from '@/lib/una-family';
import { ENERGY_ICON, ENERGY_PATH } from '@/lib/x-energy';

/*
 * How the X apps fit together, for the map on /una: the groups, one line on
 * each app, and every link between them. Each link is written once, in LINKS,
 * and shows on both apps, so the two ends can never disagree.
 *
 * Checked against xhybrid-dev/una-hyrox: hybridx-link's activity link,
 * streak_now.json and energy_now.json, X Streak's Your numbers, and Hybrid
 * Clock's store listing. Detail about one app belongs on its own page.
 */

export type NodeId = AppSlug | 'energy' | 'clock';

export interface EcosystemNode {
  id: NodeId;
  name: string;
  icon: string;
  href: string;
  /** What it is, in a few words, under the name. */
  short: string;
  /** What it does, in one or two sentences. */
  what: string;
}

const HREFS: Record<AppSlug, string> = {
  training: '/training',
  race: '/race',
  run: '/una/x-run',
  trail: '/trail',
  ride: '/una/x-ride',
  workout: '/una/x-workout',
  streak: '/streak',
};

const app = (id: AppSlug, short: string, what: string): EcosystemNode => ({
  id,
  name: APP_BY_SLUG[id].name,
  icon: APP_BY_SLUG[id].icon,
  href: HREFS[id],
  short,
  what,
});

export const NODES: Readonly<Record<NodeId, EcosystemNode>> = {
  training: app('training', 'Running plans', '10K, half marathon and VO2max plans, with each session guided on your wrist.'),
  run: app('run', 'Everyday runs', 'Records outdoor and treadmill runs, and estimates your VO2max.'),
  trail: app('trail', 'Routes', 'Follow a route on your wrist, with turn alerts and the climbing left to do.'),
  race: app('race', 'HYROX-format races', 'Times every run and station in a HYROX-format race or simulation.'),
  ride: app('ride', 'Cycling', 'Records outdoor rides and indoor trainer sessions.'),
  workout: app('workout', 'Gym and circuits', 'Timers for strength, EMOM, AMRAP, Tabata, intervals and circuits.'),
  energy: {
    id: 'energy',
    name: 'X Energy',
    icon: ENERGY_ICON,
    href: ENERGY_PATH,
    short: 'Sleep and readiness',
    what: 'Tracks your sleep and heart rate, and scores your Energy through the day and your readiness each morning.',
  },
  streak: app('streak', 'Your training so far', 'Adds up your sessions into a weekly target, a streak, and your fitness, fatigue and form.'),
  clock: {
    id: 'clock',
    name: HYBRID_CLOCK.name,
    icon: HYBRID_CLOCK.icon,
    href: '/una/hybrid-clock',
    short: 'Watch face',
    what: 'A watch face that shows your training week, today’s session and your form around the time.',
  },
};

export const SESSION_APPS: NodeId[] = ['training', 'run', 'trail', 'race', 'ride', 'workout'];

export const GROUPS: { id: string; title: string; nodes: NodeId[] }[] = [
  { id: 'train', title: 'Record your training', nodes: SESSION_APPS },
  { id: 'recover', title: 'Track your recovery', nodes: ['energy'] },
  { id: 'progress', title: 'See your progress', nodes: ['streak'] },
  { id: 'glance', title: 'Check the time', nodes: ['clock'] },
];

export const ALL_NODES: NodeId[] = GROUPS.flatMap((g) => g.nodes);

export interface EcosystemLink {
  from: NodeId[];
  to: NodeId[];
  what: string;
}

export const LINKS: EcosystemLink[] = [
  { from: SESSION_APPS, to: ['streak'], what: 'Every session you save, with its training load' },
  { from: SESSION_APPS, to: ['clock'], what: 'Each day’s training, shown around the edge' },
  { from: ['training', 'trail'], to: ['run'], what: 'Steady outdoor running, for the VO2max estimate' },
  { from: ['run'], to: ['training', 'streak', 'clock'], what: 'Your VO2max estimate' },
  { from: ['training'], to: ['streak', 'clock'], what: 'Today’s planned session' },
  { from: ['streak'], to: SESSION_APPS, what: 'Your week so far, shown when you save a session' },
  { from: ['streak'], to: ['clock'], what: 'Your weekly count, streak and form' },
  { from: ['energy'], to: SESSION_APPS, what: 'Energy and readiness, saved with each session' },
  { from: ['energy'], to: ['streak'], what: 'Your Energy and readiness' },
  { from: ['energy'], to: ['clock'], what: 'Your Energy, and last night’s sleep each morning' },
];

export interface Connection {
  apps: NodeId[];
  what: string;
}

/** What an app sends to others, and what it gets from them. */
export function connections(id: NodeId): { sends: Connection[]; gets: Connection[] } {
  return {
    sends: LINKS.filter((l) => l.from.includes(id)).map((l) => ({ apps: l.to, what: l.what })),
    gets: LINKS.filter((l) => l.to.includes(id)).map((l) => ({ apps: l.from, what: l.what })),
  };
}

export function connectedTo(id: NodeId): Set<NodeId> {
  const { sends, gets } = connections(id);
  return new Set([...sends, ...gets].flatMap((c) => c.apps));
}

/** A day on the watch, to show the links at work. */
export const DAY: { title: string; text: string; screen: string; alt: string; from: NodeId[] }[] = [
  {
    title: 'When you wake up',
    text: 'Hybrid Clock shows your readiness and how long you slept, from X Energy, and today’s session, from X Training.',
    screen: '/una/screens/energy/clock-morning.png',
    alt: 'Hybrid Clock at 07:40 with a tempo session due, readiness 74 and 6h32 asleep',
    from: ['clock', 'energy', 'training'],
  },
  {
    title: 'When you train',
    text: 'X Training guides you through the session. Your Energy at the start and end is saved with it.',
    screen: '/una/screens/training/pace-gauge.png',
    alt: 'X Training showing the target pace during a run',
    from: ['training', 'energy'],
  },
  {
    title: 'When you save',
    text: 'X Streak counts the session towards your week and updates your fitness, fatigue and form.',
    screen: '/una/screens/streak/session-found.png',
    alt: 'X Streak counting a session saved in another X app',
    from: ['streak', 'training'],
  },
  {
    title: 'Over the weeks',
    text: 'X Run updates your VO2max estimate from your outdoor runs in X Run, X Trail and X Training.',
    screen: '/una/screens/run/vo2max.png',
    alt: 'X Run showing a VO2max estimate and recent runs',
    from: ['run', 'trail', 'training'],
  },
];

