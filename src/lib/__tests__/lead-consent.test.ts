import { beforeEach, describe, expect, it, vi } from 'vitest';

// What saveLead and markLeadConfirmed actually forward for a ticked and an
// unticked opt-in box, against an in-memory Firestore. The pin in
// marketing-opt-in.test.tsx reads the source; this runs it.
const docs = new Map<string, Record<string, unknown>>();
const forwarded: Array<{ path: string; payload: Record<string, unknown> }> = [];

vi.mock('@/lib/firebase-admin', () => {
  let n = 0;
  const docRef = (path: string) => ({
    path,
    get: async () => ({
      exists: docs.has(path),
      get: (field: string) => docs.get(path)?.[field],
    }),
    set: async (data: Record<string, unknown>, opts?: { merge?: boolean; mergeFields?: string[] }) => {
      const prev = docs.get(path) ?? {};
      if (opts?.mergeFields && docs.has(path)) {
        const next = { ...prev };
        for (const f of opts.mergeFields) next[f] = data[f];
        docs.set(path, next);
      } else {
        docs.set(path, opts?.merge || opts?.mergeFields ? { ...prev, ...data } : data);
      }
    },
  });
  return {
    adminFirestore: {
      collection: (c: string) => ({
        doc: (id: string) => docRef(`${c}/${id}`),
        add: async (data: Record<string, unknown>) => {
          const ref = docRef(`${c}/auto${++n}`);
          await ref.set(data);
          return ref;
        },
      }),
    },
  };
});

vi.mock('@/lib/lead-outbox', () => ({
  pendingOutbox: (payload: Record<string, unknown>) => ({ forwardPayload: payload }),
  attemptForwardAsync: (path: string, payload: Record<string, unknown>) => forwarded.push({ path, payload }),
}));

import { markLeadConfirmed, saveLead, upsertPendingLead } from '@/lib/leads';

const lead = (marketingOptIn?: boolean) => ({
  source: 'build_a_bigger_engine',
  email: 'Runner@Example.com',
  page: '/build-a-bigger-engine',
  marketingOptIn,
});

beforeEach(() => {
  docs.clear();
  forwarded.length = 0;
});

describe('an immediate magnet', () => {
  it('forwards consent only when the box was ticked', async () => {
    await saveLead(lead(true));
    await saveLead(lead(false));
    await saveLead(lead(undefined));
    expect(forwarded.map((f) => f.payload.consent)).toEqual([true, false, false]);
    expect(forwarded.map((f) => f.payload.consentPolicy)).toEqual(['explicit', 'explicit', 'explicit']);
    expect(forwarded[0].payload.consentMethod).toBe('magnet:build_a_bigger_engine:opt-in');
  });

  it('keeps the answer on the lead as the consent record', async () => {
    await saveLead(lead(true));
    await saveLead(lead(false));
    expect([...docs.values()].map((d) => d.marketingOptIn)).toEqual([true, false]);
  });
});

describe('a confirmed magnet', () => {
  const rules = (marketingOptIn?: boolean) => ({ ...lead(marketingOptIn), source: 'hyrox_rules_card' });

  it('forwards no consent on the request, ticked or not', async () => {
    await upsertPendingLead(rules(true));
    expect(forwarded[0].payload.consent).toBe(false);
  });

  it('grants consent on the click only if the request ticked the box', async () => {
    await upsertPendingLead(rules(true));
    await markLeadConfirmed('hyrox_rules_card', 'runner@example.com', [], { optInWhenUnknown: false });
    expect(forwarded.at(-1)!.payload.consent).toBe(true);

    docs.clear();
    await upsertPendingLead(rules(false));
    await markLeadConfirmed('hyrox_rules_card', 'runner@example.com', [], { optInWhenUnknown: false });
    expect(forwarded.at(-1)!.payload.consent).toBe(false);
  });

  it('confirms the latest request: a second, unticked request is what the link confirms', async () => {
    await upsertPendingLead(rules(true));
    await upsertPendingLead(rules(false));
    await markLeadConfirmed('hyrox_rules_card', 'runner@example.com', [], { optInWhenUnknown: false });
    expect(forwarded.at(-1)!.payload.consent).toBe(false);
  });

  it('reads a pending record from before the box as the yes its form described', async () => {
    const path = [...docs.keys()];
    await upsertPendingLead(rules(true));
    const [key] = [...docs.keys()].filter((k) => !path.includes(k));
    const { marketingOptIn: _drop, ...legacy } = docs.get(key)!;
    docs.set(key, legacy);
    await markLeadConfirmed('hyrox_rules_card', 'runner@example.com', [], { optInWhenUnknown: false });
    expect(forwarded.at(-1)!.payload.consent).toBe(true);
  });

  it('says no when the pending record is lost and the magnet asked', async () => {
    await markLeadConfirmed('hyrox_rules_card', 'runner@example.com', [], { optInWhenUnknown: false });
    expect(forwarded.at(-1)!.payload.consent).toBe(false);
  });
});
