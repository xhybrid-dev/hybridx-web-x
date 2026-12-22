import { readFile } from 'node:fs/promises';
import { join } from 'node:path';
import { ImageResponse } from 'next/og';

// The social card for hybridx.club/una/x-energy: X Energy's store banner watch
// beside a plain description. The picture stays out of public/ (see
// src/app/trail-quest/opengraph-image.tsx for why).

export const alt = 'X Energy for UNA Watch: Energy, sleep and readiness.';
export const size = { width: 1200, height: 630 };
export const contentType = 'image/png';

export default async function OpengraphImage() {
  const watch = await readFile(join(process.cwd(), 'src', 'app', 'una', 'x-energy', '_assets', 'og-watch.png'));
  return new ImageResponse(
    (
      <div style={{ width: '100%', height: '100%', display: 'flex', background: '#0f1311', color: '#ffffff', fontFamily: 'sans-serif' }}>
        <div style={{ display: 'flex', flexDirection: 'column', justifyContent: 'center', width: 655, padding: '0 20px 0 64px', gap: 24 }}>
          <div style={{ display: 'flex', fontSize: 26, color: '#a3e635' }}>HybridX, for UNA Watch</div>
          <div style={{ display: 'flex', fontSize: 104, fontWeight: 800, letterSpacing: -3, lineHeight: 1 }}>X Energy</div>
          <div style={{ display: 'flex', fontSize: 36, lineHeight: 1.3, color: '#d3dadd' }}>Energy, sleep and readiness, tracked on your wrist.</div>
        </div>
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img src={`data:image/png;base64,${watch.toString('base64')}`} width={545} height={630} alt="" />
      </div>
    ),
    size,
  );
}
