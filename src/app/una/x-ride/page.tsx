import AppDetail, { appDetailMetadata } from '@/components/una/AppDetail';

export const metadata = appDetailMetadata(
  'ride',
  'X Ride for UNA Watch: Outdoor and Indoor Cycling',
  'X Ride records outdoor rides on UNA Watch with GPS, auto-pause and laps, and times intervals and Tabata sessions on the indoor trainer.',
);

export default function Page() {
  return <AppDetail slug="ride" />;
}
