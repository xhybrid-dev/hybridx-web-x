import type { Metadata } from 'next';
import JanuaryReset from '@/components/january-reset/JanuaryReset';
import ResetFrame from '@/components/january-reset/ResetFrame';
import { createMetadata } from '@/lib/seo';

// January Reset: a free 31-day plan, as a home version and a gym version. Its
// own look, so ResetFrame carries StandaloneBar and the legal links
// (standalone-pages.test.ts). The files and the choice are in
// src/lib/january-reset.ts; the email is the `january_reset` magnet in
// src/lib/magnets.ts.

export const metadata: Metadata = createMetadata({
  title: 'January Reset: Free 31-Day Plan',
  description:
    'A free 31-day plan for January with training, simple dinners and a journal. Choose the home version or the gym version.',
  path: '/january-reset',
  image: '/january-reset/share.png',
});

export default function JanuaryResetPage() {
  return (
    <ResetFrame>
      <JanuaryReset />
    </ResetFrame>
  );
}
