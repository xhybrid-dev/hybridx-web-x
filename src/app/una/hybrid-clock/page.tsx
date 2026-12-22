import type { Metadata } from 'next';
import Image from 'next/image';
import { HYBRIDX_URL } from '@/components/una-app/Chrome';
import JsonLd from '@/components/JsonLd';
import DetailShell, { WatchShot, WorksWith } from '@/components/una/DetailShell';
import HybridClockStage from '@/components/una/HybridClockStage';
import styles from '@/components/una/detail.module.css';
import { FREE_ON_WATCH_LINE, HYBRID_CLOCK, VO2_ESTIMATE_NOTICE } from '@/lib/una-family';
import { OG_DEFAULTS, TWITTER_DEFAULTS } from '@/lib/seo';

const URL_CANONICAL = `${HYBRIDX_URL}/una/hybrid-clock`;
const TITLE = 'Hybrid Clock: a Training Watch Face for UNA Watch';
const DESCRIPTION =
  'Hybrid Clock is a watch face for UNA Watch. It shows your training week, today’s session, your form and your VO2max estimate from the X apps.';

export const metadata: Metadata = {
  title: { absolute: TITLE },
  description: DESCRIPTION,
  alternates: { canonical: URL_CANONICAL },
  openGraph: { ...OG_DEFAULTS, title: TITLE, description: DESCRIPTION, type: 'website', url: URL_CANONICAL, siteName: 'HybridX', locale: 'en_GB' },
  twitter: { ...TWITTER_DEFAULTS, card: 'summary_large_image', title: TITLE, description: DESCRIPTION },
};

export default function HybridClockPage() {
  const plan = HYBRID_CLOCK.moments[0];
  return (
    <DetailShell
      sections={[
        { id: 'face', label: 'The face' },
        { id: 'details', label: 'Details' },
        { id: 'other-apps', label: 'Other X apps' },
      ]}
      notices={[VO2_ESTIMATE_NOTICE]}
      colours={{ ground: '#0b0d0f', line: '#fadb5c', ink: '#735500', soft: '#f5f7f8' }}
    >
      <JsonLd
        data={{
          '@context': 'https://schema.org',
          '@type': 'SoftwareApplication',
          name: HYBRID_CLOCK.name,
          applicationCategory: 'SportsApplication',
          operatingSystem: 'UNA Watch',
          description: DESCRIPTION,
          url: URL_CANONICAL,
          publisher: { '@type': 'Organization', name: 'HybridX', url: HYBRIDX_URL },
        }}
      />

      <section className={styles.hero} aria-labelledby="clock-heading">
        <div className={`${styles.container} ${styles.heroGrid}`}>
          <div className={styles.heroCopy}>
            <Image src={HYBRID_CLOCK.icon} alt="" width={64} height={64} unoptimized />
            <h1 id="clock-heading">{HYBRID_CLOCK.name}</h1>
            <p className={styles.heroLine}>{HYBRID_CLOCK.tagline}</p>
            <p className={styles.heroText}>{HYBRID_CLOCK.summary}</p>
            <ul className={styles.heroFacts}>
              <li>{FREE_ON_WATCH_LINE}</li>
              <li>{HYBRID_CLOCK.howToChoose}</li>
            </ul>
          </div>
          <WatchShot screen={plan.file} alt={`Hybrid Clock on UNA Watch: ${plan.word}, ${plan.line}`} />
        </div>
      </section>

      <section id="face" className={styles.bandDark} aria-labelledby="face-heading">
        <div className={styles.container}>
          <h2 id="face-heading">What the face shows</h2>
          <div className={styles.stage}>
            <HybridClockStage />
          </div>
        </div>
      </section>

      <section id="details" className={styles.band} aria-labelledby="details-heading">
        <div className={styles.container}>
          <h2 id="details-heading">Details</h2>
          <dl className={styles.facts}>
            {HYBRID_CLOCK.facts.map((f) => (
              <div key={f.title}>
                <dt>{f.title}</dt>
                <dd>{f.detail}</dd>
              </div>
            ))}
          </dl>
        </div>
      </section>

      <section id="other-apps" className={styles.bandSoft} aria-labelledby="apps-heading">
        <div className={styles.container}>
          <h2 id="apps-heading">With the other X apps</h2>
          <p className={styles.lead}>Hybrid Clock doesn’t record your training. It shows what these apps save on your watch.</p>
          <WorksWith id="clock" />
        </div>
      </section>
    </DetailShell>
  );
}
