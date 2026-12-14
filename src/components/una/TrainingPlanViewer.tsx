'use client';

import { useEffect, useRef, useState, type KeyboardEvent, type MouseEvent } from 'react';
import { TRAINING_PLANS } from '@/lib/una-family';
import {
  PHASE_LABEL,
  PLAN_SCHEDULES,
  SLOT_DAYS,
  formatDuration,
  type Phase,
  type PlanId,
  type PlanSchedule,
  type PlanSession,
  type PlanWeek,
} from '@/lib/una-training-plans';
import styles from './TrainingPlanViewer.module.css';

/*
 * X Training's three plans, as the watch builds them, without the paces. Lives
 * on /training, under the three plan cards (moved off /una on 14 December 2026:
 * too much for the explorer; its Plans tab links here).
 *
 * A plan switch; a load and intensity chart whose columns pick a week; that
 * week's four sessions beside it on wide screens; and the whole plan as a
 * table (the chart's table view too). All three plans stay in the DOM,
 * `hidden` when not chosen, so every week is readable to crawlers.
 * `/training#weeks-<plan id>` opens on that plan.
 *
 * Colours: blue load and orange intensity pass the dataviz validator on white
 * (CVD ΔE 34, both ≥ 3:1). Phase bands are background, always named in the key.
 */

const LOAD = '#2346E8';
const INTENSITY = '#DE6F12';
const INK = '#0E1316';

const PHASE_FILL: Record<Phase, string> = {
  base: '#EEF2F3',
  baseline: '#EEF2F3',
  build: '#E1F0F2',
  cutback: '#F8F9FA',
  retest: '#F8F9FA',
  peak: '#FFF4C7',
  specific: '#FFF4C7',
  taper: '#FDEADB',
  race: '#FFE28A',
};

const SHORT_NAME: Record<PlanId, string> = {
  '10k': '10K',
  half: 'Half marathon',
  vo2max: 'VO2max block',
};

/** ←/→/Home/End across a row of buttons that share a roving tabindex. */
function rovingKeys(e: KeyboardEvent, idx: number, count: number, go: (next: number) => void) {
  let next = idx;
  if (e.key === 'ArrowRight') next = (idx + 1) % count;
  else if (e.key === 'ArrowLeft') next = (idx - 1 + count) % count;
  else if (e.key === 'Home') next = 0;
  else if (e.key === 'End') next = count - 1;
  else return;
  e.preventDefault();
  go(next);
}

const loadIndex = (plan: PlanSchedule, w: PlanWeek) => Math.round((100 * w.load) / plan.peakLoad);
const intensityIndex = (plan: PlanSchedule, w: PlanWeek) => Math.round((100 * w.intensity) / plan.peakIntensity);
const pct = (v: number) => `${Math.round(v * 100)}%`;

/** Keep "20 s", "6 × 20" and "2:15 jogs" together when a line wraps. */
const nb = (text: string) => text.replace(/(\d) (s|min|km|m|×|jogs)\b/g, '$1\u00a0$2').replace(/ × /g, '\u00a0×\u00a0');
const keySession = (w: PlanWeek) => w.sessions.find((s) => s.key);
const hasTest = (w: PlanWeek) => w.sessions.some((s) => s.kind === 'test');

/** "53 min", "≈ 40 min", "5 km". */
function sessionLength(s: PlanSession): string {
  if (s.kind === 'test') return s.title.startsWith('5K') ? '5 km' : '10 km';
  if (s.kind === 'race') return s.detail.split(',')[0];
  return `${s.approx ? '≈ ' : ''}${s.minutes} min`;
}

/* ── The whole viewer ───────────────────────────────────────────────────── */

const HASH = /^#weeks-(10k|half|vo2max)$/;

/** `scrollTargetId`: what a `#weeks-<plan>` link scrolls to (the section heading). */
export default function TrainingPlanViewer({ scrollTargetId }: { scrollTargetId?: string }) {
  const [planId, setPlanId] = useState<PlanId>('10k');
  const tabRefs = useRef<(HTMLButtonElement | null)[]>([]);
  const rootRef = useRef<HTMLDivElement | null>(null);
  const plans = TRAINING_PLANS;

  // `#weeks-half` and the like: open on that plan, and bring it into view (the
  // hidden panels cannot be the browser's own scroll target).
  useEffect(() => {
    const pick = () => {
      const m = HASH.exec(window.location.hash);
      if (!m) return;
      setPlanId(m[1] as PlanId);
      const target = (scrollTargetId && document.getElementById(scrollTargetId)) || rootRef.current;
      target?.scrollIntoView({ block: 'start' });
    };
    pick();
    window.addEventListener('hashchange', pick);
    return () => window.removeEventListener('hashchange', pick);
  }, [scrollTargetId]);

  return (
    <div ref={rootRef} className={styles.viewer}>
      <div className={styles.planTabs} role="tablist" aria-label="X Training plans">
        {plans.map((p, i) => {
          const sel = p.id === planId;
          return (
            <button
              key={p.id}
              ref={(el) => {
                tabRefs.current[i] = el;
              }}
              type="button"
              role="tab"
              id={`xt-plan-tab-${p.id}`}
              aria-selected={sel}
              aria-controls={`xt-plan-${p.id}`}
              tabIndex={sel ? 0 : -1}
              className={styles.planTab}
              data-selected={sel}
              onClick={() => setPlanId(p.id)}
              onKeyDown={(e) =>
                rovingKeys(e, i, plans.length, (n) => {
                  setPlanId(plans[n].id);
                  tabRefs.current[n]?.focus();
                })
              }
            >
              <strong>{SHORT_NAME[p.id]}</strong>
              <span>{PLAN_SCHEDULES[p.id].weeks.length} weeks</span>
            </button>
          );
        })}
      </div>

      {plans.map((p) => (
        <PlanView key={p.id} plan={PLAN_SCHEDULES[p.id]} active={p.id === planId} />
      ))}

      <p className={styles.setup}>
        Shown at Intermediate (running about 20–40 km a week) on four days. Choose your own 3 to 6 days and the
        watch places the sessions so two hard days never fall together; Beginner and Experienced scale the same
        weeks down and up. Every pace comes from your 5K, so it lives on the watch, not here.
      </p>
    </div>
  );
}

/* ── One plan ───────────────────────────────────────────────────────────── */

function PlanView({ plan, active }: { plan: PlanSchedule; active: boolean }) {
  const [week, setWeek] = useState(0);
  const weeks = plan.weeks;
  const w = weeks[week];

  return (
    <section
      id={`xt-plan-${plan.id}`}
      role="tabpanel"
      aria-labelledby={`xt-plan-tab-${plan.id}`}
      hidden={!active}
      className={styles.plan}
    >
      <div className={styles.split}>
        <LoadChart plan={plan} selected={week} onSelect={setWeek} />
        <WeekCard
          plan={plan}
          week={w}
          onStep={(d) => setWeek((i) => Math.min(weeks.length - 1, Math.max(0, i + d)))}
        />
      </div>

      <WholePlan plan={plan} name={SHORT_NAME[plan.id]} />
    </section>
  );
}

/* ── The load and intensity chart ───────────────────────────────────────── */

function LoadChart({
  plan,
  selected,
  onSelect,
}: {
  plan: PlanSchedule;
  selected: number;
  onSelect: (i: number) => void;
}) {
  const wrapRef = useRef<HTMLDivElement | null>(null);
  const weekRefs = useRef<(HTMLButtonElement | null)[]>([]);
  const [width, setWidth] = useState(600);
  const [hover, setHover] = useState<number | null>(null);

  useEffect(() => {
    const el = wrapRef.current;
    if (!el || typeof ResizeObserver === 'undefined') return;
    const ro = new ResizeObserver(([entry]) => {
      const cw = Math.round(entry.contentRect.width);
      if (cw > 0) setWidth(cw); // a hidden plan measures 0: keep the last width
    });
    ro.observe(el);
    return () => ro.disconnect();
  }, []);

  const weeks = plan.weeks;
  const n = weeks.length;
  const wide = width >= 520;
  const PAD_L = 30;
  const PAD_R = wide ? 76 : 8;
  const TOP = 24;
  const PLOT_H = wide ? 176 : 150;
  const H = TOP + PLOT_H + 4;
  const colW = (width - PAD_L - PAD_R) / n;
  const cx = (i: number) => PAD_L + colW * (i + 0.5);
  const y = (v: number) => TOP + PLOT_H * (1 - v / 100);

  const loads = weeks.map((w) => loadIndex(plan, w));
  const intensities = weeks.map((w) => intensityIndex(plan, w));
  const line = (vals: number[]) => vals.map((v, i) => `${i ? 'L' : 'M'}${cx(i).toFixed(1)},${y(v).toFixed(1)}`).join(' ');

  // Consecutive weeks of one phase share a band.
  const bands: { phase: Phase; from: number; to: number }[] = [];
  weeks.forEach((w, i) => {
    const last = bands[bands.length - 1];
    if (last && last.phase === w.phase) last.to = i;
    else bands.push({ phase: w.phase, from: i, to: i });
  });
  const phases = bands.map((b) => b.phase).filter((p, i, all) => all.indexOf(p) === i);

  // End labels: in ink, beside each line's last point, nudged apart if close.
  let yLoadEnd = y(loads[n - 1]);
  let yIntEnd = y(intensities[n - 1]);
  if (Math.abs(yLoadEnd - yIntEnd) < 16) {
    const mid = (yLoadEnd + yIntEnd) / 2;
    const up = yLoadEnd < yIntEnd ? -8 : 8;
    yLoadEnd = mid + up;
    yIntEnd = mid - up;
  }

  function weekAt(e: MouseEvent<SVGSVGElement>) {
    const box = e.currentTarget.getBoundingClientRect();
    const px = ((e.clientX - box.left) / box.width) * width;
    const i = Math.floor((px - PAD_L) / colW);
    return i >= 0 && i < n ? i : null;
  }

  const h = hover === null ? null : weeks[hover];
  const planName = SHORT_NAME[plan.id];

  return (
    <figure className={styles.figure}>
      <ul className={styles.legend} aria-label="Chart key">
        <li>
          <i className={styles.lineKey} style={{ background: LOAD }} /> Load <span>planned effort</span>
        </li>
        <li>
          <i className={styles.lineKey} style={{ background: INTENSITY }} /> Intensity <span>share faster than easy</span>
        </li>
        {weeks.some(hasTest) && (
          <li>
            <svg width="12" height="12" viewBox="0 0 12 12" aria-hidden="true">
              <rect x="2.5" y="2.5" width="7" height="7" transform="rotate(45 6 6)" fill={INK} />
            </svg>
            Time trial
          </li>
        )}
        {weeks.some((w) => w.hasRace) && (
          <li>
            <svg width="12" height="12" viewBox="0 0 12 12" aria-hidden="true">
              <path d="M3 1v10M3 1.5h7l-2 2.5 2 2.5H3" fill={INK} stroke={INK} strokeWidth="1.4" strokeLinejoin="round" />
            </svg>
            Race
          </li>
        )}
      </ul>

      <div ref={wrapRef} className={styles.plot}>
        <svg
          width={width}
          height={H}
          viewBox={`0 0 ${width} ${H}`}
          role="img"
          aria-label={`Load and intensity across the ${n} weeks of the ${planName} plan, each against its biggest week. ${chartSummary(plan)}`}
          onPointerMove={(e) => setHover(weekAt(e))}
          onPointerLeave={() => setHover(null)}
          onClick={(e) => {
            const i = weekAt(e);
            if (i !== null) onSelect(i);
          }}
        >
          {/* phase bands, with a 2px surface gap between them */}
          {bands.map((b) => {
            const x0 = PAD_L + colW * b.from + 1;
            const bw = colW * (b.to - b.from + 1) - 2;
            const label = PHASE_LABEL[b.phase];
            const fits = label.length * 6.4 + 8 <= bw;
            return (
              <g key={`${b.phase}-${b.from}`}>
                <rect x={x0} y={2} width={bw} height={TOP + PLOT_H - 2} rx={6} fill={PHASE_FILL[b.phase]} />
                {fits && (
                  <text x={x0 + bw / 2} y={16} textAnchor="middle" className={styles.bandLabel}>
                    {label}
                  </text>
                )}
              </g>
            );
          })}

          {/* recessive grid and ticks */}
          {[0, 50, 100].map((v) => (
            <g key={v}>
              <line x1={PAD_L} x2={width - PAD_R} y1={y(v)} y2={y(v)} className={v === 0 ? styles.base : styles.grid} />
              <text x={PAD_L - 6} y={y(v) + 4} textAnchor="end" className={styles.tick}>
                {v}
              </text>
            </g>
          ))}

          {/* hovered and selected columns */}
          {hover !== null && hover !== selected && (
            <rect x={PAD_L + colW * hover + 1} y={2} width={colW - 2} height={TOP + PLOT_H - 2} rx={6} className={styles.hoverCol} />
          )}
          <rect
            x={PAD_L + colW * selected + 1.5}
            y={2.5}
            width={colW - 3}
            height={TOP + PLOT_H - 3}
            rx={6}
            className={styles.selectedCol}
          />

          {/* test and race markers along the foot of the plot */}
          {weeks.map((w, i) =>
            w.hasRace ? (
              <path
                key={`m${i}`}
                d={`M${cx(i) - 3},${y(0) - 4}v-12M${cx(i) - 3},${y(0) - 15.5}h8l-2.4,3 2.4,3h-8`}
                fill={INK}
                stroke={INK}
                strokeWidth="1.5"
                strokeLinejoin="round"
              />
            ) : hasTest(w) ? (
              <rect key={`m${i}`} x={cx(i) - 4} y={y(0) - 14} width="8" height="8" transform={`rotate(45 ${cx(i)} ${y(0) - 10})`} fill={INK} />
            ) : null,
          )}

          <path d={line(intensities)} fill="none" stroke={INTENSITY} strokeWidth="2" strokeLinejoin="round" strokeLinecap="round" />
          <path d={line(loads)} fill="none" stroke={LOAD} strokeWidth="2" strokeLinejoin="round" strokeLinecap="round" />

          {weeks.map((_, i) => {
            const big = i === selected || i === hover;
            return (
              <g key={`d${i}`}>
                <circle cx={cx(i)} cy={y(intensities[i])} r={big ? 5.5 : 4} fill={INTENSITY} stroke="#fff" strokeWidth="2" />
                <circle cx={cx(i)} cy={y(loads[i])} r={big ? 5.5 : 4} fill={LOAD} stroke="#fff" strokeWidth="2" />
              </g>
            );
          })}

          {wide && (
            <>
              <text x={cx(n - 1) + 12} y={yLoadEnd + 4} className={styles.endLabel}>
                Load
              </text>
              <text x={cx(n - 1) + 12} y={yIntEnd + 4} className={styles.endLabel}>
                Intensity
              </text>
            </>
          )}
        </svg>

        {h && hover !== null ? (
          <div
            className={styles.tip}
            style={{ left: `${cx(hover)}px` }}
            data-side={hover >= n / 2 ? 'left' : 'right'}
            aria-hidden="true"
          >
            <b>
              Week {h.week} · {PHASE_LABEL[h.phase]}
            </b>
            <span>
              <i style={{ background: LOAD }} />
              <strong>{loadIndex(plan, h)}%</strong> load
            </span>
            <span>
              <i style={{ background: INTENSITY }} />
              <strong>{intensityIndex(plan, h)}%</strong> intensity ({pct(h.intensity)} faster than easy)
            </span>
            <span className={styles.tipMeta}>
              About {formatDuration(h.totalSec)} running · key: {keySession(h)?.title}
            </span>
            {h.hasRace && <span className={styles.tipMeta}>Race left out, so the taper shows</span>}
          </div>
        ) : null}
      </div>

      <div
        className={styles.weekRow}
        style={{ paddingLeft: PAD_L, paddingRight: PAD_R, gridTemplateColumns: `repeat(${n}, minmax(0, 1fr))` }}
        role="tablist"
        aria-label={`Weeks of the ${planName} plan`}
      >
        <span className={styles.weekAxis} aria-hidden="true">
          Wk
        </span>
        {weeks.map((w, i) => {
          const sel = i === selected;
          return (
            <button
              key={w.week}
              ref={(el) => {
                weekRefs.current[i] = el;
              }}
              type="button"
              role="tab"
              aria-selected={sel}
              aria-controls={`xt-week-${plan.id}`}
              aria-label={`Week ${w.week}, ${PHASE_LABEL[w.phase]}`}
              tabIndex={sel ? 0 : -1}
              className={styles.weekBtn}
              data-selected={sel}
              onClick={() => onSelect(i)}
              onKeyDown={(e) =>
                rovingKeys(e, i, n, (next) => {
                  onSelect(next);
                  weekRefs.current[next]?.focus();
                })
              }
            >
              {w.week}
            </button>
          );
        })}
      </div>

      <ul className={styles.phaseKey} aria-label="Phases">
        {phases.map((p) => (
          <li key={p}>
            <i style={{ background: PHASE_FILL[p] }} /> {PHASE_LABEL[p]}
          </li>
        ))}
      </ul>

      <figcaption className={styles.caption}>
        Both lines are against the plan’s biggest week (100). Load is each week’s planned minutes weighted by effort,
        the way X Streak weights heart-rate zones: easy ×2, threshold and half-marathon pace ×4, 10K pace and faster
        ×5. Intensity is the share of the week’s running that is faster than easy.
        {weeks.some((w) => w.hasRace) ? ' Race week leaves the race out, so the taper shows.' : ''} Tap a week to see
        its sessions.
      </figcaption>
    </figure>
  );
}

/** One sentence for screen readers: where load peaks and where it eases. */
function chartSummary(plan: PlanSchedule): string {
  const weeks = plan.weeks;
  const peakLoad = weeks.find((w) => w.load === plan.peakLoad)!;
  const peakInt = weeks.find((w) => w.intensity === plan.peakIntensity)!;
  const eased = weeks.filter((w) => w.phase === 'cutback' || w.phase === 'taper').map((w) => w.week);
  return (
    `Load peaks in week ${peakLoad.week} (${PHASE_LABEL[peakLoad.phase].toLowerCase()}); intensity peaks in week ` +
    `${peakInt.week}. ${eased.length ? `Weeks ${eased.join(', ')} ease off.` : ''} The table below lists every week.`
  );
}

/* ── One week's sessions ────────────────────────────────────────────────── */

function WeekCard({ plan, week, onStep }: { plan: PlanSchedule; week: PlanWeek; onStep: (d: number) => void }) {
  const n = plan.weeks.length;
  const alt = week.week === 1 ? plan.altFirst : null;
  return (
    <div id={`xt-week-${plan.id}`} role="tabpanel" aria-label={`Week ${week.week} sessions`} className={styles.week}>
      <div className={styles.weekHead}>
        <div>
          <p className={styles.weekTitle}>
            Week {week.week} <span>of {n}</span>
            <em data-phase={week.phase}>{PHASE_LABEL[week.phase]}</em>
          </p>
          <p className={styles.weekStats}>
            About {formatDuration(week.totalSec)} running · {Math.round(week.qualitySec / 60)} min faster than easy
          </p>
        </div>
        <div className={styles.stepper}>
          <button type="button" onClick={() => onStep(-1)} disabled={week.week === 1} aria-label="Previous week">
            ‹
          </button>
          <button type="button" onClick={() => onStep(1)} disabled={week.week === n} aria-label="Next week">
            ›
          </button>
        </div>
      </div>

      <ol className={styles.sessions}>
        {week.sessions.map((s, i) => (
          <li key={`${s.code}-${i}`} className={styles.session} data-kind={s.kind}>
            <span className={styles.day}>{SLOT_DAYS[i]}</span>
            <div className={styles.what}>
              <p className={styles.sessionTitle}>
                {s.title}
                {s.key && (
                  <span className={styles.keyBadge} title="The week's key session">
                    ★ Key
                  </span>
                )}
              </p>
              <p className={styles.sessionDetail}>{nb(s.detail)}</p>
              {s.wrap && <p className={styles.sessionWrap}>{nb(s.wrap)}</p>}
            </div>
            <span className={styles.len}>{sessionLength(s)}</span>
          </li>
        ))}
      </ol>

      {alt && (
        <p className={styles.alt}>
          <strong>{alt.when},</strong> week 1 is instead:{' '}
          {nb(alt.week.sessions.map((s) => (s.kind === 'test' ? s.title : `${s.title} (${s.detail})`)).join(' · '))}.
        </p>
      )}
    </div>
  );
}

/* ── The whole plan, as a table (also the chart's table view) ──────────── */

function WholePlan({ plan, name }: { plan: PlanSchedule; name: string }) {
  return (
    <details className={styles.whole}>
      <summary>The whole {name} plan, week by week</summary>
      <div className={styles.tableWrap}>
        <table className={styles.table}>
          <caption className={styles.srOnly}>
            Every week of the {name} plan at Intermediate on four days, with load and intensity against the biggest week
          </caption>
          <thead>
            <tr>
              <th scope="col">Week</th>
              {SLOT_DAYS.map((d) => (
                <th key={d} scope="col">
                  {d}
                </th>
              ))}
              <th scope="col" className={styles.num}>
                Load
              </th>
              <th scope="col" className={styles.num}>
                Intensity
              </th>
            </tr>
          </thead>
          <tbody>
            {plan.weeks.map((w) => (
              <tr key={w.week} data-phase={w.phase}>
                <th scope="row">
                  {w.week}
                  <span>{PHASE_LABEL[w.phase]}</span>
                </th>
                {w.sessions.map((s, i) => (
                  <td key={`${s.code}-${i}`} data-key={s.key}>
                    <strong>
                      {s.key && <span aria-label="Key session">★ </span>}
                      {s.title}
                    </strong>
                    <span>{nb(s.detail)}</span>
                  </td>
                ))}
                <td className={styles.num}>{loadIndex(plan, w)}</td>
                <td className={styles.num}>{intensityIndex(plan, w)}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      <p className={styles.tableNote}>
        ★ marks the key session: the one the watch keeps if you run three days a week, and gives priority if you
        miss a session. Quality sessions add a 15 min warm-up and a 10 min cool-down.
      </p>
    </details>
  );
}
