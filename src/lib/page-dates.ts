// src/lib/page-dates.ts
//
// When each hand-built page last changed, for <lastmod> in the sitemap.
//
// Google uses lastmod only while it stays believable: a date that moves on
// every fetch, or on every deploy, teaches it to ignore the whole sitemap. So
// these are fixed dates, one per page, set to the page's last real change.
// src/lib/__tests__/sitemap.test.ts compares each with the last commit to the
// page's file and fails if the page changed after its date: edit a page, bump
// its date here in the same commit.
//
// Seeded on 10 November 2026 from each page file's last commit.

export const PAGE_UPDATED: Readonly<Record<string, string>> = {
  '/': '2026-11-30',
  '/calculators': '2026-11-25',
  '/calculators/running': '2026-11-25',
  '/calculators/strength': '2026-11-25',
  '/calculators/general-health': '2026-11-25',
  '/calculators/body-fat-calculator': '2026-11-25',
  '/calculators/calorie-macronutrient-calculator': '2026-11-25',
  '/calculators/heart-rate-zone-calculator': '2026-11-25',
  '/calculators/one-rep-max-calculator': '2026-11-25',
  '/calculators/percentage-based-weight-calculator': '2026-11-25',
  '/calculators/powerlifting-score-calculator': '2026-11-25',
  '/calculators/pace-calculator': '2026-11-25',
  '/calculators/race-time-predictor': '2026-11-25',
  '/calculators/split-time-calculator': '2026-11-25',
  '/calculators/garmin-tcx-generator': '2026-11-25',
  '/calculators/week-planner': '2026-12-15',
  '/calculators/hyrox-pacer': '2026-11-25',
  '/calculators/strength-engine-test': '2026-12-15',
  '/score': '2026-12-21',
  '/free-hyrox-plan': '2026-12-31',
  '/january-reset': '2026-12-31',
  '/build-a-bigger-engine': '2026-12-15',
  '/app': '2026-12-31',
  '/app-terms': '2026-12-31',
  '/store': '2026-11-25',
  '/books': '2026-11-30',
  '/vdot': '2026-11-25',
  '/12-week-running-hyrox': '2026-11-25',
  '/privacy-policy': '2026-12-31',
  '/how-to-train-for-hyrox': '2026-11-30',
  '/hyrox-training-plan': '2026-11-30',
  '/hybrid-training-program': '2026-11-30',
  '/hyrox-rule-changes-2026': '2026-12-15',
  '/athx-2027': '2026-12-15',
  '/weigh-in': '2026-11-25',
  '/trail-quest': '2026-11-25',
  '/una': '2026-12-22',
  '/una/x-energy': '2026-12-22',
  '/una/nerdy-bits': '2026-12-22',
  '/una/x-run': '2026-12-22',
  '/una/x-ride': '2026-12-22',
  '/una/x-workout': '2026-12-22',
  '/una/hybrid-clock': '2026-12-22',
  '/una/glances': '2026-12-22',
  '/race': '2026-11-25',
  '/streak': '2026-11-25',
  '/trail': '2026-11-25',
  '/training': '2026-12-14',
  '/contact': '2026-11-25',
  '/shop-terms': '2026-12-15',
  '/terms': '2026-12-15',
  '/guides': '2026-11-25',
  '/guides/how-we-write': '2026-11-25',
  '/hyrox-glasgow-2027': '2026-12-15',
};
