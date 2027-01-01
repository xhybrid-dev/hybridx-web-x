import type { ReactNode } from 'react';
import Link from 'next/link';
import StandaloneBar from '@/components/StandaloneBar';
import ConsentSettingsButton from '@/components/consent/ConsentSettingsButton';
import ResetWordmark from './ResetWordmark';
import styles from './january-reset.module.css';

/**
 * The frame around both January Reset pages: the way back to the site, the main
 * landmark and the legal links (standalone-pages.test.ts). It looks the same in
 * light and dark mode, so nothing here uses the site's colour tokens.
 */
export default function ResetFrame({ children }: { children: ReactNode }) {
  return (
    <div className={styles.page}>
      <StandaloneBar />
      <main id="main-content" tabIndex={-1} className={styles.main}>
        {children}
      </main>
      <footer className={styles.footer}>
        <div className={styles.wrap}>
          <ResetWordmark />
          <p>
            January Reset is free to use and share. It is general information and not medical advice.{' '}
            <Link href="/calculators">More free training tools at hybridx.club</Link>
          </p>
          <nav aria-label="Legal" className={styles.legal}>
            <Link href="/privacy-policy">Privacy notice</Link>
            <Link href="/terms">Terms</Link>
            <Link href="/contact">Contact</Link>
            <ConsentSettingsButton />
          </nav>
        </div>
      </footer>
    </div>
  );
}
