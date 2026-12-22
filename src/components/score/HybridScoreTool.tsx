'use client';

import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import Link from 'next/link';
import { useMagnetCapture } from '@/hooks/use-magnet-capture';
import { trackEvent } from '@/lib/analytics';
import { withTracking } from '@/lib/app-links';
import { MarketingOptIn } from '@/components/MarketingOptIn';
import {
  ARCHETYPE_FOCUS,
  AXES,
  AXIS_META,
  KG_PER_LB,
  WEIGHTS,
  formatTime,
  invalid,
  isTimeAxis,
  parseScoreInput,
  scoreHybrid,
  scoreQuery,
  tierLabel,
  type Axis,
  type Erg,
  type Gender,
  type ScoreInput,
  type ScoreResult,
  type Unit,
} from '@/lib/calculators/hybrid-score';
import SpiderChart from './SpiderChart';
import { shareOrDownloadStoryCard } from './story-card';

/**
 * The Hybrid Score tool (/score): input, then the score and archetype with the
 * rest blurred behind the email, then the full report. The scoring is in
 * src/lib/calculators/hybrid-score.ts; the email goes through the
 * `hybrid_score` magnet, whose link reopens the report (`view=report`).
 */

type TimeBox = { m: string; s: string };
interface Fields {
  gender: Gender;
  unit: Unit;
  erg: Erg;
  bw: string;
  times: Record<'aerobicRunning' | 'speedVo2' | 'cardiacErg', TimeBox>;
  sq: string;
  dl: string;
  pu: string;
  skip: Axis | '';
}

const EMPTY: Fields = {
  gender: 'male',
  unit: 'kg',
  erg: 'row',
  bw: '',
  times: { aerobicRunning: { m: '', s: '' }, speedVo2: { m: '', s: '' }, cardiacErg: { m: '', s: '' } },
  sq: '',
  dl: '',
  pu: '',
  skip: '',
};

const UNLOCK_KEY = 'hx-score-unlocked';

const PLACEHOLDER: Record<Axis, string> = {
  aerobicRunning: '24:30',
  speedVo2: '4:15',
  cardiacErg: '7:45',
  lowerStrength: '110',
  posteriorStrength: '140',
  muscularEndurance: '30',
};
const ERG_PLACEHOLDER: Record<Erg, string> = { row: '7:45', ski: '4:05' };

const num = (s: string) => (s.trim() === '' ? null : Number(s));

function toInput(f: Fields): { input: ScoreInput | null; error: string | null } {
  const values = {} as Record<Axis, number | null>;
  for (const axis of AXES) {
    if (axis === f.skip) {
      values[axis] = null;
      continue;
    }
    if (isTimeAxis(axis)) {
      const t = f.times[axis as keyof Fields['times']];
      if (t.m === '' && t.s === '') return { input: null, error: `Enter your ${AXIS_META[axis].test} time, or mark it Not tested.` };
      const s = t.s === '' ? 0 : Number(t.s);
      if (s > 59) return { input: null, error: `Seconds go up to 59: check your ${AXIS_META[axis].test} time.` };
      values[axis] = Number(t.m || 0) * 60 + s;
    } else {
      const raw = axis === 'lowerStrength' ? f.sq : axis === 'posteriorStrength' ? f.dl : f.pu;
      const n = num(raw);
      if (n === null || !Number.isFinite(n)) return { input: null, error: `Enter your ${AXIS_META[axis].test.toLowerCase()}, or mark it Not tested.` };
      values[axis] = n;
    }
  }
  const bw = num(f.bw);
  if (bw === null || !Number.isFinite(bw)) return { input: null, error: 'Enter your bodyweight: the lifts are scored against it.' };
  const input: ScoreInput = { gender: f.gender, unit: f.unit, erg: f.erg, bodyweight: bw, values };
  const why = invalid(input);
  return why ? { input: null, error: why } : { input, error: null };
}

function fromInput(input: ScoreInput): Fields {
  const box = (n: number | null): TimeBox => {
    if (n === null) return { m: '', s: '' };
    const [m, s] = formatTime(n).split(':');
    return { m, s };
  };
  const str = (n: number | null) => (n === null ? '' : String(n));
  return {
    gender: input.gender,
    unit: input.unit,
    erg: input.erg,
    bw: String(input.bodyweight),
    times: {
      aerobicRunning: box(input.values.aerobicRunning),
      speedVo2: box(input.values.speedVo2),
      cardiacErg: box(input.values.cardiacErg),
    },
    sq: str(input.values.lowerStrength),
    dl: str(input.values.posteriorStrength),
    pu: str(input.values.muscularEndurance),
    skip: (AXES.find((a) => input.values[a] === null) ?? '') as Axis | '',
  };
}

export default function HybridScoreTool() {
  const [f, setF] = useState<Fields>(EMPTY);
  const [step, setStep] = useState<'input' | 'report'>('input');
  const [unlocked, setUnlocked] = useState(false);
  const [error, setError] = useState('');
  const [input, setInput] = useState<ScoreInput | null>(null);
  const topRef = useRef<HTMLDivElement>(null);

  // Reopen from the URL (the emailed link, or a refresh).
  useEffect(() => {
    const q = new URLSearchParams(window.location.search);
    const fromUrl = parseScoreInput((k) => q.get(k));
    if (fromUrl) {
      setF(fromInput(fromUrl));
      setInput(fromUrl);
      setStep('report');
      if (q.get('view') === 'report') {
        setUnlocked(true);
        try {
          localStorage.setItem(UNLOCK_KEY, '1');
        } catch {}
      }
    }
    try {
      if (localStorage.getItem(UNLOCK_KEY) === '1') setUnlocked(true);
    } catch {}
  }, []);

  const result = useMemo(() => (input ? scoreHybrid(input) : null), [input]);

  const calculate = (e: React.FormEvent) => {
    e.preventDefault();
    const { input: next, error: why } = toInput(f);
    if (!next) {
      setError(why ?? 'Check your numbers.');
      return;
    }
    setError('');
    setInput(next);
    setStep('report');
    window.history.replaceState(null, '', `?${withTracking(scoreQuery(next), window.location.search)}`);
    const r = scoreHybrid(next);
    trackEvent('hybrid_score_scored', { archetype: r.archetype, score: r.overall, gender: next.gender, skipped: r.skipped ?? 'none' });
    requestAnimationFrame(() => topRef.current?.scrollIntoView({ behavior: 'smooth', block: 'start' }));
  };

  const edit = () => {
    setStep('input');
    requestAnimationFrame(() => topRef.current?.scrollIntoView({ behavior: 'smooth', block: 'start' }));
  };

  const unlock = useCallback(() => {
    setUnlocked(true);
    try {
      localStorage.setItem(UNLOCK_KEY, '1');
    } catch {}
  }, []);

  return (
    <div ref={topRef} className="scroll-mt-4">
      {step === 'input' || !result || !input ? (
        <BenchmarkForm f={f} setF={setF} error={error} onSubmit={calculate} />
      ) : (
        <Report input={input} result={result} unlocked={unlocked} onUnlock={unlock} onEdit={edit} />
      )}
    </div>
  );
}

/* ── Step 1: the form ───────────────────────────────────────────────────── */

const field =
  'h-12 w-full rounded-lg border border-[#2A2A2A] bg-[#111111] px-3 font-body text-base text-white placeholder:text-[#6b6b6b] focus:border-[#fadb5c] focus:outline-none focus:ring-1 focus:ring-[#fadb5c] disabled:opacity-40';

function Toggle<T extends string>({
  label,
  value,
  options,
  onChange,
}: {
  label: string;
  value: T;
  options: readonly { value: T; label: string }[];
  onChange: (v: T) => void;
}) {
  return (
    <div role="group" aria-label={label} className="grid grid-flow-col gap-1 rounded-lg border border-[#2A2A2A] bg-[#111111] p-1">
      {options.map((o) => (
        <button
          key={o.value}
          type="button"
          aria-pressed={value === o.value}
          onClick={() => onChange(o.value)}
          className={`h-10 rounded-md px-3 font-headline text-sm font-bold transition-colors ${
            value === o.value ? 'bg-[#fadb5c] text-[#111111]' : 'text-[#A3A3A3] hover:text-white'
          }`}
        >
          {o.label}
        </button>
      ))}
    </div>
  );
}

function BenchmarkForm({
  f,
  setF,
  error,
  onSubmit,
}: {
  f: Fields;
  setF: React.Dispatch<React.SetStateAction<Fields>>;
  error: string;
  onSubmit: (e: React.FormEvent) => void;
}) {
  const setUnit = (unit: Unit) => {
    if (unit === f.unit) return;
    const factor = unit === 'lbs' ? 1 / KG_PER_LB : KG_PER_LB;
    const conv = (s: string) => {
      const n = num(s);
      return n === null || !Number.isFinite(n) || n <= 0 ? s : String(Math.round(n * factor * 2) / 2);
    };
    setF((x) => ({ ...x, unit, bw: conv(x.bw), sq: conv(x.sq), dl: conv(x.dl) }));
  };

  const setTime = (axis: keyof Fields['times'], part: 'm' | 's', v: string) =>
    setF((x) => ({ ...x, times: { ...x.times, [axis]: { ...x.times[axis], [part]: v.replace(/\D/g, '').slice(0, 2) } } }));

  const ratio = (s: string) => {
    const bw = num(f.bw);
    const n = num(s);
    return bw && n && bw > 0 && n > 0 ? `${(n / bw).toFixed(2)} × bodyweight` : null;
  };

  const metric = (axis: Axis, title: string, children: (disabled: boolean) => React.ReactNode, hint?: React.ReactNode) => {
    const skipped = f.skip === axis;
    const canSkip = f.skip === '' || skipped;
    return (
      <div key={axis} role="group" aria-labelledby={`hs-${axis}`} className="rounded-xl border border-[#2A2A2A] bg-[#1A1A1A] p-4">
        <div className="mb-3 flex items-start justify-between gap-3">
          <p id={`hs-${axis}`}>
            <span className="block font-headline text-xs font-bold uppercase tracking-widest text-[#A3A3A3]">{AXIS_META[axis].name}</span>
            <span className="mt-0.5 block font-headline text-base font-bold text-white">{title}</span>
          </p>
          <button
            type="button"
            aria-pressed={skipped}
            disabled={!canSkip}
            onClick={() => setF((x) => ({ ...x, skip: skipped ? '' : axis }))}
            title={canSkip ? undefined : 'You can leave out one benchmark'}
            className={`shrink-0 rounded-md border px-2.5 py-1.5 font-body text-xs font-semibold transition-colors disabled:cursor-not-allowed disabled:opacity-30 ${
              skipped ? 'border-[#fadb5c] bg-[#fadb5c]/15 text-[#fadb5c]' : 'border-[#2A2A2A] text-[#A3A3A3] hover:text-white'
            }`}
          >
            Not tested
          </button>
        </div>
        {children(skipped)}
        {hint && !skipped ? <p className="mt-2 font-body text-xs text-[#A3A3A3]">{hint}</p> : null}
      </div>
    );
  };

  const time = (axis: keyof Fields['times'], placeholder: string) => (disabled: boolean) => {
    const [pm, ps] = placeholder.split(':');
    const t = f.times[axis];
    const badSeconds = t.s !== '' && Number(t.s) > 59;
    return (
      <>
        <div className="flex items-center gap-2">
          <label className="flex-1">
            <span className="sr-only">{AXIS_META[axis].test}: minutes</span>
            <input
              className={field}
              inputMode="numeric"
              pattern="[0-9]*"
              maxLength={2}
              disabled={disabled}
              value={t.m}
              onChange={(e) => setTime(axis, 'm', e.target.value)}
              placeholder={pm}
            />
          </label>
          <span aria-hidden="true" className="font-headline text-xl font-bold text-[#A3A3A3]">
            :
          </span>
          <label className="flex-1">
            <span className="sr-only">{AXIS_META[axis].test}: seconds</span>
            <input
              className={field}
              inputMode="numeric"
              pattern="[0-9]*"
              maxLength={2}
              disabled={disabled}
              value={t.s}
              onChange={(e) => setTime(axis, 's', e.target.value)}
              placeholder={ps}
              aria-invalid={badSeconds || undefined}
            />
          </label>
        </div>
        {badSeconds && !disabled ? <p className="mt-2 font-body text-xs text-red-300">Seconds go from 00 to 59.</p> : null}
      </>
    );
  };

  const weight = (key: 'sq' | 'dl', axis: Axis) => (disabled: boolean) => (
    <label className="flex items-center gap-3">
      <span className="sr-only">
        {AXIS_META[axis].test} in {f.unit}
      </span>
      <input
        className={field}
        inputMode="decimal"
        disabled={disabled}
        value={f[key]}
        onChange={(e) => setF((x) => ({ ...x, [key]: e.target.value }))}
        placeholder={f.unit === 'kg' ? PLACEHOLDER[axis] : String(Math.round(Number(PLACEHOLDER[axis]) / KG_PER_LB / 5) * 5)}
      />
      <span className="w-20 shrink-0 font-body text-sm text-[#A3A3A3]">{f.unit}</span>
    </label>
  );

  return (
    <form onSubmit={onSubmit} noValidate className="space-y-4">
      <div className="space-y-4 rounded-xl border border-[#2A2A2A] bg-[#1A1A1A] p-4">
        <div className="grid grid-cols-2 gap-3">
          <div className="space-y-1.5">
            <span className="block font-headline text-xs font-bold uppercase tracking-widest text-[#A3A3A3]">Division</span>
            <Toggle
              label="Division"
              value={f.gender}
              options={[
                { value: 'male', label: 'Male' },
                { value: 'female', label: 'Female' },
              ]}
              onChange={(gender) => setF((x) => ({ ...x, gender }))}
            />
          </div>
          <div className="space-y-1.5">
            <span className="block font-headline text-xs font-bold uppercase tracking-widest text-[#A3A3A3]">Weights in</span>
            <Toggle
              label="Weight unit"
              value={f.unit}
              options={[
                { value: 'kg', label: 'kg' },
                { value: 'lbs', label: 'lbs' },
              ]}
              onChange={setUnit}
            />
          </div>
        </div>
        <label className="block space-y-1.5">
          <span className="block font-headline text-xs font-bold uppercase tracking-widest text-[#A3A3A3]">Bodyweight</span>
          <span className="flex items-center gap-3">
            <input
              className={field}
              inputMode="decimal"
              value={f.bw}
              onChange={(e) => setF((x) => ({ ...x, bw: e.target.value }))}
              placeholder={f.unit === 'kg' ? '80' : '175'}
            />
            <span className="w-20 shrink-0 font-body text-sm text-[#A3A3A3]">{f.unit}</span>
          </span>
        </label>
      </div>

      <p className="px-1 font-body text-sm text-[#A3A3A3]">
        Six benchmarks. Leave out one if you have not tested it. Use recent numbers, not your best ever.
      </p>

      {metric('aerobicRunning', '5 km run time', time('aerobicRunning', PLACEHOLDER.aerobicRunning), 'Minutes and seconds, for example 24 and 30.')}
      {metric('speedVo2', '1 km run time', time('speedVo2', PLACEHOLDER.speedVo2), 'A flat-out 1 km, fresh.')}
      {metric(
        'cardiacErg',
        f.erg === 'row' ? '2,000 m row time' : '1,000 m SkiErg time',
        (disabled) => (
          <div className="space-y-3">
            <Toggle
              label="Erg"
              value={f.erg}
              options={[
                { value: 'row', label: '2,000 m Row' },
                { value: 'ski', label: '1,000 m SkiErg' },
              ]}
              onChange={(erg) => setF((x) => ({ ...x, erg }))}
            />
            {time('cardiacErg', ERG_PLACEHOLDER[f.erg])(disabled)}
          </div>
        ),
      )}
      {metric('lowerStrength', 'Back squat one-rep max', weight('sq', 'lowerStrength'), ratio(f.sq))}
      {metric('posteriorStrength', 'Deadlift one-rep max', weight('dl', 'posteriorStrength'), ratio(f.dl))}
      {metric('muscularEndurance', 'Max unbroken push-ups', (disabled) => (
        <label className="flex items-center gap-3">
          <span className="sr-only">Push-ups</span>
          <input
            className={field}
            inputMode="numeric"
            pattern="[0-9]*"
            disabled={disabled}
            value={f.pu}
            onChange={(e) => setF((x) => ({ ...x, pu: e.target.value.replace(/\D/g, '').slice(0, 3) }))}
            placeholder={PLACEHOLDER.muscularEndurance}
          />
          <span className="w-20 shrink-0 font-body text-sm text-[#A3A3A3]">reps</span>
        </label>
      ), 'Chest to a fist’s height off the floor, full lockout, no rest at the top.')}

      <div aria-live="polite">
        {error ? <p className="rounded-lg border border-red-400/40 bg-red-400/10 px-4 py-3 font-body text-sm text-red-200">{error}</p> : null}
      </div>

      <button
        type="submit"
        className="h-14 w-full rounded-xl bg-[#fadb5c] font-headline text-lg font-extrabold text-[#111111] transition-colors hover:bg-[#fadb5c]/90"
      >
        Get my Hybrid Score
      </button>
    </form>
  );
}

/* ── Steps 2 and 3: the report ──────────────────────────────────────────── */

function Report({
  input,
  result,
  unlocked,
  onUnlock,
  onEdit,
}: {
  input: ScoreInput;
  result: ScoreResult;
  unlocked: boolean;
  onUnlock: () => void;
  onEdit: () => void;
}) {
  return (
    <section id="report" aria-labelledby="score-heading" className="scroll-mt-4 space-y-5">
      <div className="rounded-2xl border border-[#2A2A2A] bg-[#1A1A1A] p-6 text-center">
        <p className="font-headline text-xs font-bold uppercase tracking-widest text-[#A3A3A3]">
          Your Hybrid Score · {input.gender === 'male' ? 'Male' : 'Female'}
        </p>
        <h2 id="score-heading" className="mt-2 font-headline text-white">
          <span className="text-7xl font-extrabold tabular-nums">{result.overall}</span>
          <span className="ml-1 text-2xl font-bold text-[#A3A3A3]">/ 100</span>
        </h2>
        <p className="mt-1 font-body text-sm text-[#A3A3A3]">{tierLabel(result.overall)}</p>
        <p className="mt-4 inline-block rounded-full border border-[#fadb5c]/50 bg-[#fadb5c]/15 px-4 py-1.5 font-headline text-sm font-extrabold uppercase tracking-wide text-[#fadb5c]">
          {result.archetype}
        </p>
        <p className="mx-auto mt-3 max-w-sm font-body text-sm text-white/85">{ARCHETYPE_FOCUS[result.archetype].summary}</p>
      </div>

      <div className="relative">
        <div
          className={unlocked ? 'space-y-5' : 'pointer-events-none select-none space-y-5 blur-md'}
          // Out of the tab order and the accessibility tree while it is blurred.
          inert={!unlocked}
        >
          <Breakdown input={input} result={result} />
        </div>
        {unlocked ? null : (
          <div className="absolute inset-x-0 top-6 flex justify-center px-1">
            <EmailGate input={input} result={result} onUnlock={onUnlock} />
          </div>
        )}
      </div>

      {unlocked ? <ShareActions input={input} result={result} onEdit={onEdit} /> : (
        <button type="button" onClick={onEdit} className="h-12 w-full rounded-xl border border-[#2A2A2A] font-headline font-bold text-white hover:border-white/40">
          Edit my numbers
        </button>
      )}

      <p className="px-1 font-body text-xs text-[#A3A3A3]">
        A coach&rsquo;s rule of thumb scored against HybridX benchmarks, not a validated test. 60 on an axis is where we would expect someone
        ready to race HYROX Open. If anything hurts, as opposed to being hard, stop and get it looked at.
      </p>
    </section>
  );
}

function Bar({ label, weight, score }: { label: string; weight: string; score: number | null }) {
  return (
    <div>
      <div className="flex items-baseline justify-between font-body text-sm">
        <span className="font-semibold text-white">
          {label} <span className="text-xs font-normal text-[#A3A3A3]">({weight})</span>
        </span>
        <span className="tabular-nums text-white">{score === null ? <span className="text-[#A3A3A3]">Not tested</span> : `${score} / 100`}</span>
      </div>
      <div className="mt-1.5 h-2.5 overflow-hidden rounded-full bg-[#2A2A2A]" role="presentation">
        <div className="h-full rounded-full bg-[#fadb5c]" style={{ width: `${score ?? 0}%` }} />
      </div>
    </div>
  );
}

function Breakdown({ input, result }: { input: ScoreInput; result: ScoreResult }) {
  const focus = ARCHETYPE_FOCUS[result.archetype];
  const noErg = result.macros.erg === null;
  const pct = (w: number) => `${Math.round(w * 100)}%`;
  const share = WEIGHTS.running + WEIGHTS.strength;
  const limiter = AXIS_META[result.limiter.axis];
  return (
    <>
      <div className="rounded-2xl border border-[#2A2A2A] bg-[#1A1A1A] p-4">
        <h3 className="mb-2 font-headline text-sm font-bold uppercase tracking-widest text-[#A3A3A3]">Your six benchmarks</h3>
        <SpiderChart axes={result.axes} erg={input.erg} />
        {result.skipped ? (
          <p className="mt-2 text-center font-body text-xs text-[#A3A3A3]">
            {AXIS_META[result.skipped].name} not tested: your score is worked out from the other five.
          </p>
        ) : null}
      </div>

      <div className="space-y-4 rounded-2xl border border-[#2A2A2A] bg-[#1A1A1A] p-5">
        <h3 className="font-headline text-sm font-bold uppercase tracking-widest text-[#A3A3A3]">Where the score comes from</h3>
        <Bar label="Running" weight={pct(noErg ? WEIGHTS.running / share : WEIGHTS.running)} score={result.macros.running} />
        <Bar label="Erg" weight={noErg ? 'not tested' : pct(WEIGHTS.erg)} score={result.macros.erg} />
        <Bar label="Strength" weight={pct(noErg ? WEIGHTS.strength / share : WEIGHTS.strength)} score={result.macros.strength} />
      </div>

      <div className="rounded-2xl border border-[#fadb5c]/50 bg-[#fadb5c]/[0.07] p-5">
        <p className="font-headline text-xs font-bold uppercase tracking-widest text-[#fadb5c]">Your biggest limiter</p>
        <div className="mt-1 flex items-baseline justify-between gap-3">
          <h3 className="font-headline text-xl font-bold text-white">{limiter.name}</h3>
          <span className="font-headline text-2xl font-extrabold tabular-nums text-[#fadb5c]">{result.limiter.score}</span>
        </div>
        <p className="mt-0.5 font-body text-xs text-[#A3A3A3]">{limiter.test}</p>
        <p className="mt-3 font-body text-sm leading-relaxed text-white/90">{limiter.fix}</p>
        {result.strongest.axis !== result.limiter.axis ? (
          <p className="mt-3 border-t border-[#2A2A2A] pt-3 font-body text-sm text-[#A3A3A3]">
            Strongest: <span className="font-semibold text-white">{AXIS_META[result.strongest.axis].name}</span> ({result.strongest.score}). Hold
            it with one session a week while you work on the limiter.
          </p>
        ) : null}
      </div>

      <div className="rounded-2xl border border-[#2A2A2A] bg-[#1A1A1A] p-5">
        <p className="font-headline text-xs font-bold uppercase tracking-widest text-[#00aaaa]">{result.archetype}: your focus</p>
        <h3 className="mt-1 font-headline text-xl font-bold text-white">{focus.title}</h3>
        <ul className="mt-3 space-y-2 font-body text-sm text-white/90">
          {focus.bullets.map((b) => (
            <li key={b} className="flex gap-2.5">
              <span aria-hidden="true" className="mt-2 h-1.5 w-1.5 shrink-0 rounded-full bg-[#00aaaa]" />
              <span>{b}</span>
            </li>
          ))}
        </ul>
      </div>
    </>
  );
}

/** The email gate: the hybrid_score magnet. */
function EmailGate({ input, result, onUnlock }: { input: ScoreInput; result: ScoreResult; onUnlock: () => void }) {
  const capture = useMagnetCapture('hybrid_score', 'score-gate');
  const q = new URLSearchParams(scoreQuery(input));

  useEffect(() => {
    if (capture.succeeded) onUnlock();
  }, [capture.succeeded, onUnlock]);

  return (
    <div className="w-full max-w-sm rounded-2xl border border-[#2A2A2A] bg-[#111111]/95 p-5 shadow-2xl shadow-black">
      <p className="font-headline text-xl font-extrabold leading-tight text-white">Unlock your spider chart and weakness breakdown</p>
      <p className="mt-2 font-body text-sm text-[#A3A3A3]">
        See all six scores, the one benchmark holding you back most and what to do about it. We email you a link to the report too.
      </p>
      <form action={capture.formAction} onSubmit={capture.onSubmit} noValidate className="mt-4 space-y-3">
        <div className="absolute -left-[9999px]" aria-hidden="true">
          <label htmlFor="hs-company">Company</label>
          <input id="hs-company" type="text" name="company" tabIndex={-1} autoComplete="off" />
        </div>
        {Object.entries(capture.hiddenFields).map(([name, value]) => (
          <input key={name} type="hidden" name={name} value={value} />
        ))}
        {[...q.entries()].map(([k, v]) => (
          <input key={k} type="hidden" name={k} value={v} />
        ))}
        <input type="hidden" name="plan" value={`${result.archetype} ${result.overall}`} />
        <label htmlFor="hs-email" className="sr-only">
          Email address
        </label>
        <input
          id="hs-email"
          type="email"
          name="email"
          inputMode="email"
          autoComplete="email"
          required
          placeholder="you@email.com"
          onFocus={capture.onFocus}
          aria-invalid={capture.error ? true : undefined}
          aria-describedby={capture.error ? 'hs-error' : undefined}
          className="h-12 w-full rounded-lg border border-[#2A2A2A] bg-white px-3 font-body text-base text-[#111111]"
        />
        <div id="hs-error" aria-live="polite">
          {capture.error ? <p className="font-body text-sm text-red-300">{capture.error}</p> : null}
        </div>
        <MarketingOptIn className="font-body text-sm text-white/85" />
        <button
          type="submit"
          disabled={capture.isPending}
          className="h-12 w-full rounded-lg bg-[#fadb5c] font-headline font-extrabold text-[#111111] hover:bg-[#fadb5c]/90 disabled:opacity-60"
        >
          {capture.isPending ? 'Unlocking…' : 'Unlock My Full Report'}
        </button>
        <p className="font-body text-xs text-[#A3A3A3]">
          Your report unlocks as soon as we have your email. Training emails only if you tick the box. See our{' '}
          <a href="/privacy-policy" className="underline">
            privacy notice
          </a>
          .
        </p>
      </form>
    </div>
  );
}

function ShareActions({ input, result, onEdit }: { input: ScoreInput; result: ScoreResult; onEdit: () => void }) {
  const [busy, setBusy] = useState(false);
  const [note, setNote] = useState('');

  const share = async () => {
    setBusy(true);
    setNote('');
    try {
      const outcome = await shareOrDownloadStoryCard(result, input.erg);
      if (outcome !== 'cancelled') {
        trackEvent('hybrid_score_story_card', { outcome, archetype: result.archetype });
        setNote(outcome === 'downloaded' ? 'Saved. Post it to your story and tag us.' : '');
      }
    } catch {
      setNote('That did not work on this browser. Try a screenshot of the chart instead.');
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="space-y-3">
      <button
        type="button"
        onClick={share}
        disabled={busy}
        className="h-14 w-full rounded-xl bg-[#fadb5c] font-headline text-base font-extrabold text-[#111111] hover:bg-[#fadb5c]/90 disabled:opacity-60"
      >
        {busy ? 'Making your card…' : 'Download Instagram Story Card (PNG)'}
      </button>
      <div aria-live="polite">{note ? <p className="text-center font-body text-sm text-[#A3A3A3]">{note}</p> : null}</div>
      <button type="button" onClick={onEdit} className="h-12 w-full rounded-xl border border-[#2A2A2A] font-headline font-bold text-white hover:border-white/40">
        Recalculate / edit my numbers
      </button>
      <div className="rounded-2xl border border-[#2A2A2A] bg-[#1A1A1A] p-5">
        <p className="font-headline text-lg font-bold text-white">Train the limiter properly</p>
        <p className="mt-1 font-body text-sm text-[#A3A3A3]">
          Our free HYROX plan builds the weeks around your race date. Retest here in 8 weeks and see what moved.
        </p>
        <Link
          href="/free-hyrox-plan"
          className="mt-3 inline-flex h-11 items-center rounded-lg border border-[#fadb5c] px-4 font-headline text-sm font-bold text-[#fadb5c] hover:bg-[#fadb5c]/10"
        >
          Get the free plan
        </Link>
      </div>
    </div>
  );
}
