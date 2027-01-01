// src/lib/magnets.ts
//
// Every lead magnet on the site, declared once.
//
// A magnet is a page that trades a file for an email address, and until now
// each one brought its own copy of the machinery to do it: a server action, an
// email template, a download route, a confirm page and a set of constants. The
// ATHX funnel came to 855 lines of that against 1,276 lines of actual page
// design, and it was not new code — 100 of its action's 155 lines, 91 of its
// email's 127 and 33 of its download route's 48 were identical to the race
// card's. Five files copied and edited per campaign is five chances to copy the
// wrong constant, and a magnet wired to another magnet's slug fails silently:
// leads file under the wrong funnel and the download gate rejects every token.
//
// So the parts that differ are data and the parts that do not are shared. A new
// campaign is an entry here, a PDF, and a page — the page being the only part
// that was ever the work.
//
// What is deliberately NOT here: the page itself. A generic landing page
// rendered from configuration would have made the ATHX pacing calculator
// impossible, and that calculator is the part of that page doing the
// persuading. Plumbing is generic; pages are bespoke.

import { parsePlannerInput, plannerQuery } from '@/lib/calculators/week-planner';
import { parseTestInput, testQuery } from '@/lib/calculators/strength-engine';
import { leadSegment, parseScoreInput, scoreQuery } from '@/lib/calculators/hybrid-score';
import { parseResetVersion, resetDownloadPath } from '@/lib/january-reset';

/**
 * How the asset reaches the person.
 *
 *   - `immediate` — single opt-in. The guide is sent straight away, and the
 *     address is recorded as consenting only if the form's unticked
 *     MarketingOptIn box was ticked.
 *   - `confirmed` — double opt-in. The email carries a signed link; clicking it
 *     unlocks the file, and grants consent if the box was ticked. Use this when the list will
 *     be sold to rather than merely nurtured: an address nobody verified is
 *     worth very little at launch.
 */
export type MagnetDelivery = 'immediate' | 'confirmed';

/** A file anyone may fetch, served from /public. Pairs with `immediate`. */
export interface PublicAsset {
  kind: 'public';
  /** Path under /public, leading slash included. */
  url: string;
}

/**
 * A file behind a signed token, living outside /public.
 *
 * The location is the gate: a static URL under /public would let anyone skip
 * the email, which is the entire funnel. Pairs with `confirmed`.
 */
export interface GatedAsset {
  kind: 'gated';
  /** Filename inside private/. */
  file: string;
  /** What the browser saves it as. */
  downloadFilename: string;
  /**
   * `inline` opens the file in the browser tab, which on a phone is where it
   * gets read; `attachment` drops it into Files, where it does not. Prefer
   * inline for anything meant to be read now, attachment for anything meant to
   * be printed.
   */
  disposition: 'inline' | 'attachment';
}

/**
 * A page built for this person from what they entered in the form: the week
 * planner's four weeks, say. Nothing secret, so it pairs with `immediate`. The
 * builder validates the fields and returns null when they are incomplete,
 * which the capture action reports instead of sending a broken link.
 */
export interface PersonalAsset {
  kind: 'personal';
  /** A path on this site, from the submitted form, or null. */
  url(form: { get(name: string): FormDataEntryValue | null }): string | null;
}

export type MagnetAsset = PublicAsset | GatedAsset | PersonalAsset;

/** The delivery email's copy and colour, which is all that differs between them. */
export interface MagnetEmailCopy {
  subject: string;
  heading: string;
  /** One paragraph under the heading, before the button. */
  intro: string;
  buttonLabel: string;
  /**
   * One genuinely useful thing, placed after the button.
   *
   * Not a pitch. Somebody who opens a guide they asked for and finds an advert
   * inside does not open the next email, and this is the first message a new
   * subscriber ever receives from us.
   */
  insight: string;
  /** Link label in the footer, pointing back at the funnel page. */
  footerLinkLabel: string;
  /** Completes "You are receiving this because ...". */
  reason: string;
  /** Accent colour: the header rule and the button. */
  accent: string;
  /**
   * Text on the accent. Stated rather than assumed: white on the ATHX orange is
   * 3.56:1, which a bold 16px button label does not clear, and every magnet
   * copied that button from the last one.
   */
  accentText: string;
  /** An extra line in the footer, where a funnel needs one. */
  disclaimer?: string;
}

export interface MagnetDefinition {
  /**
   * The funnel slug. Travels to the mailing system as the lead's `source`,
   * where it resolves to an intake route and decides which journey enrols the
   * subscriber. Must satisfy the shared slug rule — see isValidLeadSource.
   */
  slug: string;
  /** Internal label, for logs and the admin views. */
  name: string;
  /**
   * Tag carried into the mailing system alongside the automatic `route:` one.
   *
   * Hyphens, never underscores: the receiving end accepts `[a-z0-9:-]` and
   * silently drops anything else, so an underscored slug reused as a tag
   * arrives as no tag at all.
   */
  tag: string;
  /** The funnel page, for the email footer and the "ask again" links. */
  pagePath: string;
  /** Where a confirmation link lands. Required for `confirmed` delivery. */
  confirmPath?: string;
  /** Rate-limit bucket, so one funnel's traffic cannot exhaust another's. */
  rateLimitBucket: string;
  delivery: MagnetDelivery;
  asset: MagnetAsset;
  email: MagnetEmailCopy;
  /**
   * Fields and tags worked out from the submitted form, for a tool whose
   * result is worth segmenting on (the Hybrid Score's archetype and limiter).
   * Computed on the server from the answers, never read from the form as
   * results, so nobody can post a score they did not get. Tags follow the
   * `tag` rule; a lead carries five at most, this magnet's own included.
   */
  segment?(form: { get(name: string): FormDataEntryValue | null }): { extra: Record<string, unknown>; tags: string[] } | null;
}

// ---------------------------------------------------------------------------
// The registry
// ---------------------------------------------------------------------------

export const MAGNETS: readonly MagnetDefinition[] = [
  {
    slug: 'athx_2027_guide',
    name: 'What is ATHX? one-page guide',
    tag: 'athx-2027-guide',
    pagePath: '/athx-2027',
    confirmPath: '/athx-2027/confirm',
    rateLimitBucket: 'athx-guide',
    delivery: 'confirmed',
    asset: {
      kind: 'gated',
      file: 'what-is-athx.pdf',
      downloadFilename: 'What-Is-ATHX.pdf',
      disposition: 'inline',
    },
    email: {
      subject: 'One click and your ATHX guide is here',
      heading: 'One click and the guide is yours',
      intro:
        'You asked for the one-page guide to ATHX. Confirm your address below and it downloads straight away. We ask because it keeps this list to people who actually want to hear from us.',
      buttonLabel: 'Confirm and download the guide',
      insight:
        'One thing worth knowing before you even open it: in the Endurance Zone, only the ski distance scores. The run is a buy-in. Which means every second spent running is a second not spent scoring, and the usual advice to start easy costs you more than it saves.',
      footerLinkLabel: 'Work out your own Endurance Zone number',
      reason: 'you asked for the ATHX guide at',
      accent: '#ea580c',
      // Black, not white. See MagnetEmailCopy.accentText.
      accentText: '#0a0a0a',
      disclaimer:
        'Unofficial and independently produced. Not affiliated with or endorsed by ATHX Games.',
    },
  },
  {
    slug: 'hyrox_rules_card',
    name: 'HYROX 2026/27 race day rules card',
    tag: 'hyrox-rules-card-2026',
    pagePath: '/hyrox-rule-changes-2026',
    confirmPath: '/hyrox-rule-changes-2026/confirm',
    rateLimitBucket: 'race-card',
    delivery: 'confirmed',
    asset: {
      kind: 'gated',
      file: 'hyrox-race-day-card-fold.pdf',
      downloadFilename: 'HybridX-HYROX-2026-27-Race-Day-Rules-Card.pdf',
      // Printed and folded, not read on a phone.
      disposition: 'attachment',
    },
    email: {
      subject: 'Confirm your email to get the HYROX race day card',
      heading: 'Confirm your email to get the card',
      intro:
        'One click and the HYROX 2026/27 race day rules card is yours. We ask because it keeps our list to people who actually want to hear from us.',
      buttonLabel: 'Confirm and download the card',
      insight:
        'One thing you can act on before you even open it: for 2026/27, leaving any station unfinished is a disqualification rather than a time penalty. Do not leave a station until a judge confirms you are done.',
      footerLinkLabel: 'The full 2026/27 rule changes',
      reason: 'you requested the HYROX race day rules card at',
      accent: '#fadb5c',
      accentText: '#111111',
    },
  },
  {
    // Three pages from the paid Glasgow PDFs: the Guide's timeline (p5) and
    // station technique (p9), and the Pacing Pack's race cards (p8). Rebuilt
    // from private/shop-source/ if either PDF changes; see docs/shop-setup.md.
    slug: 'hyrox_glasgow_2027_sample',
    name: 'HYROX Glasgow 2027 free sample pages',
    tag: 'hyrox-glasgow-2027-sample',
    pagePath: '/hyrox-glasgow-2027',
    confirmPath: '/hyrox-glasgow-2027/sample',
    rateLimitBucket: 'glasgow-sample',
    delivery: 'confirmed',
    asset: {
      kind: 'gated',
      file: 'hyrox-glasgow-2027-sample.pdf',
      downloadFilename: 'HybridX-HYROX-Glasgow-2027-Sample.pdf',
      disposition: 'inline',
    },
    email: {
      subject: 'Confirm your email to get the HYROX Glasgow sample pages',
      heading: 'One click and the sample is yours',
      intro:
        'You asked for three sample pages from the HYROX Glasgow 2027 Preparation Guide and Pacing Pack: the 22-week timeline, technique and pacing for the first four stations, and the race cards. Confirm your address and they open straight away.',
      buttonLabel: 'Confirm and open the sample',
      insight:
        'One thing to take from the sample before race day: most time is lost in the second half, at the lunges and wall balls, by people who went too hard on the first three stations. Aim for even effort across the whole race rather than fast early splits.',
      footerLinkLabel: 'HYROX Glasgow 2027 guide and pacing pack',
      reason: 'you asked for the HYROX Glasgow 2027 sample pages at',
      accent: '#fadb5c',
      accentText: '#111111',
      disclaimer: 'HybridX is independent and not affiliated with, sponsored or endorsed by HYROX.',
    },
  },
  {
    slug: 'build_a_bigger_engine',
    name: 'Build a Bigger Engine VO2max guide',
    tag: 'vo2max-guide',
    pagePath: '/build-a-bigger-engine',
    rateLimitBucket: 'engine-guide',
    // Single opt-in: the guide arrives immediately rather than behind a
    // confirmation, and ongoing email only if the opt-in box was ticked.
    delivery: 'immediate',
    asset: {
      kind: 'public',
      url: '/build-a-bigger-engine/HybridX-Build-A-Bigger-Engine-VO2max-Guide.pdf',
    },
    email: {
      subject: 'Your free guide is here: Build a Bigger Engine',
      heading: 'Your free guide is here',
      intro:
        'Welcome in. This is the science of raising your VO2max for running and hybrid performance, written in plain language you can actually use this week. No jargon walls, no fluff.',
      buttonLabel: 'Download your guide',
      insight:
        'Short on time? Start with Section 4. It is the single highest leverage idea in the whole guide, and you can put it into your next session.',
      footerLinkLabel: 'hybridx.club',
      reason: 'you requested the free VO2max guide at',
      accent: '#C1121F',
      accentText: '#FBF5EF',
    },
  },
  {
    // The week planner's "email me this week and the next three". The asset is
    // the planner page itself, opened on this person's four weeks.
    slug: 'week_planner',
    name: 'Week planner: four weeks by email',
    tag: 'week-planner',
    pagePath: '/calculators/week-planner',
    rateLimitBucket: 'week-planner',
    delivery: 'immediate',
    asset: {
      kind: 'personal',
      url(form) {
        const input = parsePlannerInput((key) => {
          const v = form.get(key);
          return typeof v === 'string' ? v : null;
        });
        return input ? `/calculators/week-planner?${plannerQuery(input)}&weeks=4#plan` : null;
      },
    },
    email: {
      subject: 'Your four weeks of training',
      heading: 'Your four weeks are ready',
      intro:
        'Here is the week you planned, and the three after it. Weeks 1 to 3 build; week 4 is lighter on purpose. The page has a calendar file, so every session can sit in your diary.',
      buttonLabel: 'Open my four weeks',
      insight:
        'The rule the whole plan is built on: when strength and a run share a day, lift first, and leave at least 6 to 8 hours between heavy legs and a hard run. Move sessions around as life needs, but keep that one.',
      footerLinkLabel: 'Plan a different week',
      reason: 'you asked for your four-week plan at',
      accent: '#fadb5c',
      accentText: '#111111',
    },
  },
  {
    // The strength and engine test's "email me my result and the eight weeks".
    // The asset is the test page, reopened on this person's answers.
    slug: 'strength_engine_test',
    name: 'Strength and engine test: result by email',
    tag: 'strength-engine-test',
    pagePath: '/calculators/strength-engine-test',
    rateLimitBucket: 'strength-engine-test',
    delivery: 'immediate',
    asset: {
      kind: 'personal',
      url(form) {
        const input = parseTestInput((key) => {
          const v = form.get(key);
          return typeof v === 'string' ? v : null;
        });
        return input ? `/calculators/strength-engine-test?${testQuery(input)}#result` : null;
      },
    },
    email: {
      subject: 'Your strength and engine result',
      heading: 'Your result, and your eight weeks',
      intro:
        'Here is your strength and engine result, with the eight weeks that go with it. Keep it: in week 8 you retest the same lifts and your 5 km, and the page shows you what moved.',
      buttonLabel: 'Open my result',
      insight:
        'Never test a true one-rep max for this. A clean set of 3 to 8 reps tells you almost as much, with a fraction of the risk, and you can repeat it every eight weeks.',
      footerLinkLabel: 'Take the test again',
      reason: 'you asked for your strength and engine result at',
      accent: '#fadb5c',
      accentText: '#111111',
    },
  },
  {
    // The Hybrid Score (/score), the Instagram funnel. The score and the
    // archetype are free; the email unlocks the chart and the breakdown, and
    // the emailed link reopens the same report.
    slug: 'hybrid_score',
    name: 'Hybrid Athlete Score: full report',
    tag: 'hybrid-score',
    pagePath: '/score',
    rateLimitBucket: 'hybrid-score',
    delivery: 'immediate',
    asset: {
      kind: 'personal',
      url(form) {
        const input = parseScoreInput((key) => {
          const v = form.get(key);
          return typeof v === 'string' ? v : null;
        });
        return input ? `/score?${scoreQuery(input)}&view=report#report` : null;
      },
    },
    segment(form) {
      const input = parseScoreInput((key) => {
        const v = form.get(key);
        return typeof v === 'string' ? v : null;
      });
      return input ? leadSegment(input) : null;
    },
    email: {
      subject: 'Your Hybrid Score report',
      heading: 'Your full Hybrid Score report',
      intro:
        'Here is your report: the spider chart across all six benchmarks, your biggest limiter and what to do about it, and the focus for your archetype. Keep the link; retest in 8 weeks and see what moved.',
      buttonLabel: 'Open my report',
      insight:
        'Train the limiter, hold the rest. Two focused sessions a week on your lowest axis will move your overall score further than another session on the one you are already good at.',
      footerLinkLabel: 'Work out your score again',
      reason: 'you asked for your Hybrid Score report at',
      accent: '#fadb5c',
      accentText: '#111111',
    },
  },
  {
    // January Reset (/january-reset): one giveaway in two versions, home and gym.
    // The email opens a page holding that version's phone and A4 files, because
    // the template has one button. Both files are free to share, so nothing is gated.
    // The follow-up journey is attached to this slug and these tags: don't change them.
    slug: 'january_reset',
    name: 'January Reset 2027',
    tag: 'january-reset',
    pagePath: '/january-reset',
    rateLimitBucket: 'january-reset',
    delivery: 'immediate',
    asset: {
      kind: 'personal',
      url(form) {
        const version = parseResetVersion(form.get('version'));
        return version ? resetDownloadPath(version) : null;
      },
    },
    segment(form) {
      const version = parseResetVersion(form.get('version'));
      return version ? { extra: { version }, tags: [`january-reset-${version}`] } : null;
    },
    email: {
      subject: 'Your January Reset',
      heading: 'Your January Reset is ready',
      intro:
        'This link opens the version you chose, with one file for your phone and one to print on A4. Day 1 is 1 January, and you can start on any day. Turn to the page for today and begin there.',
      buttonLabel: 'Get my January Reset',
      insight:
        'Choose the time of day you will train before you start, and keep it the same all month. If you miss a day, carry on from the next one. There is nothing to catch up on.',
      footerLinkLabel: 'See the home and gym versions',
      reason: 'you asked for January Reset at',
      accent: '#fadb5c',
      accentText: '#111111',
      disclaimer: 'January Reset is general information for healthy adults and not medical advice.',
    },
  },
] as const;

// ---------------------------------------------------------------------------
// Lookup
// ---------------------------------------------------------------------------

const BY_SLUG = new Map(MAGNETS.map((m) => [m.slug, m]));

export function getMagnet(slug: string): MagnetDefinition | undefined {
  return BY_SLUG.get(slug);
}

/**
 * Look a magnet up, or throw.
 *
 * Used where there is nothing sensible to do without one — a download route
 * cannot serve an unknown file, and a capture form cannot deliver an unknown
 * guide. Unlike a funnel slug, which is captured even when unrecognised because
 * the lead is worth more than the classification, an unknown magnet means the
 * page is wired to something that does not exist. That is a deploy-time mistake
 * and should be loud.
 */
export function requireMagnet(slug: string): MagnetDefinition {
  const magnet = BY_SLUG.get(slug);
  if (!magnet) {
    throw new Error(
      `Unknown magnet "${slug}". Add it to src/lib/magnets.ts before wiring a page to it.`,
    );
  }
  return magnet;
}

/** Every gated magnet's download path, in one place so the route and the pages agree. */
export function magnetDownloadPath(slug: string, token: string): string {
  return `/api/magnet/${encodeURIComponent(slug)}/download?token=${encodeURIComponent(token)}`;
}

/**
 * Where the asset actually lives for this person.
 *
 * A public asset is the same URL for everyone; a gated one is a signed,
 * per-address link. Callers ask this rather than branching on `asset.kind`
 * themselves, so a magnet switched from public to gated needs no other change.
 */
export function magnetAssetUrl(magnet: MagnetDefinition, token: string | null): string {
  if (magnet.asset.kind === 'public') return magnet.asset.url;
  if (magnet.asset.kind === 'personal') {
    throw new Error(`Magnet "${magnet.slug}" is built per person: use its asset.url(form).`);
  }
  if (!token) {
    throw new Error(`Magnet "${magnet.slug}" is gated and needs a token to build a link.`);
  }
  return magnetDownloadPath(magnet.slug, token);
}

/** The confirm path, asserted rather than assumed — a confirmed magnet must have one. */
export function magnetConfirmPath(magnet: MagnetDefinition): string {
  if (!magnet.confirmPath) {
    throw new Error(
      `Magnet "${magnet.slug}" uses confirmed opt-in but declares no confirmPath.`,
    );
  }
  return magnet.confirmPath;
}
