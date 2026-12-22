import AppDetail, { appDetailMetadata } from '@/components/una/AppDetail';

export const metadata = appDetailMetadata(
  'workout',
  'X Workout for UNA Watch: Gym and Interval Timers',
  'X Workout has eight gym timers for UNA Watch: Free, Strength, Open sets, EMOM, AMRAP, Tabata, Intervals and HYROX-style Circuits.',
);

export default function Page() {
  return <AppDetail slug="workout" />;
}
