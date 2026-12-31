import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { execSync } from 'node:child_process';
import { renderToStaticMarkup } from 'react-dom/server';
import { describe, expect, it } from 'vitest';
import { MarketingOptIn } from '@/components/MarketingOptIn';

// Every form that trades a file for an address asks about marketing with a box
// of its own, unticked, and sends the file either way. Asking for a download is
// not agreeing to marketing (UK GDPR Art 7(4), PECR reg 22), so no form may say
// that signing up means training emails, and nothing mails a lead that left the
// box unticked.
const read = (p: string) => readFileSync(join(process.cwd(), p), 'utf8');

const FORMS = [
  'src/components/athx/AthxGuideForm.tsx',
  'src/components/calculators/StrengthEngineTest.tsx',
  'src/components/calculators/WeekPlanner.tsx',
  'src/components/engine/EngineLeadForm.tsx',
  'src/components/shop/SampleForm.tsx',
  'src/components/hyrox-rules/RaceCardGate.tsx',
  'src/components/score/HybridScoreTool.tsx',
  'src/components/hyrox/HyroxDominationForm.tsx',
  'src/components/january-reset/JanuaryResetForm.tsx',
];

describe('the marketing opt-in', () => {
  it('renders unticked, as a named checkbox with a label', () => {
    const html = renderToStaticMarkup(<MarketingOptIn />);
    expect(html).toContain('type="checkbox"');
    expect(html).toContain('name="marketingOptIn"');
    expect(html).toContain('value="yes"');
    expect(html).toMatch(/<input id="([^"]+)"[^>]*>.*<label for="\1"/);
    expect(html).not.toMatch(/checked/);
    expect(read('src/components/MarketingOptIn.tsx')).not.toMatch(/defaultChecked|checked=/);
  });

  it('gives each box its own id, so a page with the form twice still works', () => {
    const html = renderToStaticMarkup(
      <>
        <MarketingOptIn />
        <MarketingOptIn />
      </>,
    );
    const ids = [...html.matchAll(/<input id="([^"]+)"/g)].map((m) => m[1]);
    expect(ids).toHaveLength(2);
    expect(new Set(ids).size).toBe(2);
  });

  it('is on every lead form, in place of the old bundled wording', () => {
    for (const form of FORMS) {
      const source = read(form);
      expect(source, form).toMatch(/<MarketingOptIn\b/);
      expect(source, form).not.toMatch(/Signing up means you will get training emails/);
      expect(source, form).not.toMatch(/Confirming also signs/);
    }
  });

  it('covers every form that captures a lead', () => {
    const users = execSync(
      "grep -rlE 'useMagnetCapture\\(|signUpForTrainingPlan' src/components src/app --include=*.tsx",
      { encoding: 'utf8' },
    )
      .trim()
      .split('\n')
      .filter((f) => !f.includes('__tests__'));
    for (const f of users) expect(FORMS, `${f} captures a lead: add MarketingOptIn`).toContain(f);
  });

  it('reaches the lead from the form, and only a tick counts', () => {
    expect(read('src/lib/magnet-actions.ts')).toMatch(/marketingOptIn: formData\.get\('marketingOptIn'\) === 'yes'/);
    expect(read('src/app/free-hyrox-plan/actions.ts')).toMatch(
      /marketingOptIn: formData\.get\('marketingOptIn'\) === 'yes'/,
    );
    const leads = read('src/lib/leads.ts');
    expect(leads).toMatch(/const optIn = input\.marketingOptIn === true;/);
    expect(leads).toMatch(/consent: optIn,\n/);
    // A confirmation proves the address, not a yes.
    expect(leads).toMatch(/consent: optIn,\n\s+consentMethod: `magnet:\$\{source\}:confirmed`/);
    expect(read('src/lib/magnet-actions.ts')).toMatch(/optInWhenUnknown: false/);
  });
});
