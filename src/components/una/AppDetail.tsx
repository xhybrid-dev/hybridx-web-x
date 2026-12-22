import Image from 'next/image';
import type { Metadata } from 'next';
import { HYBRIDX_URL } from '@/components/una-app/Chrome';
import JsonLd from '@/components/JsonLd';
import { NODES } from '@/lib/una-ecosystem';
import { APP_BY_SLUG, FREE_ON_WATCH_LINE, TRAINING_MEDICAL_NOTICE, VO2_ESTIMATE_NOTICE } from '@/lib/una-family';
import { OG_DEFAULTS, TWITTER_DEFAULTS } from '@/lib/seo';
import DetailShell, { GetIt, ScreenGrid, WatchShot, WorksWith } from './DetailShell';
import styles from './detail.module.css';

/** The apps whose own page is this one; the others have hand-built pages. */
type DetailSlug = 'run' | 'ride' | 'workout';

export function appDetailMetadata(slug: DetailSlug, title: string, description: string): Metadata {
  const url = `${HYBRIDX_URL}${NODES[slug].href}`;
  return {
    title: { absolute: title },
    description,
    alternates: { canonical: url },
    openGraph: { ...OG_DEFAULTS, title, description, type: 'website', url, siteName: 'HybridX', locale: 'en_GB' },
    twitter: { ...TWITTER_DEFAULTS, card: 'summary_large_image', title, description },
  };
}

export default function AppDetail({ slug }: { slug: DetailSlug }) {
  const app = APP_BY_SLUG[slug];
  const first = app.screens[0];
  return (
    <DetailShell
      sections={[
        { id: 'features', label: 'What it does' },
        { id: 'screens', label: 'Screens' },
        { id: 'other-apps', label: 'Other X apps' },
      ]}
      notices={slug === 'run' ? [VO2_ESTIMATE_NOTICE, TRAINING_MEDICAL_NOTICE] : [TRAINING_MEDICAL_NOTICE]}
      colours={{ ground: app.palette.ground, line: '#fadb5c', ink: app.palette.inkOnLight, soft: app.palette.lightTint }}
    >
      <JsonLd
        data={{
          '@context': 'https://schema.org',
          '@type': 'SoftwareApplication',
          name: app.name,
          applicationCategory: 'SportsApplication',
          operatingSystem: 'UNA Watch',
          description: app.summary,
          url: `${HYBRIDX_URL}${NODES[slug].href}`,
          publisher: { '@type': 'Organization', name: 'HybridX', url: HYBRIDX_URL },
        }}
      />

      <section className={styles.hero} aria-labelledby="app-heading">
        <div className={`${styles.container} ${styles.heroGrid}`}>
          <div className={styles.heroCopy}>
            <Image src={app.icon} alt="" width={64} height={64} unoptimized />
            <h1 id="app-heading">{app.name}</h1>
            <p className={styles.heroLine}>{app.tagline}</p>
            <p className={styles.heroText}>
              {app.summary} {app.athleteBenefit}
            </p>
            <ul className={styles.heroFacts}>
              <li>{FREE_ON_WATCH_LINE}</li>
              <li>No account needed</li>
            </ul>
          </div>
          <WatchShot screen={first.file} alt={`${app.name} on UNA Watch: ${first.label}`} finish={app.palette.watch} />
        </div>
      </section>

      <section id="features" className={styles.band} aria-labelledby="features-heading">
        <div className={styles.container}>
          <h2 id="features-heading">What it does</h2>
          <dl className={styles.facts}>
            {app.features.map((f) => (
              <div key={f.title}>
                <dt>{f.title}</dt>
                <dd>{f.detail}</dd>
              </div>
            ))}
          </dl>
        </div>
      </section>

      <section id="screens" className={styles.bandDark} aria-labelledby="screens-heading">
        <div className={styles.container}>
          <h2 id="screens-heading">The screens</h2>
          <ScreenGrid name={app.name} screens={app.screens.map((s) => ({ file: s.file, title: s.label, text: s.caption }))} />
        </div>
      </section>

      <section id="other-apps" className={styles.bandSoft} aria-labelledby="apps-heading">
        <div className={styles.container}>
          <h2 id="apps-heading">With the other X apps</h2>
          <p className={styles.lead}>{app.name} works on its own. With other X apps on the watch, they share these.</p>
          <WorksWith id={slug} />
        </div>
      </section>

      <GetIt name={app.name} />
    </DetailShell>
  );
}
