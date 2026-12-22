import type { Metadata } from 'next';
import Image from 'next/image';
import Link from 'next/link';
import { HYBRIDX_APP_URL, HYBRIDX_URL, UNA_URL } from '@/components/una-app/Chrome';
import { anton, grotesk, inter, mono } from '@/components/una/fonts';
import HeroWatchTrio from '@/components/una/HeroWatchTrio';
import FamilyExplorer from '@/components/una/FamilyExplorer';
import EcosystemReel from '@/components/una/EcosystemReel';
import GlancesShowcase from '@/components/una/GlancesShowcase';
import EnergyShowcase from '@/components/una/EnergyShowcase';
import HybridClockStage from '@/components/una/HybridClockStage';
import SectionNav from '@/components/una/SectionNav';
import {
  APPS,
  FREE_ON_WATCH_LINE,
  HYBRID_CLOCK,
  INDEPENDENCE_NOTICE,
  TRAINING_MEDICAL_NOTICE,
  VO2_ESTIMATE_NOTICE,
} from '@/lib/una-family';
import { ENERGY_ICON, ENERGY_PATH, ENERGY_SUMMARY } from '@/lib/x-energy';
import styles from './una.module.css';
import ConsentSettingsButton from '@/components/consent/ConsentSettingsButton';

import JsonLd from '@/components/JsonLd';
/*
 * hybridx.club/una: the X family — seven connected HybridX apps and four
 * live Glances for UNA Watch, united around X Streak as the central dashboard.
 *
 * Layout: the family has grown, so the page stays short by interaction rather
 * than by cutting content. The bands: hero, one explorer for all seven apps
 * (diagram as selector, one panel, swipe rows on phones) with the 20-second
 * ecosystem reel beside its heading, then X Energy (#energy: four screens and a
 * link to /una/x-energy, which has the detail), then Hybrid Clock (the watch face, which
 * reads what the apps and X Streak leave on the watch: a night band of its
 * own, #face), then Glances and the watch. Old #ecosystem / #apps /
 * #x-training / #<slug> links still work (see family-hash.ts).
 *
 * Honesty & trademark guardrails:
 *   - Every feature claim is verified against xhybrid-dev/una-hyrox source &
 *     store copy (see src/lib/una-family.ts and una-family.test.ts).
 *   - Nominative "for UNA Watch" phrasing only; no co-branded endorsement.
 *   - HYROX is always qualified as "HYROX-format" or "HYROX-style".
 *   - VO2max is always described as an estimate, never a lab measurement.
 *   - Daniels–Gilbert equations are cited without trademarked "VDOT".
 *   - No version numbers on /una; training advice is clearly marked general.
 */

const URL_CANONICAL = `${HYBRIDX_URL}/una`;
const TITLE = 'The X family — seven connected apps and a watch face for UNA Watch by HybridX';
const DESCRIPTION = 'The X family for UNA Watch: X Training, Race, Run, Trail, Ride, Workout and Streak share one dashboard, with X Energy for sleep and readiness and the Hybrid Clock face.';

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
    title: 'The X family — seven connected apps and a watch face for UNA Watch',
    description: DESCRIPTION,
    type: 'website',
    url: URL_CANONICAL,
    siteName: 'HybridX',
    locale: 'en_GB',
  },
  twitter: {
    card: 'summary_large_image',
    title: 'The X family — seven connected apps and a watch face for UNA Watch',
    description: DESCRIPTION,
  },
};

const listSchema = {
  '@context': 'https://schema.org',
  '@type': 'ItemList',
  name: 'The X family of apps for UNA Watch',
  description: DESCRIPTION,
  url: URL_CANONICAL,
  itemListElement: [
    ...APPS.map((a) => ({ name: a.name, description: a.summary, anchor: a.slug })),
    { name: 'X Energy', description: ENERGY_SUMMARY, anchor: 'energy' },
    { name: HYBRID_CLOCK.name, description: HYBRID_CLOCK.summary, anchor: 'face' },
  ].map((a, i) => ({
    '@type': 'ListItem',
    position: i + 1,
    item: {
      '@type': 'SoftwareApplication',
      name: a.name,
      applicationCategory: 'SportsApplication',
      operatingSystem: 'UNA Watch',
      description: a.description,
      url: `${URL_CANONICAL}#${a.anchor}`,
      publisher: { '@type': 'Organization', name: 'HybridX', url: HYBRIDX_URL },
    },
  })),
};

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

          <SectionNav className={styles.navLinks} />

          <a href={UNA_URL} className={styles.headerCta} target="_blank" rel="noopener">
            Get UNA Watch <span aria-hidden="true">↗</span>
          </a>
        </div>
      </header>

      <main id="main-content" tabIndex={-1}>
        {/* Hero */}
        <section className={styles.heroSection} aria-labelledby="una-hero-heading">
          <div className={`${styles.container} ${styles.heroGrid}`}>
            <div className={styles.heroCopy}>
              <h1 id="una-hero-heading" className={styles.h1}>
                Seven specialist apps. One connected watch.
                <span className={styles.h1Accent}>
                  Every session lands in{' '}
                  <span className={styles.h1Highlight}>X Streak.</span>
                </span>
              </h1>
              <p className={styles.heroLead}>
                An independent suite built natively for UNA Watch: <strong>X Training</strong>,{' '}
                <strong>HybridX Race</strong>, <strong>X Run</strong>, <strong>X Trail</strong>,{' '}
                <strong>X Ride</strong>, <strong>X Workout</strong> and <strong>X Streak</strong>. Train in
                the app built for today’s session; every workout flows into one honest dashboard of your
                weekly habit, training load and form, and now onto your watch face with{' '}
                <strong>Hybrid Clock</strong>. <strong>X Energy</strong> tracks your sleep and gives you an Energy score
                through the day.
              </p>

              <div className={styles.ctaRow}>
                <a href="#family" className={styles.btnPrimary}>
                  Explore the apps <span aria-hidden="true">↓</span>
                </a>
                <a href="#energy" className={styles.btnSecondary}>
                  New: X Energy
                </a>
                <Link href="/una/nerdy-bits" className={styles.textLink}>
                  The sports science <span aria-hidden="true">→</span>
                </Link>
              </div>

              <ul className={styles.trustStrip}>
                <li>
                  <span className={styles.trustDot} aria-hidden="true" />
                  {FREE_ON_WATCH_LINE}
                </li>
                <li>
                  <span className={styles.trustDot} aria-hidden="true" />
                  100% local
                </li>
                <li>
                  <span className={styles.trustDot} aria-hidden="true" />
                  4-button control
                </li>
                <li>
                  <span className={styles.trustDot} aria-hidden="true" />
                  Strava-ready exports
                </li>
              </ul>
            </div>

            <HeroWatchTrio />
          </div>
        </section>

        {/* The family: one selector, one panel, all seven apps */}
        <section id="family" className={styles.bandWhite} aria-labelledby="family-heading">
          <div className={styles.container}>
            <div className={styles.familyIntro}>
              <div className={styles.sectionHead}>
                <div className={styles.eyebrow}>// THE FAMILY · {APPS.length} APPS</div>
                <h2 id="family-heading" className={styles.h2}>
                  Six specialist apps. One dashboard.
                </h2>
                <p className={styles.sectionLead}>
                  Each app works on its own; pair them with <strong>X Streak</strong> and your watch becomes one
                  system. Pick an app to see its screens, features and how it connects.
                </p>
              </div>
              <EcosystemReel />
            </div>
            <FamilyExplorer />
          </div>
        </section>

        {/* X Energy: runs all day beside the session apps; the detail is on its own page */}
        <section id="energy" className={styles.bandEnergy} aria-labelledby="energy-heading">
          <span id="x-energy" aria-hidden="true" />
          <div className={styles.container}>
            <div className={styles.energyHead}>
              <Image src={ENERGY_ICON} alt="" width={72} height={72} unoptimized loading="lazy" />
              <h2 id="energy-heading" className={styles.h2}>
                X Energy
              </h2>
              <p className={styles.sectionLead}>
                {ENERGY_SUMMARY} It runs in the background, so you don’t need to start or stop it. X Streak and
                Hybrid Clock can show your Energy too.
              </p>
            </div>
            <EnergyShowcase />
            <div className={`${styles.ctaRow} ${styles.energyCta}`}>
              <Link href={ENERGY_PATH} className={styles.btnPrimary}>
                How X Energy works <span aria-hidden="true">→</span>
              </Link>
            </div>
          </div>
        </section>

        {/* Hybrid Clock: the face that reads the whole family, beside X Streak */}
        <section id="face" className={styles.bandNight} aria-labelledby="face-heading">
          <span id="hybrid-clock" aria-hidden="true" />
          <div className={styles.container}>
            <div className={styles.faceHead}>
              <div className={styles.sectionHead}>
                <div className={styles.eyebrow}>// NEW · THE WATCH FACE</div>
                <h2 id="face-heading" className={styles.h2}>
                  <span className={styles.faceTitle}>
                    Hybrid Clock<span className={styles.faceTitleX} aria-hidden="true">.</span>
                  </span>
                  <span className={styles.faceTagline}>{HYBRID_CLOCK.tagline}</span>
                </h2>
                <p className={styles.sectionLead}>
                  X Streak adds your training up; Hybrid Clock puts it where you already look, round the time.
                  The week is the rim, the blade X arrives once a session counts, and one word says what
                  matters now: today’s X Training session, your form, a new VO2max estimate, or nothing at all.
                </p>
              </div>
              <Image
                src={HYBRID_CLOCK.icon}
                alt=""
                width={88}
                height={88}
                unoptimized
                loading="lazy"
                className={styles.faceBadge}
              />
            </div>

            <ol className={styles.flow} aria-label="From a saved session to your watch face">
              <li>
                <span className={styles.flowStep}>01 · Train</span>
                <span className={styles.flowTitle}>Any X app records it</span>
                <p className={styles.flowText}>
                  Save a session in X Training, HybridX Race, X Run, X Trail, X Ride or X Workout. Each leaves
                  its summary on the watch.
                </p>
              </li>
              <li className={styles.flowHub}>
                <span className={styles.flowStep}>02 · Add it up</span>
                <span className={styles.flowTitle}>X Streak makes it a week</span>
                <p className={styles.flowText}>
                  Your count towards the weekly target, your streak, and fitness, fatigue and form from every
                  app’s training load.
                </p>
              </li>
              <li className={styles.flowFace}>
                <span className={styles.flowStep}>03 · Read it</span>
                <span className={styles.flowTitle}>Hybrid Clock shows it</span>
                <p className={styles.flowText}>
                  With today’s plan from X Training and your VO2max estimate from X Run, round the time,
                  without opening a thing.
                </p>
              </li>
            </ol>

            <HybridClockStage />

            <ul className={styles.faceFacts}>
              {HYBRID_CLOCK.facts.map((f) => (
                <li key={f.title}>
                  <strong>{f.title}</strong>
                  <span>{f.detail}</span>
                </li>
              ))}
            </ul>

            <div className={styles.faceCta}>
              <span className={styles.faceChoose}>{HYBRID_CLOCK.howToChoose}</span>
              <a href="#family" className={styles.textLink}>
                Meet the apps that feed it <span aria-hidden="true">↑</span>
              </a>
            </div>
          </div>
        </section>

        {/* On the wrist: Glances, then the watch itself */}
        <section id="glances" className={styles.bandSoft} aria-labelledby="glances-heading">
          <div className={styles.container}>
            <div className={styles.sectionHead}>
              <div className={styles.eyebrow}>// ON THE WRIST</div>
              <h2 id="glances-heading" className={styles.h2}>
                Everything that matters, one glance away.
              </h2>
              <p className={styles.sectionLead}>
                Four Glances stay up to date on their own. Swipe through them and tap a state to see what
                shows before you open an app.
              </p>
            </div>
            <GlancesShowcase />

            <div id="hardware" className={styles.hardwareBlock} aria-labelledby="hardware-heading">
              <div className={styles.hardwareHead}>
                <h3 id="hardware-heading" className={styles.h3}>
                  Built for the modular watch made to last.
                </h3>
                <p className={styles.hardwareLead}>
                  UNA Watch is the modular GPS sports watch designed in Scotland, built to be repaired and
                  upgraded rather than replaced.
                </p>
              </div>

              <ul className={styles.specStrip}>
                <li>
                  <strong>Modular &amp; repairable</strong>
                  <span>Six swappable modules, opened and upgraded over years.</span>
                </li>
                <li>
                  <strong>Sunlight-readable</strong>
                  <span>Always-on round 240×240 MIP screen.</span>
                </li>
                <li>
                  <strong>4 physical buttons</strong>
                  <span>Built for rain, gloves, sweat and 180 bpm.</span>
                </li>
                <li>
                  <strong>Open platform</strong>
                  <span>Native apps on the wrist, USB-C access.</span>
                </li>
              </ul>

              <ul className={styles.craftStrip}>
                <li>
                  <strong>Local on your watch.</strong> Load, Fitness/Fatigue, VO2max estimates and paces
                  compute on the wrist: no cloud server, no subscription.
                </li>
                <li>
                  <strong>Crash-safe.</strong> Safe local saves and interrupted-session recovery protect a
                  race even if the battery runs flat.
                </li>
                <li>
                  <strong>Inspectable science.</strong> Every published equation and its limits are on{' '}
                  <Link href="/una/nerdy-bits">the nerdy bits</Link>.
                </li>
              </ul>

              <div className={styles.ctaRow}>
                <a href={UNA_URL} className={styles.btnPrimary} target="_blank" rel="noopener">
                  Explore UNA Watch <span aria-hidden="true">↗</span>
                </a>
                <Link href="/una/nerdy-bits" className={styles.btnSecondary}>
                  Maths &amp; references
                </Link>
                <a href={HYBRIDX_APP_URL} className={styles.textLink}>
                  Train with HybridX <span aria-hidden="true">→</span>
                </a>
              </div>
            </div>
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
            <Link href="/una/nerdy-bits">The nerdy bits</Link>
            <Link href={ENERGY_PATH}>X Energy</Link>
            <Link href="/training">X Training</Link>
            <Link href="/race">HybridX Race</Link>
            <Link href="/streak">X Streak</Link>
            <Link href="/trail">X Trail</Link>
            <Link href="/weigh-in">X Weigh-in</Link>
            <Link href="/trail-quest">Trail Quest</Link>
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
