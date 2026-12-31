// What January Reset's page says about each version. The session lengths and the
// week are the PDFs' own (public/january-reset/): change one only with the other.

import type { ResetVersion } from '@/lib/january-reset';

export interface ResetCopy {
  /** As it reads in "Send me the ...". */
  name: string;
  choice: { title: string; text: string };
  weekIntro: string;
  /** Monday to Sunday. */
  week: readonly [string, string, string, string, string, string, string];
  sessions: string;
  move: string;
  howLong: string;
  today: { src: string; alt: string };
  moveImage: { src: string; alt: string };
}

export const DAYS = ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'] as const;

export const RESET_COPY: Record<ResetVersion, ResetCopy> = {
  home: {
    name: 'home version',
    choice: { title: 'At home', text: 'For beginners and anyone getting back into it. You need a chair and a backpack.' },
    weekIntro:
      'The pattern stays the same all month, so there is very little to plan. Every session comes in three levels: Start, Build and Push.',
    week: ['Strength', 'Easy cardio', 'Mobility', 'Strength', 'Intervals or circuit', 'Longer walk or run', 'Rest'],
    sessions: 'Most weekday sessions take 10 to 45 minutes.',
    move: 'A session at three levels, with pictures of the moves.',
    howLong:
      'Weekday sessions take 10 to 45 minutes and Saturdays take 30 to 75, depending on your level. Add the time you would normally spend making dinner, and about five minutes to write.',
    today: { src: '/january-reset/preview-home-today.webp', alt: 'Day 4 schedule and advice, home version' },
    moveImage: { src: '/january-reset/preview-home-move.webp', alt: 'Day 4 strength session using a chair and a backpack' },
  },
  gym: {
    name: 'gym version',
    choice: { title: 'At the gym', text: 'For intermediate athletes who lift and do cardio most weeks.' },
    weekIntro:
      'The training builds for three weeks, eases off in the fourth and finishes with a repeat of your Day 2 benchmarks. Every session comes in three levels: Base, Build and Push.',
    week: ['Squat and press', 'Easy cardio', 'Threshold or intervals', 'Hinge and pull', 'Upper body', 'Running and stations', 'Rest'],
    sessions: 'Most weekday sessions take 30 to 70 minutes. There is advice for training three, four or five days a week.',
    move: 'Sets and repetitions at three levels, with weights set by effort.',
    howLong:
      'Weekday sessions take 20 to 70 minutes and Saturdays take 50 to 90, depending on your level. Add the time you would normally spend making dinner, and about five minutes to write.',
    today: { src: '/january-reset/preview-gym-today.webp', alt: 'Day 4 schedule and advice, gym version' },
    moveImage: { src: '/january-reset/preview-gym-move.webp', alt: 'Day 4 gym session with squats and presses' },
  },
};

export const EAT_IMAGE = { src: '/january-reset/preview-eat.webp', alt: 'Dinner page with ingredient amounts for 1, 2, 4 and 6 people' };
export const WRITE_IMAGE = { src: '/january-reset/preview-write.webp', alt: 'Journal page with a prompt, writing space and mood scores' };

/** The preview images are all this size. */
export const PREVIEW_SIZE = { width: 1120, height: 1589 };
