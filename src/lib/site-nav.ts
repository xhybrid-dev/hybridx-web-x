// The site's navigation, in one place: the header, the mobile drawer and the footer
// read it, and src/lib/__tests__/site-nav.test.ts checks that no page in the
// sitemap is left out of all of them.
//
// A page that sits outside the header and the footer is found only through
// links in other pages' copy, which is how the paid Glasgow shop, the ATHX 2027
// page and the three HYROX tools came to be reachable from almost nowhere.

import { SHOP_EVENTS } from '@/lib/shop/config';
import { salesState } from '@/lib/shop/env';
import { APP_LOGIN_URL } from '@/lib/app-links';

export interface NavLink {
  label: string;
  href: string;
  /** One line under the label in the mobile menu: what the athlete gets there. Required in the header (site-nav.test.ts). */
  blurb?: string;
  /** YYYY-MM-DD the page joined the menu. It carries a "New" badge for NEW_FOR_DAYS after. */
  addedOn?: string;
}

export interface NavGroup {
  label: string;
  /** One line under the section in the mobile menu: who it is for. */
  description?: string;
  links: NavLink[];
}

export type NavEntry = ({ kind: 'link' } & NavLink) | ({ kind: 'group' } & NavGroup);

/** How long a page added to the menu shows as "New". */
export const NEW_FOR_DAYS = 45;
/** At most this many links in one header section: past it, the page belongs on a hub (like /calculators) instead. */
export const MAX_GROUP_LINKS = 9;

export function isNew(link: Pick<NavLink, 'addedOn'>, now = new Date()): boolean {
  if (!link.addedOn) return false;
  const age = now.getTime() - Date.parse(`${link.addedOn}T00:00:00Z`);
  return age >= 0 && age < NEW_FOR_DAYS * 86_400_000;
}

/** The shop's event pages that are on sale, so a closed or unopened shop is never advertised. */
export function openShopLinks(now = new Date()): NavLink[] {
  return SHOP_EVENTS.filter((event) => salesState(event, now) === 'open').map((event) => ({
    label: `${event.name} Packs`,
    href: event.path,
    blurb: `Race-specific PDF packs for ${event.name}`,
  }));
}

/**
 * The header and the mobile menu, grouped by what the athlete came to do.
 * Adding a page: see docs/navigation.md.
 */
export function primaryNav(now = new Date()): NavEntry[] {
  return [
    {
      kind: 'group',
      label: 'Plans',
      description: 'Free and paid HYROX and hybrid plans',
      links: [
        { label: 'Find Your Plan', href: '/start', blurb: 'A few questions, then the plan that fits you' },
        { label: 'January Reset', href: '/january-reset', blurb: 'A free 31-day plan, for home or the gym', addedOn: '2026-12-31' },
        { label: 'Free 12-Week HYROX Plan (PDF)', href: '/free-hyrox-plan', blurb: 'The full 12 weeks as a free PDF' },
        { label: '12-Week HYROX Running Plan', href: '/12-week-running-hyrox', blurb: 'The running side, dated to your race' },
        { label: 'Free VO2max Guide', href: '/build-a-bigger-engine', blurb: 'Build a bigger aerobic engine' },
      ],
    },
    {
      kind: 'group',
      label: 'Tools',
      description: 'Free calculators for pacing and planning',
      links: [
        { label: 'Hybrid Athlete Score', href: '/score', blurb: 'Your 0 to 100 score and weakest link', addedOn: '2026-12-21' },
        { label: 'HYROX Pacer', href: '/calculators/hyrox-pacer', blurb: 'Splits for every run and station' },
        { label: 'Hybrid Week Planner', href: '/calculators/week-planner', blurb: 'Your training week, laid out' },
        { label: 'Strength & Engine Test', href: '/calculators/strength-engine-test', blurb: 'Find your weakest link' },
        { label: 'VDOT Calculator', href: '/vdot', blurb: 'Training paces from a recent race' },
        { label: 'Treadmill FIT/TCX Generator', href: '/calculators/garmin-tcx-generator', blurb: 'Treadmill runs into Garmin and Strava' },
        { label: 'Running Calculators', href: '/calculators/running', blurb: 'Pace, splits and race predictions' },
        { label: 'Strength Calculators', href: '/calculators/strength', blurb: 'One-rep max, loads and percentages' },
        { label: 'All Calculators & Tools', href: '/calculators', blurb: 'Everything in one place' },
      ],
    },
    {
      kind: 'group',
      label: 'Guides',
      description: 'How to train, the rules, race know-how',
      links: [
        { label: 'All Guides', href: '/guides', blurb: 'Short answers to training questions' },
        { label: 'How to Train for HYROX', href: '/how-to-train-for-hyrox', blurb: 'The whole approach, start to finish' },
        { label: '12-Week Plan Structure', href: '/hyrox-training-plan', blurb: 'How the 12 weeks are built' },
        { label: '2026/27 Rule Changes', href: '/hyrox-rule-changes-2026', blurb: 'What changed this season' },
        { label: 'Hybrid Training Programme', href: '/hybrid-training-program', blurb: 'Running and strength, together' },
        { label: 'ATHX 2027 Guide', href: '/athx-2027', blurb: 'The three zones and how to prepare' },
      ],
    },
    {
      kind: 'group',
      label: 'Shop',
      description: 'Race packs, books and kit',
      links: [
        ...openShopLinks(now),
        { label: 'Training Books', href: '/books', blurb: 'HYROX, ATHX and ultra training' },
        { label: 'Apparel & Gear', href: '/store', blurb: 'HybridX kit' },
      ],
    },
    { kind: 'link', label: 'The App', href: '/app', blurb: 'Daily workouts lined up to your race date' },
    { kind: 'link', label: 'UNA Watch', href: '/una', blurb: 'Free X apps for the UNA Watch' },
  ];
}

export function footerColumns(now = new Date()): NavGroup[] {
  return [
    {
      label: 'Training & Plans',
      links: [
        { label: 'Free 12-Week HYROX Plan', href: '/free-hyrox-plan' },
        { label: 'January Reset', href: '/january-reset' },
        { label: '12-Week HYROX Running Plan', href: '/12-week-running-hyrox' },
        { label: 'Find Your Plan', href: '/start' },
        { label: 'All Guides', href: '/guides' },
        { label: '2026/27 Rule Changes', href: '/hyrox-rule-changes-2026' },
        { label: 'How to Train for HYROX', href: '/how-to-train-for-hyrox' },
        { label: '12-Week Plan Structure', href: '/hyrox-training-plan' },
        { label: 'Hybrid Training Programme', href: '/hybrid-training-program' },
        { label: 'Free VO2max Guide', href: '/build-a-bigger-engine' },
        { label: 'ATHX 2027 Guide', href: '/athx-2027' },
      ],
    },
    {
      label: 'Free Tools',
      links: [
        { label: 'All Calculators & Tools', href: '/calculators' },
        { label: 'Hybrid Athlete Score', href: '/score' },
        { label: 'HYROX Pacer', href: '/calculators/hyrox-pacer' },
        { label: 'Hybrid Week Planner', href: '/calculators/week-planner' },
        { label: 'Strength & Engine Test', href: '/calculators/strength-engine-test' },
        { label: 'VDOT Calculator', href: '/vdot' },
        { label: 'Treadmill FIT/TCX Generator', href: '/calculators/garmin-tcx-generator' },
        { label: 'Race Time Predictor', href: '/calculators/race-time-predictor' },
        { label: 'Running Calculators', href: '/calculators/running' },
        { label: 'Strength Calculators', href: '/calculators/strength' },
        { label: 'Health & Nutrition Calculators', href: '/calculators/general-health' },
      ],
    },
    {
      label: 'Shop & Apps',
      links: [
        { label: 'The App: £5/mo', href: '/app' },
        { label: 'Member Log In', href: APP_LOGIN_URL },
        ...openShopLinks(now),
        { label: 'Training Books', href: '/books' },
        { label: 'Apparel & Gear', href: '/store' },
        { label: 'Resend a Download Link', href: '/resend' },
        { label: 'UNA Watch Apps (X Family)', href: '/una' },
        { label: 'X Training for UNA Watch', href: '/training' },
      ],
    },
    {
      label: 'HybridX',
      links: [
        { label: 'How Our Guides Are Written', href: '/guides/how-we-write' },
        { label: 'Contact & Support', href: '/contact' },
        { label: 'FAQ', href: '/#faq' },
        { label: 'Privacy Policy', href: '/privacy-policy' },
        { label: 'Terms of Use', href: '/terms' },
        { label: 'App Terms', href: '/app-terms' },
        { label: 'Shop Terms', href: '/shop-terms' },
      ],
    },
  ];
}
