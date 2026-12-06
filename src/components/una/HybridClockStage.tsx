'use client';

import { useCallback, useEffect, useRef, useState } from 'react';
import Image from 'next/image';
import {
  APP_BY_SLUG,
  HYBRID_CLOCK,
  WATCH_RENDERS,
  type FacePart,
  type FaceSource,
} from '@/lib/una-family';
import styles from './HybridClockStage.module.css';

/*
 * Hybrid Clock on /una: the face in the middle of the family. The apps that
 * feed it sit round the watch, wired in; pick a moment and the wires that
 * made the face say it light up. Pick a part of the face and it is ringed.
 *
 * Every moment and part stays in the DOM (hidden, not unmounted) so the copy
 * is there to read and to crawl. The moments step through on their own while
 * the band is on screen, until the visitor touches anything or presses Pause;
 * never with reduced motion.
 */

const { moments: MOMENTS, parts: PARTS } = HYBRID_CLOCK;

const NODE_META: Record<FaceSource, { name: string; role: string; x: number; y: number }> = {
  streak: { name: 'X Streak', role: 'adds it all up', x: 14, y: 17 },
  training: { name: 'X Training', role: 'today’s plan', x: 86, y: 17 },
  run: { name: 'X Run', role: 'VO2max estimate', x: 86, y: 90 },
  recorders: { name: 'Your sessions', role: 'from any X app', x: 14, y: 90 },
};

const NODE_ORDER: FaceSource[] = ['streak', 'training', 'recorders', 'run'];
const RECORDER_ICONS = (['race', 'trail', 'ride', 'workout'] as const).map((s) => APP_BY_SLUG[s].icon);

/* The face's centre in the SVG's 100 x 105 box (the stage's own aspect). */
const FACE = { x: 50, y: 53 };

type Wire = { id: string; from: FaceSource; to: FaceSource | 'face'; d: string };

function curve(x1: number, y1: number, x2: number, y2: number): string {
  const mx = (x1 + x2) / 2;
  return `M${x1} ${y1} C${mx} ${y1}, ${mx} ${y2}, ${x2} ${y2}`;
}

const WIRES: Wire[] = [
  { id: 'recorders-streak', from: 'recorders', to: 'streak', d: `M8 86 C2 62, 2 44, 8 21` },
  ...NODE_ORDER.map((s) => ({
    id: `${s}-face`,
    from: s,
    to: 'face' as const,
    d: curve(NODE_META[s].x, NODE_META[s].y + (NODE_META[s].y < 50 ? 9 : -5), FACE.x, FACE.y),
  })),
];

function litWires(sources: FaceSource[]): Set<string> {
  const lit = new Set<string>();
  for (const s of sources) lit.add(`${s}-face`);
  if (sources.includes('recorders') && sources.includes('streak')) lit.add('recorders-streak');
  return lit;
}

const sourceNames = (sources: FaceSource[]) =>
  sources.map((s) => NODE_META[s].name).join(' + ') || 'Nothing: the face is quiet';

const AUTOPLAY_MS = 4200;

export default function HybridClockStage() {
  const [momentIdx, setMomentIdx] = useState(0);
  const [partId, setPartId] = useState<FacePart['id'] | null>(null);
  const [autoplay, setAutoplay] = useState(false);
  const [userDriven, setUserDriven] = useState(false);
  const rootRef = useRef<HTMLDivElement>(null);

  // Autoplay only where motion is welcome, and only while the stage is on screen.
  useEffect(() => {
    if (userDriven) return;
    const el = rootRef.current;
    if (!el || typeof window === 'undefined') return;
    if (window.matchMedia?.('(prefers-reduced-motion: reduce)').matches) return;
    if (typeof IntersectionObserver === 'undefined') return;
    const io = new IntersectionObserver(([entry]) => setAutoplay(entry.isIntersecting), { threshold: 0.35 });
    io.observe(el);
    return () => io.disconnect();
  }, [userDriven]);

  useEffect(() => {
    if (!autoplay || userDriven) return;
    const t = window.setInterval(() => setMomentIdx((i) => (i + 1) % MOMENTS.length), AUTOPLAY_MS);
    return () => window.clearInterval(t);
  }, [autoplay, userDriven]);

  const takeOver = useCallback(() => {
    setUserDriven(true);
    setAutoplay(false);
  }, []);

  const moment = MOMENTS[momentIdx];
  const part = PARTS.find((p) => p.id === partId) ?? null;
  const activeSources = part ? part.sources : moment.sources;
  const lit = litWires(activeSources);
  const playing = autoplay && !userDriven;

  return (
    <div ref={rootRef} className={styles.root}>
      <div className={styles.stageCol}>
        <div className={styles.stage} data-night={moment.id === 'night'}>
          <svg className={styles.wires} viewBox="0 0 100 105" aria-hidden="true">
            <defs>
              <radialGradient id="hc-glow" cx="50%" cy="50%" r="50%">
                <stop offset="0%" stopColor="#FADB5C" stopOpacity="0.28" />
                <stop offset="60%" stopColor="#FADB5C" stopOpacity="0.05" />
                <stop offset="100%" stopColor="#FADB5C" stopOpacity="0" />
              </radialGradient>
            </defs>
            <circle cx={FACE.x} cy={FACE.y} r="38" fill="url(#hc-glow)" className={styles.glow} />
            {/* The rim, writ large: seven days round the stage, Monday at twelve. */}
            {Array.from({ length: 7 }, (_, i) => {
              const r = 44;
              const gap = 3;
              const a0 = ((i * 360) / 7 + gap / 2 - 90) * (Math.PI / 180);
              const a1 = (((i + 1) * 360) / 7 - gap / 2 - 90) * (Math.PI / 180);
              const p0 = [FACE.x + r * Math.cos(a0), FACE.y + r * Math.sin(a0)];
              const p1 = [FACE.x + r * Math.cos(a1), FACE.y + r * Math.sin(a1)];
              return (
                <path
                  key={i}
                  d={`M${p0[0].toFixed(2)} ${p0[1].toFixed(2)} A${r} ${r} 0 0 1 ${p1[0].toFixed(2)} ${p1[1].toFixed(2)}`}
                  className={styles.dayArc}
                  style={{ animationDelay: `${i * 90}ms` }}
                />
              );
            })}
            {WIRES.map((w) => (
              <g key={w.id} data-lit={lit.has(w.id)} className={styles.wire}>
                <path d={w.d} className={styles.wireBase} />
                <path d={w.d} className={styles.wireFlow} />
              </g>
            ))}
          </svg>

          <div className={styles.watch}>
            <div className={styles.faceLayer}>
              {MOMENTS.map((m, i) => (
                <Image
                  key={m.id}
                  src={m.file}
                  alt={
                    m.word
                      ? `Hybrid Clock saying ${m.word}, ${m.line}`
                      : 'Hybrid Clock at night: dimmer, and no headline'
                  }
                  width={480}
                  height={480}
                  unoptimized
                  loading={i === 0 ? 'eager' : 'lazy'}
                  className={styles.faceImg}
                  data-active={i === momentIdx}
                  aria-hidden={i !== momentIdx}
                />
              ))}
              <span key={moment.id} className={styles.sweep} aria-hidden="true" />
              {part && <span className={styles.hotspot} data-part={part.id} aria-hidden="true" />}
            </div>
            <Image
              src={WATCH_RENDERS.black}
              alt=""
              fill
              sizes="(max-width: 640px) 46vw, 280px"
              className={styles.watchRender}
            />
          </div>

          {NODE_ORDER.map((s) => {
            const meta = NODE_META[s];
            const on = activeSources.includes(s);
            return (
              <div
                key={s}
                className={styles.node}
                data-on={on}
                data-side={meta.x < 50 ? 'left' : 'right'}
                style={{ left: `${meta.x}%`, top: `${(meta.y / 105) * 100}%` }}
              >
                <span className={styles.nodeIcons}>
                  {s === 'recorders' ? (
                    RECORDER_ICONS.map((src) => (
                      <Image key={src} src={src} alt="" width={22} height={22} unoptimized className={styles.miniIcon} />
                    ))
                  ) : (
                    <Image src={APP_BY_SLUG[s].icon} alt="" width={30} height={30} unoptimized className={styles.nodeIcon} />
                  )}
                </span>
                <span className={styles.nodeText}>
                  <strong>{meta.name}</strong>
                  <span>{meta.role}</span>
                </span>
              </div>
            );
          })}
        </div>

        <p className={styles.feedLine}>
          <span className={styles.feedLabel}>{part ? 'This part reads' : 'Said because of'}</span>{' '}
          <span className={styles.feedNames}>{sourceNames(activeSources)}</span>
        </p>
      </div>

      <div className={styles.panel}>
        <div className={styles.panelHead}>
          <h3 className={styles.panelTitle}>The voice</h3>
          <p className={styles.panelLead}>One word at most, from the first rule that fires. Pick a moment.</p>
          {!userDriven && (
            <button
              type="button"
              className={styles.playBtn}
              onClick={() => {
                if (playing) takeOver();
                else setAutoplay(true);
              }}
              aria-label={playing ? 'Pause the moments' : 'Play the moments'}
            >
              {playing ? 'Pause' : 'Play'}
            </button>
          )}
        </div>

        <div className={styles.moments} role="group" aria-label="Moments on Hybrid Clock">
          {MOMENTS.map((m, i) => {
            const selected = i === momentIdx;
            return (
              <button
                key={m.id}
                type="button"
                className={styles.moment}
                data-selected={selected}
                aria-pressed={selected}
                onClick={() => {
                  takeOver();
                  setPartId(null);
                  setMomentIdx(i);
                }}
              >
                <span
                  className={m.word ? styles.momentWord : `${styles.momentWord} ${styles.momentQuiet}`}
                  style={{ color: m.colour }}
                >
                  {m.word || 'Quiet'}
                </span>
                <span className={styles.momentLabel}>{m.label}</span>
                {selected && playing && <span className={styles.timer} aria-hidden="true" />}
              </button>
            );
          })}
        </div>

        <div className={styles.whyBox} aria-live={userDriven ? 'polite' : 'off'}>
          {MOMENTS.map((m, i) => (
            <div key={m.id} hidden={i !== momentIdx}>
              <p className={styles.whyMeta}>
                {m.word ? (
                  <>
                    <span style={{ color: m.colour }} className={styles.whyWord}>
                      {m.word}
                    </span>{' '}
                    <span className={styles.whyLine}>{m.line}</span>
                  </>
                ) : (
                  <span className={styles.whyLine}>22:00 to 06:00</span>
                )}
              </p>
              <p className={styles.whyText}>{m.why}</p>
              <ul className={styles.chips} aria-label="Where it comes from">
                {m.sources.length === 0 ? (
                  <li className={styles.chip}>Your watch’s clock</li>
                ) : (
                  m.sources.map((s) => (
                    <li key={s} className={styles.chip}>
                      {NODE_META[s].name}
                    </li>
                  ))
                )}
              </ul>
            </div>
          ))}
        </div>
      </div>

      <div className={styles.anatomy}>
        <h3 className={styles.anatomyTitle}>Read the face</h3>
        <div className={styles.parts} role="group" aria-label="Parts of Hybrid Clock">
          {PARTS.map((p, i) => {
            const selected = p.id === partId;
            return (
              <button
                key={p.id}
                type="button"
                className={styles.part}
                data-selected={selected}
                aria-pressed={selected}
                onClick={() => {
                  takeOver();
                  setPartId(selected ? null : p.id);
                }}
              >
                <span className={styles.partNum}>{String(i + 1).padStart(2, '0')}</span>
                <span className={styles.partTitle}>{p.title}</span>
                <span className={styles.partFrom}>{sourceNames(p.sources)}</span>
              </button>
            );
          })}
        </div>
        <div className={styles.partDetail} aria-live={userDriven ? 'polite' : 'off'}>
          {PARTS.map((p) => (
            <p key={p.id} hidden={p.id !== partId}>
              <strong>{p.title}.</strong> {p.detail}
            </p>
          ))}
          <p hidden={partId !== null} className={styles.partHint}>
            Pick a part and it is ringed on the face, with the apps that feed it.
          </p>
        </div>
      </div>
    </div>
  );
}
