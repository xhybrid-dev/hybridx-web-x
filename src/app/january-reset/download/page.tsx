import type { Metadata } from 'next';
import Link from 'next/link';
import { redirect } from 'next/navigation';
import { RESET_COPY } from '@/components/january-reset/content';
import DaylightBars from '@/components/january-reset/DaylightBars';
import ResetDownloads from '@/components/january-reset/ResetDownloads';
import ResetFrame from '@/components/january-reset/ResetFrame';
import ResetWordmark from '@/components/january-reset/ResetWordmark';
import styles from '@/components/january-reset/january-reset.module.css';
import { parseResetVersion, resetDownloadPath } from '@/lib/january-reset';
import { createMetadata } from '@/lib/seo';

// Where the button in the January Reset email goes (?v=home or ?v=gym). Emails
// already sent link here, so this page, its address and the four PDFs in
// public/january-reset/ stay, even once January is over.

export const metadata: Metadata = createMetadata({
  title: 'Your January Reset',
  description: 'Your January Reset files: one for your phone and one to print on A4.',
  path: '/january-reset/download',
  image: '/january-reset/share.png',
  noIndex: true,
});

export default async function JanuaryResetDownloadPage({
  searchParams,
}: {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
  const version = parseResetVersion((await searchParams).v);
  if (!version) redirect('/january-reset');
  const other = version === 'home' ? 'gym' : 'home';

  return (
    <ResetFrame>
      <div className={styles.theme} data-version={version}>
        <section className={styles.hero}>
          <div className={`${styles.wrap} ${styles.heroGrid}`}>
            <div className={styles.downloadColumn}>
              <ResetWordmark />
              <h1 className={styles.downloadTitle}>Your January Reset</h1>
              <p className={styles.sub}>
                This is the {RESET_COPY[version].name}. Save the file to your device before you type in it, so that your answers are
                kept.
              </p>
              <div className={styles.get}>
                <ResetDownloads
                  version={version}
                  placement="download-page"
                  a4Note="Prints each day on one double-sided sheet. Choose flip on the short edge."
                />
              </div>
              <p className={styles.other}>
                Training somewhere else? <Link href={resetDownloadPath(other)}>Open the {RESET_COPY[other].name}</Link>
              </p>
            </div>
          </div>
          <DaylightBars />
        </section>
      </div>
    </ResetFrame>
  );
}
