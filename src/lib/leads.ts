import { createHash } from 'node:crypto';
import { FieldValue } from 'firebase-admin/firestore';
import { adminFirestore } from '@/lib/firebase-admin';
import type { ForwardLeadInput } from '@/lib/marketing-bridge';
import { pageSrc, parseSrc } from '@/lib/app-links';
import { attemptForwardAsync, pendingOutbox } from '@/lib/lead-outbox';

/**
 * A funnel identifier.
 *
 * Deliberately a slug rather than a union. A closed union meant every new
 * promotion needed a type change here, a bespoke server action, and a deploy of
 * this project *and* the app before its leads could be nurtured — five
 * touchpoints across two repositories to launch a landing page. Funnels change
 * at marketing speed; that made this file the bottleneck on the thing it exists
 * to serve.
 *
 * The mailing system registers a slug it has never seen on the first lead that
 * carries it, so a new funnel is a new page and nothing else.
 */
export type LeadSource = string;

/** The funnels that predate slugs. Kept only so their spellings stay stable. */
export const LEGACY_LEAD_SOURCES = [
  'free_hyrox_plan',
  'sign_up',
  'build_a_bigger_engine',
  'hyrox_rules_card',
] as const;

/**
 * Shape check for a funnel slug, matching the mailing system's own rule. A slug
 * that fails this is still captured locally — it becomes a route the app files
 * as unclassified rather than a lost lead — but it will not get its own route.
 */
const SLUG = /^[a-z0-9][a-z0-9_-]{1,48}$/;

export function isValidLeadSource(source: string): boolean {
  return SLUG.test(source);
}

export interface LeadInput {
  source: LeadSource;
  email: string;
  name?: string;
  /** Free-form extra fields specific to the source (event, eventDate, tag, etc). */
  extra?: Record<string, unknown>;
  /**
   * Tags to carry into the mailing system alongside the ones its own intake
   * registry applies for this source. Lowercase, `[a-z0-9:-]`, at most five —
   * the receiving end validates and drops anything else.
   */
  tags?: string[];
  utm?: Record<string, string>;
  userAgent?: string;
  ip?: string;
  /**
   * The path of the page holding the form, e.g. /free-hyrox-plan. Names the
   * lead's src when the visitor's link carried none (see leadSrc).
   */
  page?: string;
  /**
   * Whether the person ticked "Also send me HybridX training emails". The box
   * starts unticked and the file is sent either way, so asking for a download
   * is not agreeing to marketing (UK GDPR Art 7(4), PECR reg 22). Only `true`
   * counts; anything else forwards `consent: false`.
   */
  marketingOptIn?: boolean;
}

/**
 * The src a lead is forwarded with: the one the visitor's link carried
 * (extra.src, guide-<slug> from an article), or else the form's own page.
 * "direct" is what a form records for no src at all, so it never travels.
 */
export function leadSrc(input: Pick<LeadInput, 'extra' | 'page'>): string | undefined {
  const fromLink = parseSrc(input.extra?.src);
  if (fromLink && fromLink !== 'direct') return fromLink;
  return input.page ? pageSrc(input.page) : undefined;
}

/**
 * Single write path for every lead magnet on the site. Throws on failure —
 * callers decide whether that should surface to the user or just be logged,
 * but it must never be swallowed silently.
 */
export async function saveLead(input: LeadInput): Promise<void> {
  const email = input.email.trim().toLowerCase();

  // Push into the mailing system so this person can actually be nurtured, but
  // mailed only if they ticked the box. Unticked, they arrive as a known
  // contact with `consent: false`, which the app reads as "not given here"
  // and never as withdrawing a yes they gave on an earlier form.
  const optIn = input.marketingOptIn === true;
  const payload: ForwardLeadInput = {
    email,
    name: input.name?.trim() || undefined,
    source: input.source,
    consent: optIn,
    consentMethod: optIn ? `magnet:${input.source}:opt-in` : `magnet:${input.source}`,
    // The funnel asks with a box of its own, which is what `explicit` records.
    // Sent so a route registered from this funnel's first lead is labelled
    // correctly without anyone having to configure it.
    consentPolicy: 'explicit',
    utm: input.utm,
    tags: input.tags,
    src: leadSrc(input),
  };

  const ref = await adminFirestore.collection('leads').add({
    source: input.source,
    email,
    name: input.name?.trim() || null,
    // Stored here as well as forwarded. The forward is fire-and-forget and
    // swallows its failures, so tags that existed only in that payload would be
    // gone for good on any bridge outage — with no way to replay the window and
    // recover which nurture sequence these people belonged to.
    tags: input.tags || [],
    extra: input.extra || {},
    utm: input.utm || {},
    userAgent: input.userAgent || '',
    ip: input.ip || '',
    // The record of what they answered, kept with the time below.
    marketingOptIn: optIn,
    createdAt: FieldValue.serverTimestamp(),
    // The outbox entry is written with the lead, in the same operation. Any
    // ordering where the forward is attempted before the entry exists is an
    // ordering where a crash loses the lead.
    ...pendingOutbox(payload),
  });

  // Attempted immediately and not awaited, so the visitor waits for nothing —
  // but the entry survives the attempt failing, and the drain will finish the
  // job. This is the difference between a bridge outage costing a delay and
  // costing the lead.
  attemptForwardAsync(ref.path, payload);
}

/**
 * Deterministic document id for one address on one magnet. Emails can contain
 * characters Firestore rejects in ids, so the address is hashed rather than
 * used directly.
 */
function leadDocId(source: LeadSource, email: string): string {
  const hash = createHash('sha256').update(email.trim().toLowerCase()).digest('hex');
  return `${source}__${hash}`;
}

/**
 * Write path for confirmed-opt-in magnets. Unlike saveLead this upserts on
 * (source, email), so someone who requests the card twice produces one record
 * rather than two — which keeps the confirmation rate honest.
 */
export async function upsertPendingLead(input: LeadInput): Promise<void> {
  const email = input.email.trim().toLowerCase();

  // Forwarded WITHOUT consent. This magnet uses confirmed opt-in, and someone
  // who has requested a confirmation link has not yet given it — recording
  // consent now would defeat the point of asking twice. They land on the list
  // as a known contact, and markLeadConfirmed grants consent if they click.
  const payload: ForwardLeadInput = {
    email,
    name: input.name?.trim() || undefined,
    source: input.source,
    consent: false,
    consentMethod: `magnet:${input.source}:pending`,
    // Stated, not inferred. `consent: false` here means "not yet", and a route
    // registered from this lead alone would read it as "never" — which is the
    // one posture the mailing system's unattended-funnel warning skips.
    consentPolicy: 'confirmed',
    utm: input.utm,
    tags: input.tags,
    src: leadSrc(input),
  };

  const docId = leadDocId(input.source, email);

  await adminFirestore
    .collection('leads')
    .doc(docId)
    .set(
      {
        source: input.source,
        email,
        name: input.name?.trim() || null,
        extra: input.extra || {},
        utm: input.utm || {},
        userAgent: input.userAgent || '',
        ip: input.ip || '',
        tags: input.tags || [],
        // What the box said on this request. markLeadConfirmed grants consent
        // only if it was ticked: confirming proves the address, not a yes.
        marketingOptIn: input.marketingOptIn === true,
        confirmed: false,
        createdAt: FieldValue.serverTimestamp(),
        ...pendingOutbox(payload),
      },
      // Never let a repeat request downgrade an already-confirmed lead — and
      // never let it reset an outbox entry that has already been delivered, or
      // a second request for the card would re-forward the pending (consent
      // false) payload after the confirmation had granted consent.
      {
        // marketingOptIn is the latest answer: the link they click confirms
        // the request it arrived for.
        mergeFields: [
          'source', 'email', 'name', 'tags', 'extra', 'utm', 'userAgent', 'ip', 'createdAt',
          'marketingOptIn',
        ],
      }
    );

  attemptForwardAsync(`leads/${docId}`, payload);
}

/**
 * Marks an address as having clicked the confirmation link. Upserts, so a
 * confirmation still lands even if the pending write failed earlier.
 *
 * Consent goes with it only if the pending request ticked the opt-in box. A
 * pending record from before the box existed has no answer stored, and its
 * form said that signing up meant ongoing email, so it is read as a yes. With
 * no pending record at all the answer is unknown, and `optInWhenUnknown`
 * decides: a magnet says no, because its form asked and we lost the reply.
 */
export async function markLeadConfirmed(
  source: LeadSource,
  email: string,
  tags?: string[],
  { optInWhenUnknown = true }: { optInWhenUnknown?: boolean } = {},
): Promise<void> {
  const normalised = email.trim().toLowerCase();
  const docId = leadDocId(source, normalised);
  const ref = adminFirestore.collection('leads').doc(docId);
  const pending = await ref.get();
  const answered = pending.exists ? pending.get('marketingOptIn') : undefined;
  const optIn =
    typeof answered === 'boolean' ? answered : pending.exists ? true : optInWhenUnknown;

  // A clicked confirmation link on a request that ticked the box is the
  // strongest consent evidence available, so this is where the mailing system
  // is told they may be emailed. That
  // grant is also what raises `consentGranted` there, which is the trigger a
  // confirmed opt-in nurture sequence starts from — so this call is not merely
  // bookkeeping, it is what actually begins the sequence.
  //
  // Which makes it the forward that most needs to survive an outage: losing it
  // means somebody completed a double opt-in and is then never mailed, with the
  // pending record still saying they never confirmed.
  const payload: ForwardLeadInput = {
    email: normalised,
    source,
    consent: optIn,
    consentMethod: `magnet:${source}:confirmed`,
    // Still `confirmed`: the posture describes the funnel, not this moment.
    // Sending `implied` on the grant would relabel the route as one that never
    // asked twice, on the strength of somebody proving that it did.
    consentPolicy: 'confirmed',
    tags,
  };

  await ref.set(
    {
      source,
      email: normalised,
      confirmed: true,
      confirmedAt: FieldValue.serverTimestamp(),
      // Replaces whatever the pending write left, so the outbox now carries
      // the confirmed payload rather than the pending one.
      ...pendingOutbox(payload),
    },
    { merge: true },
  );

  attemptForwardAsync(`leads/${docId}`, payload);
}

/**
 * Records that a confirmed lead actually opened the magnet they signed up for.
 *
 * Purely local: nothing is forwarded, because a download is not a consent event
 * and the mailing system has no use for it. What it answers is the question the
 * signup count cannot — how many people who handed over an address went on to
 * read the thing. A wide gap between the two is an offer being oversold on the
 * page, which is a copy problem rather than a traffic problem, and the two look
 * identical if only signups are counted.
 *
 * Merge-only, and never creates: reaching here without a pending record means a
 * token outlived its lead, and writing a document with nothing but a download
 * flag on it would put a lead in the collection that was never captured.
 */
export async function markLeadDownloaded(
  source: LeadSource,
  email: string,
): Promise<void> {
  const docId = leadDocId(source, email);

  await adminFirestore
    .collection('leads')
    .doc(docId)
    .set(
      {
        downloaded: true,
        // First open, not most recent. The interesting interval is between
        // signing up and reading, and a later re-download would overwrite it.
        downloadedAt: FieldValue.serverTimestamp(),
      },
      // mergeFields alone, never alongside `merge` — Firestore rejects the pair
      // outright, and this call swallows its own errors, so the combination
      // would have failed silently on every download for ever.
      { mergeFields: ['downloaded', 'downloadedAt'] },
    );
}
