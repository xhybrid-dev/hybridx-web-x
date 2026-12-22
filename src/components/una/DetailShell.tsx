import type { CSSProperties, ReactNode } from 'react';
import Image from 'next/image';
import Link from 'next/link';
import { HYBRIDX_URL, UNA_URL } from '@/components/una-app/Chrome';
import { anton, grotesk, inter, mono } from '@/components/una/fonts';
import ConsentSettingsButton from '@/components/consent/ConsentSettingsButton';
import { connections, NODES, SESSION_APPS, type NodeId } from '@/lib/una-ecosystem';
import { INDEPENDENCE_NOTICE, WATCH_RENDERS, type WatchFinish } from '@/lib/una-family';
import styles from './detail.module.css';

/** The frame of the pages one click below /una: a way back, the page's own links, and the notices. */
export default function DetailShell({
  sections,
  notices = [],
  colours,
  children,
}: {
  sections: { id: string; label: string }[];
  notices?: string[];
  colours?: { ground: string; line: string; ink: string; soft: string };
  children: ReactNode;
}) {
  const vars = colours
    ? ({ '--night': colours.ground, '--lime': colours.line, '--lime-ink': colours.ink, '--soft': colours.soft } as CSSProperties)
    : undefined;
  return (
    <div id="top" style={vars} className={`${styles.page} ${anton.variable} ${grotesk.variable} ${inter.variable} ${mono.variable}`}>
      <header className={styles.header}>
        <div className={`${styles.container} ${styles.headerInner}`}>
          <Link href="/una" className={styles.brand}>
            <Image src="/icon-logo.png" alt="HybridX" width={28} height={28} />
            <span>← All X apps</span>
          </Link>
          <nav className={styles.nav} aria-label="Page sections">
            {sections.map((s) => (
              <a key={s.id} href={`#${s.id}`}>
                {s.label}
              </a>
            ))}
          </nav>
          <a href={UNA_URL} className={styles.headerCta} target="_blank" rel="noopener">
            Get UNA Watch <span aria-hidden="true">↗</span>
          </a>
        </div>
      </header>

      <main id="main-content" tabIndex={-1}>
        {children}
      </main>

      <footer className={styles.footer}>
        <div className={styles.container}>
          <p>{INDEPENDENCE_NOTICE}</p>
          {notices.map((n) => (
            <p key={n}>{n}</p>
          ))}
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

export function WatchShot({ screen, alt, finish = 'black' }: { screen: string; alt: string; finish?: WatchFinish }) {
  return (
    <div className={styles.watch}>
      <Image src={screen} alt={alt} width={480} height={480} unoptimized loading="eager" className={styles.watchScreen} />
      <Image src={WATCH_RENDERS[finish]} alt="" fill sizes="300px" priority className={styles.watchRender} />
    </div>
  );
}

export function ScreenGrid({ name, screens }: { name: string; screens: { file: string; title: string; text: string }[] }) {
  return (
    <ul className={styles.screens}>
      {screens.map((s) => (
        <li key={s.file}>
          <Image src={s.file} alt={`${name} ${s.title} screen`} width={480} height={480} unoptimized loading="lazy" />
          <h3>{s.title}</h3>
          <p>{s.text}</p>
        </li>
      ))}
    </ul>
  );
}

const names = (apps: NodeId[]) =>
  apps.length === SESSION_APPS.length ? 'All six training apps' : apps.map((a) => NODES[a].name).join(', ');

/** What this app shares with the others and what it uses from them: the same links as the map on /una. */
export function WorksWith({ id }: { id: NodeId }) {
  const { sends, gets } = connections(id);
  return (
    <div className={styles.two}>
      {[
        { title: `${NODES[id].name} shares`, items: sends },
        { title: `${NODES[id].name} uses`, items: gets },
      ]
        .filter((c) => c.items.length > 0)
        .map((c) => (
          <div key={c.title} className={styles.card}>
            <h3>{c.title}</h3>
            <dl className={styles.worksWith}>
              {c.items.map((i) => (
                <div key={i.what}>
                  <dt>{i.what}</dt>
                  <dd>{names(i.apps)}</dd>
                </div>
              ))}
            </dl>
          </div>
        ))}
    </div>
  );
}

export function GetIt({ name, note }: { name: string; note?: string }) {
  return (
    <section className={styles.band} aria-labelledby="get-heading">
      <div className={`${styles.container} ${styles.get}`}>
        <div>
          <h2 id="get-heading">Get {name}</h2>
          <p className={styles.lead}>
            Install it on your UNA Watch from the UNA app on your phone. {note}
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
  );
}
