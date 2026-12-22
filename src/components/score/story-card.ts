// The 1080 × 1920 Instagram story card, drawn on a canvas in the browser:
// score, archetype, the spider chart, the biggest limiter and hybridx.club.
// Nothing is uploaded; the PNG is shared or downloaded from the device.

import { AXES, AXIS_META, REFERENCE_SCORE, tierLabel, type Erg, type ScoreResult } from '@/lib/calculators/hybrid-score';
import { COLORS, angleOf, axisLabel, polygon, ring } from './radar';

export const STORY_WIDTH = 1080;
export const STORY_HEIGHT = 1920;
const FILENAME = 'hybridx-score.png';

/** The site's own fonts, by the family names next/font gave them. */
function fontFamilies() {
  const root = getComputedStyle(document.documentElement);
  const body = getComputedStyle(document.body).fontFamily || 'system-ui, sans-serif';
  const headline = root.getPropertyValue('--font-space-grotesk').trim() || body;
  return { body, headline: `${headline}, ${body}` };
}

export const LOGO_SRC = '/score/hybridx-logo-white.png';

function loadLogo(): Promise<HTMLImageElement> {
  return new Promise((resolve, reject) => {
    const img = new Image();
    img.onload = () => resolve(img);
    img.onerror = () => reject(new Error('Could not load the logo'));
    img.src = LOGO_SRC;
  });
}

function roundRect(ctx: CanvasRenderingContext2D, x: number, y: number, w: number, h: number, r: number) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.arcTo(x + w, y, x + w, y + h, r);
  ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r);
  ctx.arcTo(x, y, x + w, y, r);
  ctx.closePath();
}

function path(ctx: CanvasRenderingContext2D, points: [number, number][]) {
  ctx.beginPath();
  points.forEach(([x, y], i) => (i ? ctx.lineTo(x, y) : ctx.moveTo(x, y)));
  ctx.closePath();
}

export async function drawStoryCard(result: ScoreResult, erg: Erg): Promise<HTMLCanvasElement> {
  if (document.fonts?.ready) await document.fonts.ready;
  const { body, headline } = fontFamilies();
  const canvas = document.createElement('canvas');
  canvas.width = STORY_WIDTH;
  canvas.height = STORY_HEIGHT;
  const ctx = canvas.getContext('2d');
  if (!ctx) throw new Error('Canvas is not available');
  const W = STORY_WIDTH;
  const mid = W / 2;

  ctx.fillStyle = COLORS.bg;
  ctx.fillRect(0, 0, W, STORY_HEIGHT);
  ctx.fillStyle = COLORS.yellow;
  ctx.fillRect(0, 0, W, 14);
  ctx.textAlign = 'center';
  ctx.textBaseline = 'alphabetic';

  // The logo: the site's own file, recoloured white (public/score/hybridx-logo-white.png).
  const logo = await loadLogo();
  const logoW = 280;
  const logoH = (logo.naturalHeight / logo.naturalWidth) * logoW;
  ctx.drawImage(logo, mid - logoW / 2, 95, logoW, logoH);

  ctx.fillStyle = COLORS.muted;
  ctx.font = `700 34px ${body}`;
  ctx.fillText('H Y B R I D   A T H L E T E   S C O R E', mid, 295);

  // The score
  ctx.fillStyle = COLORS.text;
  ctx.font = `800 250px ${headline}`;
  ctx.fillText(String(result.overall), mid, 530);
  ctx.fillStyle = COLORS.muted;
  ctx.font = `700 54px ${body}`;
  ctx.fillText(`/ 100  ·  ${tierLabel(result.overall)}`, mid, 600);

  // Archetype pill
  ctx.font = `800 46px ${headline}`;
  const arch = result.archetype.toUpperCase();
  const pillW = ctx.measureText(arch).width + 96;
  roundRect(ctx, mid - pillW / 2, 632, pillW, 84, 42);
  ctx.fillStyle = COLORS.yellow;
  ctx.fill();
  ctx.fillStyle = COLORS.bg;
  ctx.fillText(arch, mid, 690);

  // Spider chart
  const cx = mid;
  const cy = 1065;
  const R = 205;
  ctx.lineWidth = 2;
  ctx.strokeStyle = COLORS.border;
  for (const s of [20, 40, 60, 80, 100]) {
    path(ctx, ring(cx, cy, R, s));
    ctx.stroke();
  }
  ring(cx, cy, R, 100).forEach(([x, y]) => {
    ctx.beginPath();
    ctx.moveTo(cx, cy);
    ctx.lineTo(x, y);
    ctx.stroke();
  });
  ctx.setLineDash([16, 12]);
  ctx.strokeStyle = COLORS.teal;
  ctx.lineWidth = 4;
  path(ctx, ring(cx, cy, R, REFERENCE_SCORE));
  ctx.stroke();
  ctx.setLineDash([]);
  const user = polygon(cx, cy, R, result.axes);
  path(ctx, user);
  ctx.fillStyle = 'rgba(250, 219, 92, 0.25)';
  ctx.fill();
  ctx.strokeStyle = COLORS.yellow;
  ctx.lineWidth = 7;
  ctx.lineJoin = 'round';
  ctx.stroke();
  AXES.forEach((a, i) => {
    if (result.axes[a] === null) return;
    const [x, y] = user[i];
    ctx.beginPath();
    ctx.arc(x, y, 11, 0, Math.PI * 2);
    ctx.fillStyle = COLORS.yellow;
    ctx.fill();
  });
  AXES.forEach((a, i) => {
    const ang = angleOf(i);
    const x = cx + (R + 110) * Math.cos(ang);
    const y = cy + (R + 58) * Math.sin(ang);
    const score = result.axes[a];
    ctx.textAlign = 'center';
    ctx.fillStyle = COLORS.muted;
    ctx.font = `700 34px ${body}`;
    ctx.fillText(axisLabel(a, erg), x, y - 6);
    ctx.fillStyle = score === null ? COLORS.muted : COLORS.yellow;
    ctx.font = score === null ? `italic 600 30px ${body}` : `800 50px ${headline}`;
    ctx.fillText(score === null ? 'Not tested' : String(score), x, y + 46);
  });

  // Legend
  ctx.font = `600 28px ${body}`;
  ctx.fillStyle = COLORS.muted;
  ctx.textAlign = 'center';
  ctx.fillText(`Dashed teal: HYROX Open ready (${REFERENCE_SCORE})`, mid, 1420);

  // Biggest limiter
  const boxX = 90;
  const boxY = 1450;
  const boxW = W - 180;
  const boxH = 140;
  roundRect(ctx, boxX, boxY, boxW, boxH, 28);
  ctx.fillStyle = COLORS.card;
  ctx.fill();
  ctx.strokeStyle = COLORS.border;
  ctx.lineWidth = 3;
  ctx.stroke();
  ctx.textAlign = 'left';
  ctx.fillStyle = COLORS.yellow;
  ctx.font = `800 28px ${body}`;
  ctx.fillText('BIGGEST LIMITER', boxX + 44, boxY + 52);
  ctx.fillStyle = COLORS.text;
  ctx.font = `800 46px ${headline}`;
  ctx.fillText(AXIS_META[result.limiter.axis].name, boxX + 44, boxY + 108);
  ctx.textAlign = 'right';
  ctx.fillStyle = COLORS.yellow;
  ctx.font = `800 64px ${headline}`;
  ctx.fillText(String(result.limiter.score), boxX + boxW - 44, boxY + 94);

  // Footer: above the bottom ~250 px, which Instagram covers with its reply bar.
  ctx.textAlign = 'center';
  ctx.fillStyle = COLORS.text;
  ctx.font = `700 38px ${body}`;
  ctx.fillText('Find your score at hybridx.club/score', mid, 1650);

  return canvas;
}

/**
 * Share the card where the device can (a phone offers Instagram and "Save
 * image"), else download it. Resolves to what happened.
 */
export async function shareOrDownloadStoryCard(result: ScoreResult, erg: Erg): Promise<'shared' | 'downloaded' | 'cancelled'> {
  const canvas = await drawStoryCard(result, erg);
  const blob = await new Promise<Blob | null>((resolve) => canvas.toBlob(resolve, 'image/png'));
  if (!blob) throw new Error('Could not make the image');
  const file = new File([blob], FILENAME, { type: 'image/png' });
  const coarse = window.matchMedia?.('(pointer: coarse)').matches;
  if (coarse && navigator.canShare?.({ files: [file] })) {
    try {
      await navigator.share({ files: [file], title: 'My Hybrid Score' });
      return 'shared';
    } catch (error) {
      if (error instanceof DOMException && error.name === 'AbortError') return 'cancelled';
      // Fall through to a plain download.
    }
  }
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = FILENAME;
  document.body.appendChild(a);
  a.click();
  a.remove();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
  return 'downloaded';
}
