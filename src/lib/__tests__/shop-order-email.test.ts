import { describe, expect, it, vi } from 'vitest';

vi.mock('@/lib/email/service', () => ({ sendEmail: vi.fn() }));

import { buildOrderEmail, SHOP_TRADER } from '@/lib/shop/email';
import { SHOP_CONSENT, SHOP_SUPPORT_EMAIL } from '@/lib/shop/config';

// The order email is the durable-medium confirmation the Consumer Contracts
// Regulations ask for (regs 16 and 37): it has to repeat the immediate-supply
// consent the buyer ticked, say what that means for cancelling, and name who
// sold it.
describe('the order email', () => {
  const base = {
    to: 'a@example.com',
    subject: 'Your order',
    token: 'tok',
    shortId: 'HX-1',
    itemNames: ['Pacing Pack'],
    amountTotal: 1200,
  };

  it('confirms the consent as ticked, with its time in UK time', () => {
    const { text, html } = buildOrderEmail({
      ...base,
      consentText: SHOP_CONSENT.text,
      consentAt: new Date('2026-12-15T14:03:00Z'),
    });
    expect(text).toContain('15 December 2026 at 14:03 (UK time)');
    expect(text).toContain(SHOP_CONSENT.text);
    expect(text).toMatch(/right to cancel\s+does not apply once a download has started/);
    expect(text).toMatch(/repair, a replacement or a\s+refund/);
    expect(html).toContain('15 December 2026 at 14:03 (UK time)');
  });

  it('falls back to the current consent wording when the order has none stored', () => {
    const { text } = buildOrderEmail(base);
    expect(text).toContain(`When you paid, you ticked: "${SHOP_CONSENT.text}"`);
  });

  it('names the trader, the contact address and the terms', () => {
    const { text, html } = buildOrderEmail(base);
    expect(text).toContain(`Sold by ${SHOP_TRADER}.`);
    expect(text).toContain(SHOP_SUPPORT_EMAIL);
    expect(text).toContain('/shop-terms');
    expect(html).toContain('/shop-terms');
  });

  it('escapes what it repeats', () => {
    const { html } = buildOrderEmail({ ...base, consentText: '<b>x</b>' });
    expect(html).not.toContain('<b>x</b>');
  });
});
