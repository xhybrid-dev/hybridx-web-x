// The pages with their own look still lead back to the site, and their legal
// links go somewhere. The engine funnel linked its terms to "/privacy-policy#terms"
// (no such anchor; they are at /terms) and its contact to hello@hybridx.club (not
// the address the rest of the site uses), and its logo was not a link.

import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';

const read = (p: string) => readFileSync(join(process.cwd(), p), 'utf8');

describe('the build a bigger engine page', () => {
  const src = read('src/app/build-a-bigger-engine/page.tsx');

  it('has working legal and contact links, and no dead anchor or stray address', () => {
    expect(src).not.toContain('privacy-policy#terms');
    expect(src).not.toContain('hello@hybridx.club');
    for (const href of ['/privacy-policy', '/terms', '/contact']) expect(src).toContain(`href="${href}"`);
  });

  it('can reopen the cookie choice, and links its logo and a bar back to the site', () => {
    expect(src).toContain('<ConsentSettingsButton');
    expect(src).toContain('<StandaloneBar />');
    expect(src).toMatch(/<Link href="\/" aria-label="HybridX home"/);
  });

  it('keeps the footer outside <main>, and gives <main> an id for a skip link', () => {
    expect(src).toMatch(/<\/main>\s*<EngineFooter \/>/);
    expect(src).toContain('<main id="main-content"');
  });

  it('does not drop the sample week detail on a phone', () => {
    expect(src).toContain('sm:hidden">{row.detail}');
  });
});

describe('the email form on the engine funnel', () => {
  it('asks about training emails with its own unticked box and links the privacy policy', () => {
    // Until December 2026 the form said signing up meant training emails. The
    // guide now goes either way and the emails need the box (marketing-opt-in.test.tsx).
    const form = read('src/components/engine/EngineLeadForm.tsx');
    expect(form).toContain('<MarketingOptIn');
    expect(form).toContain('href="/privacy-policy"');
  });
});

describe('the ATHX page', () => {
  const src = read('src/app/athx-2027/page.tsx');

  it('has a bar back to the site and a way to change the cookie choice, like the other standalone pages', () => {
    expect(src).toContain('<StandaloneBar />');
    expect(src).toContain('<ConsentSettingsButton');
    for (const href of ['/privacy-policy', '/terms', '/contact']) expect(src).toContain(`href="${href}"`);
  });

  it('leaves the skip link to the layout and gives <main> its id', () => {
    expect(src).not.toContain('skipLink');
    expect(src).toContain('<main id="main-content"');
  });
});

describe('the running plan page', () => {
  const sidebar = read('src/components/12-week-running-hyrox/WeekSelector.tsx');
  const page = read('src/app/12-week-running-hyrox/page.tsx');

  it('links its logo and a way back to the site, from the site\'s own file rather than a hotlink', () => {
    expect(sidebar).toMatch(/<Link href="\/" aria-label="HybridX home"/);
    expect(sidebar).toContain('Back to hybridx.club');
    expect(sidebar + page).not.toContain('https://hybridx.club/Full');
  });

  it('takes the off-screen menu out of the tab order and names its button', () => {
    expect(page).toContain("'-translate-x-full invisible'");
    expect(page).toContain('aria-label="Open plan menu"');
    expect(page).toContain('aria-controls="plan-sidebar"');
  });

  it('keeps every week in the page, hidden, so the plan is there to read and to search', () => {
    expect(page).toMatch(/hidden=\{selected !== week\.weekNumber\}/);
  });
});

describe('the X family pages', () => {
  it.each(['src/app/una/page.tsx', 'src/app/training/page.tsx', 'src/app/una/nerdy-bits/page.tsx', 'src/components/una/DetailShell.tsx', 'src/components/una-app/Chrome.tsx'])(
    '%s has terms, contact and a way to change the cookie choice in its footer',
    (file) => {
      const src = read(file);
      expect(src).toMatch(/\/terms/);
      expect(src).toMatch(/\/contact/);
      expect(src).toContain('<ConsentSettingsButton');
    },
  );
});

describe('the Hybrid Score page', () => {
  const src = read('src/app/score/page.tsx');

  it('has a bar and a logo back to the site, its legal links and the cookie choice', () => {
    expect(src).toContain('<StandaloneBar />');
    expect(src).toMatch(/<Link href="\/" aria-label="HybridX home"/);
    expect(src).toContain('<ConsentSettingsButton');
    for (const href of ['/privacy-policy', '/terms', '/contact']) expect(src).toContain(`href="${href}"`);
    expect(src).toContain('<main id="main-content" tabIndex={-1}');
  });
  it('wears the brand: the site logo, the site yellow, a card of its own for link previews', () => {
    // The brief's draft used #fbd85b and a typed wordmark; the site's yellow is #fadb5c (globals.css --accent).
    const files = ['src/app/score/page.tsx', 'src/components/score/HybridScoreTool.tsx', 'src/components/score/SpiderChart.tsx', 'src/components/score/radar.ts', 'src/components/score/story-card.ts'];
    for (const f of files) expect(read(f), f).not.toMatch(/#fbd85b/i);
    expect(read('src/components/score/radar.ts')).toContain("yellow: '#fadb5c'");
    expect(src).toContain('/score/hybridx-logo-white.png');
    expect(read('src/components/score/story-card.ts')).toContain('/score/hybridx-logo-white.png');
    expect(src).toContain("image: '/score/og-image.png'");
    for (const f of ['public/score/hybridx-logo-white.png', 'public/score/og-image.png']) expect(() => read(f), f).not.toThrow();
  });
});

describe('the January Reset pages', () => {
  const dir = 'src/components/january-reset';

  it.each(['src/app/january-reset/page.tsx', 'src/app/january-reset/download/page.tsx'])('%s sits in the shared frame', (file) => {
    expect(read(file)).toContain('<ResetFrame>');
  });

  it('has a bar and a wordmark back to the site, its legal links and the cookie choice', () => {
    const frame = read(`${dir}/ResetFrame.tsx`);
    expect(frame).toContain('<StandaloneBar />');
    expect(frame).toContain('<ResetWordmark />');
    expect(read(`${dir}/ResetWordmark.tsx`)).toMatch(/<Link href="\/" aria-label="HybridX home"/);
    for (const file of [`${dir}/JanuaryReset.tsx`, 'src/app/january-reset/download/page.tsx']) expect(read(file), file).toContain('<ResetWordmark />');
    expect(frame).toContain('<ConsentSettingsButton');
    for (const href of ['/privacy-policy', '/terms', '/contact']) expect(frame).toContain(`href="${href}"`);
    expect(frame).toContain('<main id="main-content" tabIndex={-1}');
    expect(frame).toMatch(/<\/main>\s*<footer/);
  });

  it('has every preview image the page shows, and its card for link previews', () => {
    const shown = [...read(`${dir}/content.ts`).matchAll(/'(\/january-reset\/[^']+\.webp)'/g)].map((m) => m[1]);
    expect(shown).toHaveLength(6);
    for (const f of [...shown, '/january-reset/share.png']) expect(() => read(`public${f}`), f).not.toThrow();
    expect(read('src/app/january-reset/page.tsx')).toContain("image: '/january-reset/share.png'");
  });

  it('gives the choice in the form, so the email and the tag follow it', () => {
    expect(read(`${dir}/JanuaryResetForm.tsx`)).toContain('<input type="hidden" name="version" value={version} />');
  });

  it('keeps the health answer as it was written', () => {
    expect(read(`${dir}/JanuaryReset.tsx`)).toContain(
      'It is written for healthy adults. Speak to your GP first if you have a heart condition, are pregnant or have recently had a baby, are recovering from an injury, or have a long-term condition.',
    );
  });
});
