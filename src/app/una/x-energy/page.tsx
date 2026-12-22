import type { Metadata } from 'next';
import Image from 'next/image';
import Link from 'next/link';
import { HYBRIDX_URL, UNA_URL } from '@/components/una-app/Chrome';
import { grotesk, inter } from '@/components/una/fonts';
import ConsentSettingsButton from '@/components/consent/ConsentSettingsButton';
import JsonLd from '@/components/JsonLd';
import { FREE_ON_WATCH_LINE, INDEPENDENCE_NOTICE, WATCH_RENDERS } from '@/lib/una-family';
import {
  drainPerHour,
  energyAfterSleep,
  ENERGY_CLOCK_SCREEN,
  ENERGY_ICON,
  ENERGY_LEVELS,
  ENERGY_PATH,
  ENERGY_RATES,
  ENERGY_SCREENS,
  ENERGY_SUMMARY,
  EXAMPLE_NIGHT,
  readiness,
  WELLNESS_NOTICE,
} from '@/lib/x-energy';
import styles from './energy.module.css';

/*
 * hybridx.club/una/x-energy: what X Energy does and how its numbers are worked
 * out. Plain words first, then the detail. Facts and sums: src/lib/x-energy.ts.
 */

const URL_CANONICAL = `${HYBRIDX_URL}${ENERGY_PATH}`;
const TITLE = 'X Energy for UNA Watch: Energy, Sleep and Readiness';
const DESCRIPTION =
  'X Energy tracks sleep, naps and heart rate on UNA Watch and gives you an Energy score from 0 to 100 and a readiness score each morning. How it works.';

export const metadata: Metadata = {
  title: { absolute: TITLE },
  description: DESCRIPTION,
  alternates: { canonical: URL_CANONICAL },
  openGraph: {
    title: TITLE,
    description: DESCRIPTION,
    type: 'website',
    url: URL_CANONICAL,
    siteName: 'HybridX',
    locale: 'en_GB',
  },
  twitter: { card: 'summary_large_image', title: TITLE, description: DESCRIPTION },
};

const schema = {
  '@context': 'https://schema.org',
  '@type': 'SoftwareApplication',
  name: 'X Energy',
  applicationCategory: 'HealthApplication',
  operatingSystem: 'UNA Watch',
  description: DESCRIPTION,
  url: URL_CANONICAL,
  publisher: { '@type': 'Organization', name: 'HybridX', url: HYBRIDX_URL },
};

const DRAINS: [string, number][] = [
  ['Awake, below zone 1', drainPerHour(0)],
  ['Zone 1', drainPerHour(1)],
  ['Zone 2', drainPerHour(2)],
  ['Zone 3', drainPerHour(3)],
  ['Zone 4', drainPerHour(4)],
  ['Zone 5', drainPerHour(5)],
];

const BED_ENERGY = 20;
const BPM_BELOW = 8;
const NIGHTS = [5, 6, 7, 8].map((h) => ({ h, wake: energyAfterSleep(BED_ENERGY, h * 60, BPM_BELOW) }));

const EXAMPLE = readiness(EXAMPLE_NIGHT);
const PARTS = [
  {
    name: 'Last night’s sleep',
    weight: 45,
    rule: 'Time asleep as a percentage of the sleep you need.',
    example: `4h 54m of 8h scores ${EXAMPLE.sleep}`,
  },
  {
    name: 'Sleeping heart rate',
    weight: 35,
    rule: 'Your lowest 30 minutes against your normal. Each beat per minute above normal takes off 10.',
    example: `44.2 bpm against a normal of 41.9 scores ${EXAMPLE.heart}`,
  },
  {
    name: 'Sleep debt',
    weight: 20,
    rule: 'The sleep you are short of over the last seven recorded nights. Every 6 minutes takes off 1.',
    example: `8h 54m short scores ${EXAMPLE.debt}`,
  },
];

export default function XEnergyPage() {
  const home = ENERGY_SCREENS[0];
  return (
    <div id="top" className={`${styles.page} ${grotesk.variable} ${inter.variable}`}>
      <JsonLd data={schema} />

      <header className={styles.header}>
        <div className={`${styles.container} ${styles.headerInner}`}>
          <Link href="/una" className={styles.brand}>
            <Image src="/icon-logo.png" alt="HybridX" width={28} height={28} />
            <span>← All X apps</span>
          </Link>
          <nav className={styles.nav} aria-label="Page sections">
            <a href="#energy">Energy</a>
            <a href="#sleep">Sleep</a>
            <a href="#readiness">Readiness</a>
            <a href="#screens">Screens</a>
            <a href="#other-apps">Other X apps</a>
            <a href="#good-to-know">Good to know</a>
          </nav>
          <a href={UNA_URL} className={styles.headerCta} target="_blank" rel="noopener">
            Get UNA Watch <span aria-hidden="true">↗</span>
          </a>
        </div>
      </header>

      <main id="main-content" tabIndex={-1}>
        <section className={styles.hero} aria-labelledby="x-energy-heading">
          <div className={`${styles.container} ${styles.heroGrid}`}>
            <div className={styles.heroCopy}>
              <Image src={ENERGY_ICON} alt="" width={64} height={64} unoptimized />
              <h1 id="x-energy-heading">X Energy</h1>
              <p className={styles.heroLine}>Energy, sleep and readiness on your UNA Watch.</p>
              <p className={styles.heroText}>
                X Energy runs in the background day and night. It tracks your sleep, naps and heart rate, and
                gives you two scores: Energy, from 0 to 100, which changes through the day, and readiness, from
                0 to 100, each morning. You don’t need to start or stop anything.
              </p>
              <ul className={styles.heroFacts}>
                <li>{FREE_ON_WATCH_LINE}</li>
                <li>About a week per charge</li>
                <li>No account needed</li>
              </ul>
            </div>
            <div className={styles.watch}>
              <Image
                src={home.file}
                alt="X Energy on UNA Watch: Energy 71, Energised, with readiness 57 below"
                width={480}
                height={480}
                unoptimized
                loading="eager"
                className={styles.watchScreen}
              />
              <Image src={WATCH_RENDERS.black} alt="" fill sizes="300px" priority className={styles.watchRender} />
            </div>
          </div>
        </section>

        <section id="energy" className={styles.band} aria-labelledby="energy-heading">
          <div className={styles.container}>
            <h2 id="energy-heading">Energy</h2>
            <p className={styles.lead}>
              Energy goes up while you sleep and rest. It goes down while you are awake, and faster when you
              train. The app shows the number with one of five words.
            </p>
            <ol className={styles.levels}>
              {ENERGY_LEVELS.map((l) => (
                <li key={l.word} style={{ background: l.colour }}>
                  <strong>{l.word}</strong>
                  <span>
                    {l.from} to {l.to}
                  </span>
                </li>
              ))}
            </ol>

            <div className={styles.two}>
              <div className={styles.card}>
                <h3>What uses Energy</h3>
                <table>
                  <caption>Points lost in one hour, by heart-rate zone</caption>
                  <tbody>
                    {DRAINS.map(([label, v]) => (
                      <tr key={label}>
                        <th scope="row">{label}</th>
                        <td>{v.toFixed(1)}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
                <p>
                  The zones are the ones set on your watch. If your heart rate is well above its resting level
                  while you are sitting still, Energy also falls a little faster than usual.
                </p>
                <p>
                  Below {ENERGY_RATES.slowsBelow}, Energy falls more and more slowly, so a long, hard day ends
                  low without sitting at 0.
                </p>
              </div>
              <div className={styles.card}>
                <h3>What restores it</h3>
                <table>
                  <caption>Energy on waking, if you go to bed with {BED_ENERGY}</caption>
                  <tbody>
                    {NIGHTS.map((n) => (
                      <tr key={n.h}>
                        <th scope="row">{n.h} hours asleep</th>
                        <td>{n.wake}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
                <p>
                  This example assumes a sleeping heart rate {BPM_BELOW} beats per minute below your daytime
                  resting rate. The lower it is, the faster Energy comes back.
                </p>
                <p>
                  Naps restore Energy in the same way. Sitting still with a calm heart rate adds a little, about
                  1 point an hour.
                </p>
              </div>
            </div>
          </div>
        </section>

        <section id="sleep" className={styles.bandSoft} aria-labelledby="sleep-heading">
          <div className={styles.container}>
            <h2 id="sleep-heading">Sleep</h2>
            <p className={styles.lead}>
              Wear the watch to bed and X Energy works out when you fell asleep and when you woke, from the
              movement of your arm and your heart rate.
            </p>
            <dl className={styles.facts}>
              <div>
                <dt>Time asleep</dt>
                <dd>
                  Counted when your arm has been still for at least five minutes. The app compares the total with
                  the sleep you need: 8 hours, unless you change it.
                </dd>
              </div>
              <div>
                <dt>Time awake</dt>
                <dd>Minutes spent moving during the night, and how many times you woke for three minutes or more.</dd>
              </div>
              <div>
                <dt>Heart rate</dt>
                <dd>Your average while asleep and your lowest 30 minutes, next to your normal from the last 14 nights.</dd>
              </div>
              <div>
                <dt>Naps</dt>
                <dd>At least 20 minutes of stillness with your heart rate close to its sleeping level.</dd>
              </div>
              <div>
                <dt>Regularity</dt>
                <dd>How closely your sleep and wake times match from one day to the next, and how much they vary.</dd>
              </div>
              <div>
                <dt>When it is ready</dt>
                <dd>
                  Last night shows “so far” until the app is sure you are up, usually an hour and a half to two
                  hours after you wake.
                </dd>
              </div>
            </dl>
          </div>
        </section>

        <section id="readiness" className={styles.band} aria-labelledby="readiness-heading">
          <div className={styles.container}>
            <h2 id="readiness-heading">Readiness</h2>
            <p className={styles.lead}>
              Each morning X Energy gives you a readiness score from 0 to 100, made up of three parts. If one of
              them held you back, the app names it: a short night, a raised heart rate or sleep debt.
            </p>
            <ul className={styles.parts}>
              {PARTS.map((p) => (
                <li key={p.name} className={styles.card}>
                  <span className={styles.weight}>{p.weight}%</span>
                  <h3>{p.name}</h3>
                  <p>{p.rule}</p>
                  <p className={styles.example}>{p.example}</p>
                </li>
              ))}
            </ul>
            <p className={styles.note}>
              The examples are from one real night, the one in the screenshots on this page. Together they give a
              readiness of <strong>{EXAMPLE.score}</strong>, with sleep debt named as the reason. If there is no
              heart-rate reading, the score uses the other two parts.
            </p>
          </div>
        </section>

        <section id="screens" className={styles.bandDark} aria-labelledby="screens-heading">
          <div className={styles.container}>
            <h2 id="screens-heading">The screens</h2>
            <ul className={styles.screens}>
              {ENERGY_SCREENS.map((s) => (
                <li key={s.id}>
                  <Image
                    src={s.file}
                    alt={`X Energy ${s.title} screen`}
                    width={480}
                    height={480}
                    unoptimized
                    loading="lazy"
                  />
                  <h3>{s.title}</h3>
                  <p>{s.text}</p>
                </li>
              ))}
            </ul>
          </div>
        </section>

        <section id="other-apps" className={styles.band} aria-labelledby="apps-heading">
          <div className={styles.container}>
            <h2 id="apps-heading">With the other X apps</h2>
            <p className={styles.lead}>X Energy works on its own. If you use other X apps, they can show its figures too.</p>
            <div className={styles.appsGrid}>
              <dl className={styles.apps}>
                <div>
                  <dt>Activity apps</dt>
                  <dd>
                    X Training, HybridX Race, X Run, X Trail, X Ride and X Workout save your Energy at the start and
                    end of each session, and that morning’s readiness.
                  </dd>
                </div>
                <div>
                  <dt>X Streak</dt>
                  <dd>Shows your Energy and readiness on its Your numbers page.</dd>
                </div>
                <div>
                  <dt>Hybrid Clock</dt>
                  <dd>
                    Shows Energy as a gauge at the bottom of the watch face. In the morning it also shows your
                    readiness, how long you slept and how far short of your sleep need you were.
                  </dd>
                </div>
                <div>
                  <dt>X Energy Glance</dt>
                  <dd>
                    A separate download that puts Energy on the glances screen. Until noon it adds how long you
                    slept and your readiness.
                  </dd>
                </div>
              </dl>
              <figure className={styles.clock}>
                <Image
                  src={ENERGY_CLOCK_SCREEN}
                  alt="Hybrid Clock in the morning: readiness 74, 6h32 asleep, 1h28 short, and the Energy gauge below"
                  width={480}
                  height={480}
                  unoptimized
                  loading="lazy"
                />
                <figcaption>Hybrid Clock in the morning: readiness 74, 6h 32m asleep, 1h 28m short of 8 hours.</figcaption>
              </figure>
            </div>
          </div>
        </section>

        <section id="good-to-know" className={styles.bandSoft} aria-labelledby="know-heading">
          <div className={styles.container}>
            <h2 id="know-heading">Good to know</h2>
            <dl className={styles.facts}>
              <div>
                <dt>The first three nights</dt>
                <dd>X Energy needs three nights to learn what is normal for you. Naps and rest are not shown until then.</dd>
              </div>
              <div>
                <dt>Battery</dt>
                <dd>
                  Expect about a week per charge, because it reads your heart rate all day. With Battery saver on,
                  it reads it one minute in five between 10:00 and 20:00 while you are moving.
                </dd>
              </div>
              <div>
                <dt>Taking the watch off</dt>
                <dd>Energy stays where it was while the watch is off your wrist or charging.</dd>
              </div>
              <div>
                <dt>Shift workers</dt>
                <dd>
                  Your main sleep has to include some time between midnight and 06:00. If you sleep only during the
                  day, it won’t be counted as a night.
                </dd>
              </div>
              <div>
                <dt>Lying still</dt>
                <dd>Lying awake without moving can be counted as sleep. X Energy does not show sleep stages.</dd>
              </div>
              <div>
                <dt>Check-ins</dt>
                <dd>Check-ins are optional and do not change your scores.</dd>
              </div>
              <div>
                <dt>Your data</dt>
                <dd>
                  Your sleep and Energy history stays on the watch. The Energy and readiness figures saved with a
                  session are part of that activity’s file, so they go wherever you sync it.
                </dd>
              </div>
              <div>
                <dt>How far to trust it</dt>
                <dd>
                  The Energy and readiness scores are HybridX’s own and have not been tested in a lab. Use them to
                  follow your own trend. {WELLNESS_NOTICE}
                </dd>
              </div>
            </dl>

            <h3 className={styles.refsHead}>Published methods it uses</h3>
            <ul className={styles.refs}>
              <li>
                Stillness as a sign of sleep: van Hees VT, et al.{' '}
                <a href="https://doi.org/10.1371/journal.pone.0142533" target="_blank" rel="noopener">
                  A novel, open access method to assess sleep duration using a wrist-worn accelerometer
                </a>
                . PLoS ONE 2015;10(11):e0142533.
              </li>
              <li>
                Sleep regularity: Phillips AJK, et al.{' '}
                <a href="https://doi.org/10.1038/s41598-017-03171-4" target="_blank" rel="noopener">
                  Irregular sleep/wake patterns are associated with poorer academic performance and delayed circadian
                  and sleep/wake timing
                </a>
                . Sci Rep 2017;7:3216.
              </li>
            </ul>
          </div>
        </section>

        <section className={styles.band} aria-labelledby="get-heading">
          <div className={`${styles.container} ${styles.get}`}>
            <div>
              <h2 id="get-heading">Get X Energy</h2>
              <p className={styles.lead}>
                Install it on your UNA Watch from the UNA app on your phone. The X Energy Glance is a separate
                listing and needs X Energy.
              </p>
            </div>
            <div className={styles.ctas}>
              <Link href="/una" className={styles.btnPrimary}>
                See all the X apps
              </Link>
              <a href={UNA_URL} className={styles.btnSecondary} target="_blank" rel="noopener">
                About UNA Watch <span aria-hidden="true">↗</span>
              </a>
            </div>
          </div>
        </section>
      </main>

      <footer className={styles.footer}>
        <div className={styles.container}>
          <p>{INDEPENDENCE_NOTICE}</p>
          <p>{WELLNESS_NOTICE}</p>
          <nav className={styles.footerNav} aria-label="Footer navigation">
            <Link href="/una">All X apps</Link>
            <Link href="/una/nerdy-bits">The nerdy bits</Link>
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
