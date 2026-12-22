import type { Metadata } from 'next';
import { HYBRIDX_URL } from '@/components/una-app/Chrome';
import DetailShell from '@/components/una/DetailShell';
import GlancesShowcase from '@/components/una/GlancesShowcase';
import styles from '@/components/una/detail.module.css';
import { VO2_ESTIMATE_NOTICE } from '@/lib/una-family';
import { OG_DEFAULTS, TWITTER_DEFAULTS } from '@/lib/seo';

const URL_CANONICAL = `${HYBRIDX_URL}/una/glances`;
const TITLE = 'X App Glances for UNA Watch by HybridX';
const DESCRIPTION =
  'Four Glances for UNA Watch show your training week, VO2max estimate, planned session and Energy without opening an app.';

export const metadata: Metadata = {
  title: { absolute: TITLE },
  description: DESCRIPTION,
  alternates: { canonical: URL_CANONICAL },
  openGraph: { ...OG_DEFAULTS, title: TITLE, description: DESCRIPTION, type: 'website', url: URL_CANONICAL, siteName: 'HybridX', locale: 'en_GB' },
  twitter: { ...TWITTER_DEFAULTS, card: 'summary_large_image', title: TITLE, description: DESCRIPTION },
};

export default function GlancesPage() {
  return (
    <DetailShell sections={[]} notices={[VO2_ESTIMATE_NOTICE]} colours={{ ground: '#0b0d0f', line: '#fadb5c', ink: '#735500', soft: '#f5f7f8' }}>
      <section className={styles.bandSoft} aria-labelledby="glances-heading">
        <div className={styles.container}>
          <h1 id="glances-heading" className={styles.pageTitle}>Glances</h1>
          <p className={styles.lead}>
            A Glance shows an app’s main figures on the watch’s glances screen, so you don’t have to open the app. There
            are four, each a separate download that needs its app.
          </p>
          <div className={styles.sectionGap}>
            <GlancesShowcase />
          </div>
        </div>
      </section>
    </DetailShell>
  );
}
