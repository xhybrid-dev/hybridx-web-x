// Geometry shared by the on-page spider chart (SpiderChart.tsx) and the story
// card (story-card.ts), so the picture someone shares is the chart they saw.

import { AXES, AXIS_META, type Axis, type Erg } from '@/lib/calculators/hybrid-score';

export const COLORS = {
  bg: '#111111',
  card: '#1A1A1A',
  border: '#2A2A2A',
  text: '#FFFFFF',
  muted: '#A3A3A3',
  yellow: '#fbd85b',
  teal: '#00aaaa',
} as const;

/** Clockwise from the top: the two runs, the erg, then the three strength axes. */
export const angleOf = (i: number) => -Math.PI / 2 + (i * Math.PI * 2) / AXES.length;

export function pointAt(cx: number, cy: number, radius: number, i: number, score: number): [number, number] {
  const r = (Math.max(0, Math.min(100, score)) / 100) * radius;
  return [cx + r * Math.cos(angleOf(i)), cy + r * Math.sin(angleOf(i))];
}

/** A polygon's points, a skipped axis drawn at the centre. */
export function polygon(cx: number, cy: number, radius: number, scores: Record<Axis, number | null>): [number, number][] {
  return AXES.map((a, i) => pointAt(cx, cy, radius, i, scores[a] ?? 0));
}

export const ring = (cx: number, cy: number, radius: number, score: number): [number, number][] =>
  AXES.map((_, i) => pointAt(cx, cy, radius, i, score));

/** The chart label: the erg axis names the machine used. */
export function axisLabel(axis: Axis, erg: Erg): string {
  if (axis === 'cardiacErg') return erg === 'row' ? 'Row' : 'SkiErg';
  return AXIS_META[axis].short;
}
