
import { MetadataRoute } from 'next';
import { SHOP_EVENTS } from '@/lib/shop/config';
import { salesState } from '@/lib/shop/env';
import { listPublishedGuides } from '@/lib/guides/store';
import { PAGE_UPDATED } from '@/lib/page-dates';

/*
 * The sitemap Google Search Console reads at https://hybridx.club/sitemap.xml
 * (robots.ts points at it).
 *
 * What belongs here: every page meant to appear in search, once, on the host it
 * canonicalises to. What does not: noindex pages (/start, the confirm pages, the
 * shop's thanks, sample and resend pages, /d/<token>, /admin), per-order pages,
 * and /12-week-hyrox (retired: it redirects to /free-hyrox-plan).
 *
 * /race, /streak and /trail are listed like any other page: their canonical is
 * the hybridx.club address. They once named race., streak. and trail.hybridx.club,
 * which have no DNS record, and were left out of this file because of it.
 * src/lib/__tests__/sitemap.test.ts fails if a new page is neither listed nor
 * deliberately left out.
 *
 * Articles (/guides/<slug>) come from Firestore, published ones only, each with
 * the date it last changed. The hand-built pages carry a fixed date each, from
 * src/lib/page-dates.ts, never "now": they once said "now" on every fetch, and
 * Google ignores a lastmod that is never true, for the whole sitemap. A test
 * keeps each date at or after the page file's last commit. If Firestore cannot
 * be read, the sitemap is served without the articles rather than not at all.
 */

// Served by src/app/sitemap.xml/route.ts, per request and never while the site
// is built: the articles come from Firestore, which the build cannot read.
// That route sets the CDN caching.

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const baseUrl = 'https://hybridx.club';

  // Define all static routes
  const routes: MetadataRoute.Sitemap = [
    {
      url: baseUrl,
      changeFrequency: 'weekly' as const,
      priority: 1.0,
    },
    {
      url: `${baseUrl}/calculators`,
      changeFrequency: 'monthly' as const,
      priority: 0.9,
    },
    {
      url: `${baseUrl}/calculators/running`,
      changeFrequency: 'monthly' as const,
      priority: 0.8,
    },
    {
      url: `${baseUrl}/calculators/strength`,
      changeFrequency: 'monthly' as const,
      priority: 0.8,
    },
    {
      url: `${baseUrl}/calculators/general-health`,
      changeFrequency: 'monthly' as const,
      priority: 0.8,
    },
    {
      url: `${baseUrl}/calculators/body-fat-calculator`,
      changeFrequency: 'monthly' as const,
      priority: 0.7,
    },
    {
      url: `${baseUrl}/calculators/calorie-macronutrient-calculator`,
      changeFrequency: 'monthly' as const,
      priority: 0.7,
    },
    {
      url: `${baseUrl}/calculators/heart-rate-zone-calculator`,
      changeFrequency: 'monthly' as const,
      priority: 0.7,
    },
    {
      url: `${baseUrl}/calculators/one-rep-max-calculator`,
      changeFrequency: 'monthly' as const,
      priority: 0.7,
    },
    {
      url: `${baseUrl}/calculators/percentage-based-weight-calculator`,
      changeFrequency: 'monthly' as const,
      priority: 0.7,
    },
    {
      url: `${baseUrl}/calculators/powerlifting-score-calculator`,
      changeFrequency: 'monthly' as const,
      priority: 0.7,
    },
    {
      url: `${baseUrl}/calculators/pace-calculator`,
      changeFrequency: 'monthly' as const,
      priority: 0.7,
    },
    {
      url: `${baseUrl}/calculators/race-time-predictor`,
      changeFrequency: 'monthly' as const,
      priority: 0.7,
    },
    {
      url: `${baseUrl}/calculators/split-time-calculator`,
      changeFrequency: 'monthly' as const,
      priority: 0.7,
    },
    {
      url: `${baseUrl}/calculators/garmin-tcx-generator`,
      changeFrequency: 'monthly' as const,
      priority: 0.7,
    },
    {
      url: `${baseUrl}/free-hyrox-plan`,
      changeFrequency: 'weekly' as const,
      priority: 0.9,
    },
    {
      // Its /download page is deliberately absent: it is where the email's button goes, and carries noindex.
      url: `${baseUrl}/january-reset`,
      changeFrequency: 'weekly' as const,
      priority: 0.9,
    },
    {
      url: `${baseUrl}/build-a-bigger-engine`,
      changeFrequency: 'weekly' as const,
      priority: 0.9,
    },
    {
      url: `${baseUrl}/app`,
      changeFrequency: 'weekly' as const,
      priority: 0.9,
    },
    {
      url: `${baseUrl}/store`,
      changeFrequency: 'weekly' as const,
      priority: 0.8,
    },
    {
      url: `${baseUrl}/books`,
      changeFrequency: 'monthly' as const,
      priority: 0.7,
    },
    {
      url: `${baseUrl}/vdot`,
      changeFrequency: 'monthly' as const,
      priority: 0.7,
    },
    {
      url: `${baseUrl}/calculators/week-planner`,
      changeFrequency: 'monthly' as const,
      priority: 0.8,
    },
    {
      url: `${baseUrl}/calculators/hyrox-pacer`,
      changeFrequency: 'monthly' as const,
      priority: 0.85,
    },
    {
      url: `${baseUrl}/score`,
      changeFrequency: 'monthly' as const,
      priority: 0.8,
    },
    {
      url: `${baseUrl}/calculators/strength-engine-test`,
      changeFrequency: 'monthly' as const,
      priority: 0.8,
    },
    {
      url: `${baseUrl}/12-week-running-hyrox`,
      changeFrequency: 'monthly' as const,
      priority: 0.8,
    },
    {
      url: `${baseUrl}/privacy-policy`,
      changeFrequency: 'yearly' as const,
      priority: 0.3,
    },
    // ── AI-answerable guide pages ─────────────────────────────────────────
    {
      url: `${baseUrl}/how-to-train-for-hyrox`,
      changeFrequency: 'monthly' as const,
      priority: 0.95,
    },
    {
      url: `${baseUrl}/hyrox-training-plan`,
      changeFrequency: 'monthly' as const,
      priority: 0.95,
    },
    {
      url: `${baseUrl}/hybrid-training-program`,
      changeFrequency: 'monthly' as const,
      priority: 0.9,
    },
    {
      url: `${baseUrl}/hyrox-rule-changes-2026`,
      changeFrequency: 'monthly' as const,
      priority: 0.95,
    },
    {
      // The ATHX 2027 page (guide, calculator and books). Its /confirm page is deliberately
      // absent: it is a per-address utility page and carries noindex.
      url: `${baseUrl}/athx-2027`,
      changeFrequency: 'weekly' as const,
      priority: 0.9,
    },
    {
      // X Weigh-in for UNA Watch.
      url: `${baseUrl}/weigh-in`,
      changeFrequency: 'monthly' as const,
      priority: 0.8,
    },
    {
      // Trail Quest for UNA Watch.
      url: `${baseUrl}/trail-quest`,
      changeFrequency: 'monthly' as const,
      priority: 0.8,
    },
    {
      // The X family: the linked HybridX apps for UNA Watch, and the method
      // behind their numbers.
      url: `${baseUrl}/una`,
      changeFrequency: 'monthly' as const,
      priority: 0.85,
    },
    {
      // The three single-app pages for UNA Watch.
      url: `${baseUrl}/race`,
      changeFrequency: 'monthly' as const,
      priority: 0.75,
    },
    {
      url: `${baseUrl}/streak`,
      changeFrequency: 'monthly' as const,
      priority: 0.75,
    },
    {
      url: `${baseUrl}/trail`,
      changeFrequency: 'monthly' as const,
      priority: 0.75,
    },
    {
      // X Energy: Energy, sleep and readiness.
      url: `${baseUrl}/una/x-energy`,
      changeFrequency: 'monthly' as const,
      priority: 0.75,
    },
    ...['x-run', 'x-ride', 'x-workout', 'hybrid-clock', 'glances'].map((page) => ({
      url: `${baseUrl}/una/${page}`,
      changeFrequency: 'monthly' as const,
      priority: 0.7,
    })),
    {
      url: `${baseUrl}/una/nerdy-bits`,
      changeFrequency: 'monthly' as const,
      priority: 0.7,
    },
    {
      // X Training: 10K, Half Marathon & 8-week VO2max running plans for UNA Watch.
      url: `${baseUrl}/training`,
      changeFrequency: 'monthly' as const,
      priority: 0.85,
    },
    {
      url: `${baseUrl}/contact`,
      changeFrequency: 'yearly' as const,
      priority: 0.4,
    },
    {
      url: `${baseUrl}/shop-terms`,
      changeFrequency: 'yearly' as const,
      priority: 0.3,
    },
    {
      url: `${baseUrl}/terms`,
      changeFrequency: 'yearly' as const,
      priority: 0.3,
    },
    {
      url: `${baseUrl}/app-terms`,
      changeFrequency: 'yearly' as const,
      priority: 0.3,
    },
  ];

  // The guides hub, how they are written, and every published article.
  routes.push(
    { url: `${baseUrl}/guides`, changeFrequency: 'weekly', priority: 0.8 },
    { url: `${baseUrl}/guides/how-we-write`, changeFrequency: 'yearly', priority: 0.3 },
  );
  let newestGuide: string | undefined;
  try {
    for (const guide of await listPublishedGuides()) {
      if (!newestGuide || guide.updatedAt > newestGuide) newestGuide = guide.updatedAt;
      routes.push({
        url: `${baseUrl}/guides/${guide.slug}`,
        lastModified: guide.updatedAt,
        changeFrequency: 'monthly',
        priority: 0.6,
      });
    }
  } catch (error) {
    console.error('[sitemap] articles left out, Firestore unavailable:', error instanceof Error ? error.message : error);
  }

  // Shop pages, while their sales are open. Thanks and download pages are
  // per-order and never listed.
  for (const event of SHOP_EVENTS) {
    if (salesState(event) !== 'open') continue;
    routes.push({
      url: `${baseUrl}${event.path}`,
      changeFrequency: 'weekly' as const,
      priority: 0.9,
    });
  }

  // Hand-built pages carry the date they last changed (src/lib/page-dates.ts);
  // the hub changes whenever an article does.
  return routes.map((r) => {
    if (r.lastModified) return r;
    const path = r.url.slice(baseUrl.length) || '/';
    const dates = [PAGE_UPDATED[path], path === '/guides' ? newestGuide : undefined].filter((d): d is string => !!d).sort();
    return dates.length ? { ...r, lastModified: dates[dates.length - 1] } : r;
  });
}
