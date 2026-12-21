import { AXES, AXIS_META, REFERENCE_SCORE, type Axis, type Erg } from '@/lib/calculators/hybrid-score';
import { COLORS, angleOf, axisLabel, polygon, ring } from './radar';

const W = 360;
const H = 330;
const CX = W / 2;
const CY = 165;
const R = 108;

const pts = (p: [number, number][]) => p.map(([x, y]) => `${x.toFixed(1)},${y.toFixed(1)}`).join(' ');

/**
 * The six-axis spider chart: the athlete's polygon in yellow over the
 * "HYROX Open ready" ring (60) in dashed teal. Pure SVG, scales to its box.
 */
export default function SpiderChart({ axes, erg }: { axes: Record<Axis, number | null>; erg: Erg }) {
  const summary = AXES.map((a) => `${AXIS_META[a].name} ${axes[a] ?? 'not tested'}`).join(', ');
  return (
    <figure className="w-full">
      <svg viewBox={`0 0 ${W} ${H}`} className="mx-auto block h-auto w-full max-w-md" role="img" aria-label={`Spider chart: ${summary}.`}>
        {[20, 40, 60, 80, 100].map((s) => (
          <polygon key={s} points={pts(ring(CX, CY, R, s))} fill="none" stroke={COLORS.border} strokeWidth={1} />
        ))}
        {AXES.map((a, i) => {
          const [x, y] = ring(CX, CY, R, 100)[i];
          return <line key={a} x1={CX} y1={CY} x2={x} y2={y} stroke={COLORS.border} strokeWidth={1} />;
        })}
        <polygon points={pts(ring(CX, CY, R, REFERENCE_SCORE))} fill="none" stroke={COLORS.teal} strokeWidth={1.5} strokeDasharray="5 4" />
        <polygon points={pts(polygon(CX, CY, R, axes))} fill={COLORS.yellow} fillOpacity={0.22} stroke={COLORS.yellow} strokeWidth={2.5} strokeLinejoin="round" />
        {AXES.map((a, i) => {
          const score = axes[a];
          if (score === null) return null;
          const [x, y] = polygon(CX, CY, R, axes)[i];
          return <circle key={a} cx={x} cy={y} r={4} fill={COLORS.yellow} stroke={COLORS.bg} strokeWidth={1.5} />;
        })}
        {AXES.map((a, i) => {
          const ang = angleOf(i);
          const lx = CX + (R + 34) * Math.cos(ang);
          const ly = CY + (R + 30) * Math.sin(ang);
          const anchor = Math.abs(Math.cos(ang)) < 0.2 ? 'middle' : Math.cos(ang) > 0 ? 'start' : 'end';
          const dx = anchor === 'start' ? -14 : anchor === 'end' ? 14 : 0;
          const score = axes[a];
          return (
            <g key={a}>
              <text x={lx + dx} y={ly - 2} textAnchor={anchor} fill={COLORS.muted} fontSize={12} fontWeight={600}>
                {axisLabel(a, erg)}
              </text>
              <text
                x={lx + dx}
                y={ly + 15}
                textAnchor={anchor}
                fill={score === null ? COLORS.muted : COLORS.yellow}
                fontSize={score === null ? 11 : 16}
                fontWeight={800}
                fontStyle={score === null ? 'italic' : undefined}
              >
                {score === null ? 'Not tested' : score}
              </text>
            </g>
          );
        })}
      </svg>
      <figcaption className="mt-2 flex flex-wrap items-center justify-center gap-x-5 gap-y-1 font-body text-xs text-[#A3A3A3]">
        <span className="inline-flex items-center gap-1.5">
          <span aria-hidden="true" className="inline-block h-2.5 w-2.5 rounded-sm bg-[#fbd85b]" /> You
        </span>
        <span className="inline-flex items-center gap-1.5">
          <span aria-hidden="true" className="inline-block w-4 border-t-2 border-dashed border-[#00aaaa]" /> HYROX Open ready ({REFERENCE_SCORE})
        </span>
      </figcaption>
    </figure>
  );
}
