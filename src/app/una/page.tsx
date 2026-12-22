import type { Metadata } from 'next';
import Image from 'next/image';
import Link from 'next/link';
import { HYBRIDX_URL, UNA_URL } from '@/components/una-app/Chrome';
import { anton, grotesk, inter, mono } from '@/components/una/fonts';
import EcosystemMap from '@/components/una/EcosystemMap';
import EcosystemReel from '@/components/una/EcosystemReel';
import ConsentSettingsButton from '@/components/consent/ConsentSettingsButton';
import JsonLd from '@/components/JsonLd';
import { ALL_NODES, DAY, NODES } from '@/lib/una-ecosystem';
import { FREE_ON_WATCH_LINE, INDEPENDENCE_NOTICE, TRAINING_MEDICAL_NOTICE, VO2_ESTIMATE_NOTICE } from '@/lib/una-family';
import styles from './una.module.css';

/*
 * hybridx.club/una: how the X apps for UNA Watch work together. It covers the
 * groups and the links between the apps, and nothing else: hero, the map
 * (choose an app, see what it shares and uses), four moments that show the
 * links at work, then the rest as links. Features, screens and plans live on
 * each app's own page. Old /una#<app> links choose that app on the map
 * (family-hash.ts).
 *
 * Every link shown comes from src/lib/una-ecosystem.ts, checked against
 * xhybrid-dev/una-hyrox. "For UNA Watch" only, never co-branded; HYROX is
 * always "HYROX-format" or "HYROX-style"; VO2max is always an estimate; no
 * version numbers.
 */

const URL_CANONICAL = `${HYBRIDX_URL}/una`;
const TITLE = 'X Apps for UNA Watch: Training, Sleep and Progress';
const DESCRIPTION =
  'The X apps for UNA Watch share your training, sleep and plan with each other on the watch. See how the nine apps connect and what each one does.';

export const metadata: Metadata = {
  title: { absolute: TITLE },
  description: DESCRIPTION,
  keywords: [
    'una watch apps',
    'una watch',
    'hybridx una',
    'x training una watch',
    '10k half marathon training plan watch',
    'x run una watch',
    'x ride una watch',
    'x workout una watch',
    'x trail una watch',
    'x streak una watch',
    'x energy una watch',
    'una watch sleep tracking',
    'una watch face',
    'hybrid clock watch face',
    'hybridx race',
    'una watch vo2max',
    'una watch training load',
    'hyrox watch app',
  ],
  alternates: { canonical: URL_CANONICAL },
  openGraph: {
    title: TITLE,
    description: DESCRIPTION,
    type: 'website',
    url: URL_CANONICAL,
    siteName: 'HybridX',
    locale: 'en_GB',
  },
  twitter: {
    card: 'summary_large_image',
    title: TITLE,
    description: DESCRIPTION,
  },
};

const listSchema = {
  '@context': 'https://schema.org',
  '@type': 'ItemList',
  name: 'The X family of apps for UNA Watch',
  description: DESCRIPTION,
  url: URL_CANONICAL,
  itemListElement: ALL_NODES.map((id, i) => ({
    '@type': 'ListItem',
    position: i + 1,
    item: {
      '@type': 'SoftwareApplication',
      name: NODES[id].name,
      applicationCategory: 'SportsApplication',
      operatingSystem: 'UNA Watch',
      description: NODES[id].what,
      url: `${HYBRIDX_URL}${NODES[id].href}`,
      publisher: { '@type': 'Organization', name: 'HybridX', url: HYBRIDX_URL },
    },
  })),
};

const MORE: { id?: string; href: string; title: string; text: string }[] = [
  { id: 'glances', href: '/una/glances', title: 'Glances', text: 'See your week, VO2max estimate, session or Energy without opening an app.' },
  { href: '/una/nerdy-bits', title: 'The nerdy bits', text: 'How the figures are worked out, with references.' },
  { href: '/weigh-in', title: 'X Weigh-in', text: 'Log your weight on the watch and follow the trend.' },
  { href: '/trail-quest', title: 'Trail Quest', text: 'A trail-running game for the watch.' },
];

export default function UnaFamilyPage() {
  return (
    <div id="top" className={`${styles.page} ${anton.variable} ${grotesk.variable} ${inter.variable} ${mono.variable}`}>
      <JsonLd data={listSchema} />

      <header className={styles.header}>
        <div className={styles.headerInner}>
          <a href="#top" className={styles.brandMark} aria-label="HybridX X Apps for UNA Watch, back to top">
            <Image src="/icon-logo.png" alt="HybridX" width={28} height={28} className={styles.brandLogo} />
            <span className={styles.brandName}>X Apps</span>
            <span className={styles.brandFor}>for UNA Watch</span>
          </a>

          <nav className={styles.navLinks} aria-label="Page sections">
            <a href="#family">How they connect</a>
            <a href="#day">On the watch</a>
            <a href="#more">More</a>
          </nav>

          <a href={UNA_URL} className={styles.headerCta} target="_blank" rel="noopener">
            Get UNA Watch <span aria-hidden="true">↗</span>
          </a>
        </div>
      </header>

      <main id="main-content" tabIndex={-1}>
        <section className={styles.heroSection} aria-labelledby="una-hero-heading">
          <div className={`${styles.container} ${styles.heroGrid}`}>
            <div className={styles.heroCopy}>
              <h1 id="una-hero-heading" className={styles.h1}>
                Apps for UNA Watch that work together
              </h1>
              <p className={styles.heroLead}>
                Record your training, track your sleep and see your progress. The X apps share this with each other on
                the watch, so you only record it once. Use one app, or add more as you need them.
              </p>
              <div className={styles.ctaRow}>
                <a href="#family" className={styles.btnPrimary}>
                  See how they connect <span aria-hidden="true">↓</span>
                </a>
              </div>
              <ul className={styles.trustStrip}>
                <li>{FREE_ON_WATCH_LINE}</li>
                <li>No account needed</li>
              </ul>
            </div>
            <EcosystemReel />
          </div>
        </section>

        <section id="family" className={styles.bandWhite} aria-labelledby="family-heading">
          <div className={styles.container}>
            <div className={styles.sectionHead}>
              <h2 id="family-heading" className={styles.h2}>
                How the apps connect
              </h2>
              <p className={styles.sectionLead}>
                Choose an app to see what it shares with the others. The apps it connects to are outlined in yellow.
              </p>
            </div>
            <EcosystemMap />
          </div>
        </section>

        <section id="day" className={styles.bandNight} aria-labelledby="day-heading">
          <div className={styles.container}>
            <div className={styles.sectionHead}>
              <h2 id="day-heading" className={styles.h2}>
                What you see on the watch
              </h2>
            </div>
            <ol className={styles.day}>
              {DAY.map((d) => (
                <li key={d.title}>
                  <Image src={d.screen} alt={d.alt} width={480} height={480} unoptimized loading="lazy" className={styles.dayScreen} />
                  <div>
                    <h3>{d.title}</h3>
                    <p>{d.text}</p>
                    <span className={styles.dayApps} aria-hidden="true">
                      {d.from.map((id) => (
                        <Image key={id} src={NODES[id].icon} alt="" width={26} height={26} unoptimized loading="lazy" />
                      ))}
                    </span>
                  </div>
                </li>
              ))}
            </ol>
          </div>
        </section>

        <section id="more" className={styles.bandSoft} aria-labelledby="more-heading">
          <div className={styles.container}>
            <div className={styles.sectionHead}>
              <h2 id="more-heading" className={styles.h2}>
                More for UNA Watch
              </h2>
            </div>
            <ul className={styles.more}>
              {MORE.map((m) => (
                <li key={m.href} id={m.id}>
                  <Link href={m.href}>
                    <strong>
                      {m.title} <span aria-hidden="true">→</span>
                    </strong>
                    <span>{m.text}</span>
                  </Link>
                </li>
              ))}
            </ul>
            <p id="hardware" className={styles.watchLine}>
              UNA Watch is a GPS sports watch designed in Scotland, made to be repaired and upgraded.{' '}
              <a href={UNA_URL} target="_blank" rel="noopener">
                About UNA Watch <span aria-hidden="true">↗</span>
              </a>
            </p>
          </div>
        </section>
      </main>

      <footer className={styles.footer}>
        <div className={`${styles.container} ${styles.footerInner}`}>
          <div className={styles.footerNotices}>
            <p>{INDEPENDENCE_NOTICE}</p>
            <p>
              {VO2_ESTIMATE_NOTICE} {TRAINING_MEDICAL_NOTICE}
            </p>
          </div>
          <nav className={styles.footerNav} aria-label="Footer navigation">
            {ALL_NODES.map((id) => (
              <Link key={id} href={NODES[id].href}>
                {NODES[id].name}
              </Link>
            ))}
            <a href={HYBRIDX_URL}>hybridx.club</a>
            <Link href="/privacy-policy">Privacy</Link>
            <Link href="/terms">Terms</Link>
            <Link href="/contact">Contact</Link>
            <ConsentSettingsButton className={styles.footerButton} />
          </nav>
        </div>
      </footer>
    </div>
  );
}
