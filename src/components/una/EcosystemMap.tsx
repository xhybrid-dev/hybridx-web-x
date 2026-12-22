'use client';

import { useCallback, useEffect, useState } from 'react';
import Image from 'next/image';
import Link from 'next/link';
import { ALL_NODES, connectedTo, connections, GROUPS, NODES, SESSION_APPS, type Connection, type NodeId } from '@/lib/una-ecosystem';
import { FAMILY_SECTION_IDS, isFamilyHash, nodeFromHash } from './family-hash';
import styles from './EcosystemMap.module.css';

/*
 * The map on /una: every app in its group, and for the one chosen, what it
 * sends to the others and what it gets from them. Apps it shares with stay
 * lit. Anything more about an app is on its own page, one click away.
 *
 * Every panel stays in the DOM (hidden, not unmounted), so the copy and the
 * links are there to read and to crawl. Old /una#<app> links select that app.
 */
export default function EcosystemMap() {
  const [selected, setSelected] = useState<NodeId>('streak');
  const linked = connectedTo(selected);

  const select = useCallback((id: NodeId) => {
    setSelected(id);
    try {
      window.history.replaceState(null, '', `#${id}`);
    } catch {
      /* the hash is a nicety; choosing an app works without it */
    }
  }, []);

  useEffect(() => {
    const sync = () => {
      const id = nodeFromHash(window.location.hash);
      if (id) setSelected(id);
      if (isFamilyHash(window.location.hash)) document.getElementById('family')?.scrollIntoView({ block: 'start' });
    };
    sync();
    window.addEventListener('hashchange', sync);
    return () => window.removeEventListener('hashchange', sync);
  }, []);

  return (
    <div className={styles.root}>
      <div className={styles.anchors} aria-hidden="true">
        {[...ALL_NODES, ...FAMILY_SECTION_IDS].map((id) => (
          <span key={id} id={id} />
        ))}
      </div>

      <div className={styles.map}>
        {GROUPS.map((g) => (
          <div key={g.id} className={styles.group} data-group={g.id} role="group" aria-labelledby={`group-${g.id}`}>
            <h3 id={`group-${g.id}`} className={styles.groupTitle}>
              {g.title}
            </h3>
            <div className={styles.nodes}>
              {g.nodes.map((id) => {
                const n = NODES[id];
                const state = id === selected ? 'selected' : linked.has(id) ? 'linked' : 'other';
                return (
                  <button
                    key={id}
                    type="button"
                    className={styles.node}
                    data-state={state}
                    aria-pressed={id === selected}
                    aria-controls={`map-panel-${id}`}
                    onClick={() => select(id)}
                  >
                    <Image src={n.icon} alt="" width={44} height={44} unoptimized loading="eager" className={styles.icon} />
                    <strong>{n.name}</strong>
                    <span>{n.short}</span>
                  </button>
                );
              })}
            </div>
          </div>
        ))}
      </div>

      <div className={styles.panels}>
        {ALL_NODES.map((id) => {
          const n = NODES[id];
          const { sends, gets } = connections(id);
          return (
            <section key={id} id={`map-panel-${id}`} className={styles.panel} hidden={id !== selected} aria-label={n.name}>
              <div className={styles.about}>
                <div className={styles.aboutHead}>
                  <Image src={n.icon} alt="" width={48} height={48} unoptimized loading="lazy" className={styles.icon} />
                  <h3>{n.name}</h3>
                </div>
                <p>{n.what}</p>
                <Link href={n.href} className={styles.more}>
                  More about {n.name} <span aria-hidden="true">→</span>
                </Link>
              </div>
              {sends.length > 0 && <Shares title="It shares" direction="with" items={sends} />}
              {gets.length > 0 && <Shares title="It uses" direction="from" items={gets} />}
            </section>
          );
        })}
      </div>
    </div>
  );
}

const isAllSessions = (apps: NodeId[]) => apps.length === SESSION_APPS.length && SESSION_APPS.every((a) => apps.includes(a));

function Shares({ title, direction, items }: { title: string; direction: 'with' | 'from'; items: Connection[] }) {
  return (
    <div className={styles.shares}>
      <h4>{title}</h4>
      <ul>
        {items.map((c) => (
          <li key={c.what}>
            <span className={styles.shareWhat}>{c.what}</span>
            <span className={styles.shareApps}>
              <span className={styles.shareIcons} aria-hidden="true">
                {c.apps.map((a) => (
                  <Image key={a} src={NODES[a].icon} alt="" width={20} height={20} unoptimized loading="lazy" />
                ))}
              </span>
              {direction} {isAllSessions(c.apps) ? 'all six training apps' : c.apps.map((a) => NODES[a].name).join(', ')}
            </span>
          </li>
        ))}
      </ul>
    </div>
  );
}
