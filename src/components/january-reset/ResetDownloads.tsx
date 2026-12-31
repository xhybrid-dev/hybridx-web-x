'use client';

import type { ReactNode } from 'react';
import { trackEvent } from '@/lib/analytics';
import { RESET_FILES, type ResetVersion } from '@/lib/january-reset';
import { RESET_COPY } from './content';
import styles from './january-reset.module.css';

/**
 * One version's two files. `download` saves the file rather than opening it in
 * the tab: the phone file has boxes to type in, and what is typed is kept only
 * in a saved copy.
 */
export default function ResetDownloads({
  version,
  placement,
  a4Note,
}: {
  version: ResetVersion;
  /** Where the links are, for analytics: the form's success state or the emailed page. */
  placement: 'hero' | 'download-page';
  /** Shown under the A4 link. */
  a4Note?: ReactNode;
}) {
  const { name } = RESET_COPY[version];
  const track = (format: 'phone' | 'a4') => trackEvent('pdf_download_click', { magnet: 'january_reset', version, format, placement });

  return (
    <div className={styles.downloads}>
      <a className={styles.button} href={RESET_FILES[version].phone} download onClick={() => track('phone')}>
        Download the {name}
      </a>
      <p className={styles.alt}>
        Printing it?{' '}
        <a href={RESET_FILES[version].a4} download onClick={() => track('a4')}>
          Get the {name} in A4
        </a>
        {a4Note ? <span className={styles.altNote}>{a4Note}</span> : null}
      </p>
    </div>
  );
}
