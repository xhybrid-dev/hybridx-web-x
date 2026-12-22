import AppDetail, { appDetailMetadata } from '@/components/una/AppDetail';

export const metadata = appDetailMetadata(
  'run',
  'X Run for UNA Watch: Running and VO2max Estimate',
  'X Run records outdoor and treadmill runs on UNA Watch, finds your best splits and estimates your VO2max from your steady outdoor running.',
);

export default function Page() {
  return <AppDetail slug="run" />;
}
