# Project notes for Claude

## Infrastructure

- **Firebase project ID:** `hybridx-hub`
- **Firebase App Hosting backend name:** `hybridx-web-x` (region `europe-west4`)
  - Public URL: `https://hybridx.club`
  - Used as `--backend hybridx-web-x` for `firebase apphosting:secrets:grantaccess`.
  - An older backend, `studio` (`us-central1`, repository `gymtrackpage-HybridX-web`), still
    exists with automatic rollouts disabled. It is not the live site: granting a secret to
    it does nothing for the build that matters.
  - Confirm with `firebase apphosting:backends:list --project hybridx-hub` if a deploy
    ever shows more than one backend.
- The **app** lives in a *separate* Firebase project, `hyroxedgeai`
  (`app.hybridx.club`). The two are joined only by the marketing bridge, so a
  secret set in one project does not exist in the other. Values that appear in
  both — `CRON_SECRET` in particular — are deliberately *different* values.

## Deploy gotchas

- **A missing or inaccessible secret fails the whole build**, not just the feature
  that reads it. `apphosting.yaml` resolves every `secret:` binding before the app
  is built, stops at the first one it cannot read, and reports
  `fah/misconfigured-secret`. So nothing in the deploy ships — not the change you
  were making, not anything merged alongside it.

  Adding a `secret:` entry to `apphosting.yaml` is **two** further steps, both easy
  to forget because the build is green until the moment the entry lands:

  ```bash
  # 1. create the secret value in THIS project
  echo -n "<value>" | firebase apphosting:secrets:set SECRET_NAME --project hybridx-hub
  # 2. grant the App Hosting backend read access
  firebase apphosting:secrets:grantaccess SECRET_NAME --project hybridx-hub --backend hybridx-web-x
  ```

  `grantaccess` takes a comma-separated list, so several can be granted in one call.
  When adding more than one secret in a change, create and grant them **all** before
  redeploying — otherwise the build simply fails on the next one in the file.

- **`CRON_SECRET` must match the Cloud Scheduler job's header, exactly.**
  `/api/cron/marketing-maintenance` compares `authorization` against
  `` `Bearer ${process.env.CRON_SECRET}` `` as a plain string. The scheduler job
  carries a literal token typed in at creation time — it is *not* a Secret Manager
  reference — so rotating the secret without updating the job leaves the endpoint
  returning 401 on every run, with no error anywhere except the job's history. The
  lead outbox stops draining and the complainant mirror goes stale, both silently.

  Rotate both together:

  ```bash
  SECRET=$(openssl rand -hex 32)
  echo -n "$SECRET" | firebase apphosting:secrets:set CRON_SECRET --project hybridx-hub
  gcloud scheduler jobs update http marketing-maintenance \
    --update-headers="Authorization=Bearer $SECRET" \
    --location=us-central1 --project=hybridx-hub
  ```

- **The build's TypeScript check needs more than Node's default heap.** The full
  check uses about 2 GB, Node's default ceiling there, and the build fails with
  "JavaScript heap out of memory" during "Running TypeScript". `apphosting.yaml`
  sets `NODE_OPTIONS=--max-old-space-size=3072` for the build only; build locally
  with the same (`NODE_OPTIONS=--max-old-space-size=3072 npm run build`).

- **The build uses webpack, not Turbopack** (`next build --webpack` in
  `package.json`). On 12 November 2026 Turbopack in Next 16.2.1 began failing
  every `next/font/google` font with "next/font/google queries have exactly one
  entry", on App Hosting and locally, with no change in the repo. Try
  Turbopack again only after a Next upgrade, with a local build first.

- **`next/font/google` can fail the deploy build while the local one passes.**
  On 20 November 2026 App Hosting's build died with "Cannot read properties of
  null (reading '1')" in `next/font` on `src/components/una/fonts.ts` and
  `src/components/trail/fonts.ts`: Google returned a font URL with no file
  extension and Next's loader reads the extension unguarded. The response
  varies by where it is asked, so a green local build proves nothing. Those two
  files now use `next/font/local` with latin woff2 files in `src/fonts/`
  (recipe in its README), and so does `src/components/weighin/fonts.ts`, which
  failed the same way on 24 November. If another file fails the same way,
  self-host it too. Declare local fonts under unique names (`unaInter`, not `inter`): the
  family name is the variable's name, and CSS family names are case-insensitive,
  so `inter` would merge with the site's Google `Inter`.

- **Security headers live in `security-headers.js`, applied from `next.config.js`;
  there is no `middleware.ts`.** A middleware file at the repository root is
  ignored by Next when the app is under `src/app`, so the old one never ran: the
  live site sent none of its headers, the 50/50 plan finder split never split
  (every visit was the plan finder), and the subdomain rewrites for
  race./streak./trail. were dead (those hosts have no DNS). All of that is gone;
  `/home-control` redirects to `/` and `PLAN_FINDER_MODE` is `"on"`. If one is
  ever needed again it goes in `src/` (`src/middleware.ts`, or `src/proxy.ts` on
  Next 16), `plan-finder-launch.test.ts` fails on a root file, and it must not
  make `/` uncacheable or serve crawlers a different homepage. The full CSP is
  report-only (`/api/csp-report` logs what browsers would have blocked); move it
  to enforcing only after the log has been quiet for a week. A page whose URL is
  a secret (`/d/<token>`, a shop `/thanks`) gets `no-referrer`, `no-store` and
  `noindex` from the same file, and `security-headers.test.ts` checks every
  `SHOP_EVENTS` path is covered.

- **`LEAD_BRIDGE_SECRET` is not interchangeable with `CRON_SECRET`.** The bridge
  credential authorises pushing leads into the mailing system; the cron credential
  only authorises running maintenance. A scheduler job should not be able to do the
  former by holding the latter, which is why they are separate secrets.

## Adding a lead magnet or campaign

A magnet is a page that trades a file for an email address. All three on the site
run on one set of machinery, declared in `src/lib/magnets.ts`; adding one is an
entry there plus the page. It used to be five copied files per funnel, which is
how a magnet ends up wired to another magnet's slug — leads filing under the
wrong funnel while every download token is rejected, with nothing that looks
broken.

1. **Add the entry** to `MAGNETS` in `src/lib/magnets.ts`. `delivery: 'confirmed'`
   pairs with a gated asset in `private/`; `delivery: 'immediate'` pairs with a
   public one under `public/`. `src/lib/__tests__/magnets.test.ts` checks the
   pairing, the slug and tag rules, that the file exists, and that the email
   button clears 4.5:1 against its accent.
2. **Build the page.** Pages are deliberately bespoke — a generic renderer would
   have made the ATHX pacing calculator impossible. Use `useMagnetCapture(slug,
   placement)` for the form behaviour and write your own markup; see
   `src/components/athx/AthxGuideForm.tsx` for the shortest example. Put
   `<MarketingOptIn>` in the form and say the file comes either way: the box
   is unticked, and only a tick lets the mailing system mail the lead
   (`marketing-opt-in.test.tsx` lists every lead form).
3. **Confirmed opt-in only**: add a confirm page that renders a component
   calling `confirmMagnet.bind(null, slug)`. It must *not* confirm on render —
   Outlook Safe Links and Gmail prefetch every URL in an inbound message, so a
   GET that grants consent is a double opt-in a scanner can complete.
4. **Nothing to do in the app repo.** The mailing system auto-registers an
   unseen slug on the first lead, and `/admin/marketing/routes` gives it a
   label, tags and a journey. Declaring it in that repo's `sources.ts` is
   optional and only worth it for a funnel meant to be permanent.

The campaign itself is built in the console at `/admin/marketing/studio` on
app.hybridx.club — describe it, review the drafts, test-send, activate. Naming
the funnel in the prompt narrows the journey to that route.
`scripts/seed-journeys.ts` exists for the drips that predate the console; a new
campaign does not need it.

## Guides (`/guides`) and the facts registry

The plan, the decisions behind it and the build order are in
`docs/content-engine-plan.md`: three short, one-point articles a week,
AI-drafted, reviewed and approved by Jon before publishing.

- **Sitemap dates:** hand-built pages take `<lastmod>` from `src/lib/page-dates.ts`. Edit a page, bump its date in the same commit; `sitemap.test.ts` fails otherwise.
- **Articles live in Firestore** (`guides`, with every revision copied to
  `guideRevisions`), never in the repo, so publishing needs no build. They are
  read at request time only: the guide pages and the sitemap (`src/lib/sitemap.ts`, served with CDN caching by `src/app/sitemap.xml/route.ts`) are
  `force-dynamic`, and nothing may read Firestore during a build. The build has
  no credentials, and the sitemap once tried to while being prerendered.
- **An article is typed blocks** (`src/lib/guides/types.ts`), never HTML or MDX.
  Text carries only bold, italic and links, and links only to pages in
  `src/lib/guides/topics.ts`. To make a new page linkable, add it there; the
  test fails if it is not also in the sitemap.
- **Preview without Firestore:** `GUIDES_FIXTURES=1 npm run dev` serves the two
  sample articles in `src/lib/guides/fixtures.ts`. The dev server can report a
  hydration error on the static `/guides/how-we-write`; a production build does
  not.
- **Facts come from `src/lib/facts/`:** HYROX loads (confirmed against the
  2026/27 rulebook by Jon), price, the 14-day trial, the athlete count and its
  wording, and the `NOT_CLAIMED` list. `facts.test.ts` scans the whole site's
  copy and fails on a trial length, a monthly price or an athlete count that
  disagrees, on "most affordable" (the line is "very affordable"), and on the
  2,000 described as app users.
- **Byline:** by HybridX, reviewed by Jon Lee, HybridX trainer.
  `/guides/how-we-write` describes the process, so change it whenever the
  process changes.
- **Review happens in `/admin/guides`.** Rules are in `src/lib/guides/review.ts`
  and slots in `slots.ts`: Monday, Wednesday and Friday at 07:00 UK time, one
  article per slot, editable in settings.
  - **Nothing publishes without Jon's approval, and no GET changes state.** Mail
    scanners open every link in a review email.
  - **A scheduled article is public from its slot,** decided when it is read;
    the hourly job only records it as published afterwards.
- **The drafting engine** (`src/lib/guides/engine/`) runs as a step of the
  hourly maintenance job and is off unless `CONTENT_ENGINE_MODE` is `"on"`
  (on since 10 November 2026; Pause in `/admin/guides/settings` stops it
  without a deploy).
  - **Assume a tick can be cut off at any moment** (App Hosting's request
    limit is unconfirmed): count every model call before it starts, start
    none after `CALL_WINDOW_MS`, and keep `recoverStalled` able to resume
    anything left half-done.
  - **Pace:** one stage per tick, at most two model calls, a lease lock. The
    review gets a tick of its own.
  - **Never publishes:** it drafts, checks, reviews, emails Jon and stops.
  - **Value comes first** (Jon, 1 December 2026): every guide must be
    interesting, informative, novel and actionable for an athlete who already
    trains, and useful to search engines and AI that quote it. The bible opens
    with that standard (a takeaway for this week, a non-obvious insight,
    specifics, novelty by reasoning and never invention); the reviewer rates
    `value` high, adequate or low, and `valueGate` in `run.ts` makes low a
    serious note, so it goes back to the writer and to a second reading.
    Stock advice (`GENERIC_PHRASES`) is a check error. Don't weaken these to
    get drafts through faster.
  - **The rules:**
    - the coaching bible is `bible.ts`;
    - the deterministic checks are `checks.ts`;
    - the starting topics are `candidates.ts`, seeded once into `guideTopics`.
  - **Tests** use stand-in models (`guides-engine.test.ts`); `run.ts` never
    imports a model SDK, only `live.ts` does.
  - **Two models, both Gemini on `GEMINI_API_KEY`** (`src/ai/models.ts`):
    `WRITER_MODEL` (flash-lite) drafts, fixes, revises and suggests links;
    `REVIEWER_MODEL` (`gemini-4-hydrogen`) reviews. Claude Opus reviewed until
    30 November 2026, when Jon moved the review to Gemini for cost;
    `ANTHROPIC_API_KEY` now serves only the monthly plan-finder review. Both
    models spend the same prepaid credits, so an empty balance stops both.
  - **A fix or a revision returns edits, not the article** (`applyEdits` in
    `shape.ts`): a block it does not name stays exactly as it was, Jon's coach
    notes included, and an edit naming a block that does not exist is a failed
    fix. It is sent `editContext`, not the brief: only a new draft pays for the
    example article, the tools, the calls to action and the published list.
  - **When it stops drafting,** open `/api/admin/engine-check` (signed in;
    linked from the queue and settings). It pings the writer and the reviewer
    with one word and names the likely cause (`diagnose.ts`): settings,
    scheduling, gemini, time limit, code, reviewer, queue, or `waiting`, a full
    pipeline, which is by design. With nobody reviewing, the engine stops at two drafts.
  - **An outage must not use up the queue:** a draft that throws counts
    against its topic only if that ping still works. The ping must not cap
    output tokens (a thinking model spends them thinking and answers empty).
  - **`GEMINI_API_KEY` lives in project `studio-6984360429-4d8e0`**, not
    `hybridx-hub`, with its own billing account and prepaid credits. On
    24 November 2026 the credits ran out: every draft failed with `402 Payment
    Required: Your prepayment credits are depleted`, and the engine had skipped
    34 topics before anyone saw it. Top up in AI Studio, then press "Put all
    back in the queue" in `/admin/guides/topics`: it puts back only the topics
    the engine skipped (`isEngineSkipped`: two failures), never ones Jon
    skipped, and clears their failure count.
  - **The stages** (`Stage` in `run.ts`), each at most one model call:
    `revise` (Jon's comments) → `check` (one fix) → `review` → `fix` (the
    writer addresses every note, serious and minor, in one edit) → a second
    `review` only if the first found something serious and the fix changed
    the article (`DRAFT_REVIEWS` = 2) → `notify`. A second reading is sent the
    first reading's notes, and every review is told what the code checks
    already flagged, so it does not spend tokens repeating them.
  - **Jon drives his own work, now** (all POSTs from the article page):
    a comment never starts a revision by itself; "Revise now" (`startRevision`)
    does, with the AI reviewer only if he ticks the box; "ask the AI reviewer
    again" (`startReReview`) re-reads it after his own edits. The page then
    calls `stepArticle` once per stage while he watches (`EngineProgress`), so
    no request carries more than one model call. Leaving the page stops
    nothing: the hourly run carries on from the same stage. Neither Pause nor
    `CONTENT_ENGINE_MODE` stops these; they hold back only what the engine does
    on its own.
  - **New article** (`/admin/guides/new`): the question, the topic and a brief.
    "Draft it now" adds it to the front of the queue (`addTopic`, source
    `jon`) and drafts it at once with `draftTopicNow`, whatever the pipeline
    holds, then opens it to watch the checks and review; a failed draft puts
    the topic back without counting a failure. Queued topics have the same
    "Draft now" button. "Add to the front of the queue" leaves it for the
    hourly job; "Write it myself" makes an empty article for the editor. The
    brief is the topic's `note`, which the draft prompt passes to the writer as
    "NOTE FROM THE EDITOR". Add to the queue only after `ensureQueueSeeded`, or
    the starting list never loads.
- **Links between articles** (plan step 4b): `related.ts` scores relatedness;
  `backlinks.ts` turns the engine's suggestions into links from older articles
  to a newly approved one.
  - **A suggestion may only wrap existing words in the link, or add one short
    sentence at the end of a paragraph.** `checkLinkEdit` enforces it; don't
    loosen it to let the model rewrite published text.
  - **Accepted links go in only once the new article is live,** applied by
    `applyAcceptedLinks` in the hourly job, engine on or not. A changed
    paragraph makes the suggestion stale, never forced.
  - **Pillar pages are ISR** (`revalidate = 3600`) and read articles through
    `listPublishedGuidesOutsideBuild`, which returns nothing during a build.
    Any other built-ahead page that lists articles must do the same.
- **Freshness** (`src/lib/guides/freshness.ts`, `/admin/guides/freshness`): a published guide is
  due a look when it was written for an earlier `SEASON` (facts/hyrox-standards.ts) than the
  current one, or when nobody has looked at it for 180 days. Changing `SEASON` makes every guide
  due at once, which is how "when the rulebook changes the guides are reviewed again" (said on
  `/guides/how-we-write`) stays true. "Still correct" records `checkedAt` and `season`
  without a revision or a new `updatedAt`; the byline shows "Checked <date>" and `lastReviewed`
  follows it, `dateModified` never does. New guides carry `season`; ones without it count as 2026/27.
- **IndexNow** (`src/lib/indexnow.ts`): the hourly job tells Bing and the other IndexNow engines
  about a guide that went live or changed, once per `updatedAt`, production only. The key is
  public by design and lives in `public/<key>.txt`; changing it means renaming that file.
- **Site health** (`src/lib/site-health/`, `/admin/site-health`): a step of the hourly job reads the
  live site the way a search engine does: the `PAGES_PER_RUN` sitemap pages checked longest ago,
  plus the site-wide checks every tick (www redirects to the apex, robots.txt names the sitemap,
  the sitemap lists the site, a missing page is a real 404 and noindex, the six security headers).
  Errors (missing, noindex, no canonical, broken JSON-LD, a failed site-wide check) email the
  review address once and again after three days; tidy-ups (long title, two h1s) are only listed.
  Production only. It mirrors `scripts/seo-crawl.mjs`, which still gates a release from a developer's
  machine: change a rule in one, change the other. It needs a review address (`ADMIN_EMAILS` or the
  one saved in guide settings) to email anyone.
- **A hand-built page's own searches are never an article** (`owns` in `topics.ts`, matched by
  `src/lib/guides/owned.ts`; section 13 of the plan). The harvest sends them to "improve this page"
  wherever it ranks, the queue refuses them, and `checkDraft` flags a draft titled with one
  (`owned-by-page`). A search counts as the page's when it has all of an owned phrase's words and
  nothing beyond filler ("free", "pdf", a year), so a narrower question stays open to an article.
  Give a new hand-built page its `owns` list; a phrase may belong to one page only
  (`guides-owned.test.ts`).
- **Core updates are checked in `/admin/guides/updates`** (`src/lib/google/core-updates.ts`): the week
  before an update against the first full week after it, from Search Console, ready ten days after
  it ends. Add each update's dates to `CORE_UPDATES` from the Search Status Dashboard. Change nothing
  on the site while one rolls out, and leave a page alone after a small drop (Google's advice).
- **A candidate added to `candidates.ts` reaches the live queue** (`ensureQueueSeeded` tops up
  with any question the queue does not hold, at the back). A topic Jon skipped counts as held and
  never returns. Anything that needs facts the registry lacks (XENOM, products) is added by Jon
  from `/admin/guides/new` with a brief that supplies them; the engine must not be left to invent them.
- **Search Console** (plan step 6) is read by `src/lib/google/search-console.ts`
  with the runtime's own identity and a read-only scope: no key, no secret.
  The property is `sc-domain:hybridx.club` unless `SEARCH_CONSOLE_SITE` says
  otherwise. `/api/admin/search-console-check` says what is wrong when it
  cannot read.
  - **The weekly harvest** (`src/lib/guides/harvest/`) feeds the topic queue:
    at most five new topics a week, only searches with a training word, and
    never one Jon skipped. Query text is untrusted (anyone can type anything
    into Google): it is compared and shown, never followed, and the CSV export
    defuses spreadsheet formulas.
  - **Keyword Planner** (plan step 10, `src/lib/google/keyword-planner.ts`)
    adds UK monthly volumes to queued topics, the tick after each harvest. It
    is off until its credentials exist; the three secrets are bound in
    `apphosting.yaml` only after they are created and granted. The API version
    is one constant, `ADS_API_VERSION`: bump it when Google retires it.
  - **The queue's order is in bands** (`queue.ts`, `bandOrder`): Jon's own
    questions and topics he moved up, then search demand by score, then the
    rest, then topics he moved down. Keep his moves ahead of the data.
- **The week planner** (plan step 5, `/calculators/week-planner`): the rules
  live in `src/lib/calculators/week-planner.ts` and `week-planner.test.ts`
  checks all 336 input combinations in every week. Change a session there, never
  in the page. Its magnet is the one `personal` asset: the emailed link is the
  planner page rebuilt from the validated form fields.
- **The HYROX pacer** (plan step 9, `/calculators/hyrox-pacer`): the profiles
  are in `src/lib/hyrox-pacing.ts`, shared with the Glasgow preview, and
  measured from the Pacing Pack's printed tables. The whole table is free on
  the page (Jon's decision); its download and email buttons go to the Pacing
  Pack while it is on sale, and vanish when sales close.
- **The strength and engine test** (plan step 8,
  `/calculators/strength-engine-test`): Jon's targets and the scoring are in
  `src/lib/calculators/strength-engine.ts`; three worked examples in
  `strength-engine.test.ts` pin them to the number. Change a target only with
  Jon, and update the examples with it. It never asks for a true max.
- **Article performance** (plan step 7, `/admin/guides/performance`): an
  article's tool and call-to-action links go through `/api/guides/out`, which
  counts a total per article and redirects to a destination looked up by id.
  Keep it that way: never redirect to a URL taken from the query string.
- **The app hand-off** (plan step 11) joins this site to app sign-ups.
  - **Every link into the app carries `src`** (`src/lib/app-links.ts`): the
    article that sent the reader (`guide-<slug>`), else the page
    (`page-<path>`). Link to the app with `TrackedLink`, which adds it. A
    plain `<a>` loses the credit.
  - **Never UTM tags on our own links into the app.** They restart the GA4
    session as a campaign, and the app reads them as email campaigns.
  - **A tool that rewrites its own query string** wraps it in `withTracking`,
    or the `src` is gone after the first change.
  - **Seeded sign-up links** (`src/lib/app-seed.ts`) carry a tool's answers to
    the app's `/signup`. The coaching mapping lives here; the programmes live
    in the app. Plain parameters, not signed: each is an answer the athlete
    can see and change.
  - **`/admin/guides/performance` reads app sign-ups** from the app's
    `GET /api/marketing/signups-by-src` over the bridge: counts only, never a
    person.
  - **A new value crossing the two repos** (a `src` shape, a seed parameter, a
    lead field) goes in `cross-repo-agreement.test.ts` here and in the app's
    own pin (`acquisition-src.test.ts`, `signup-seed.test.ts`).
  - **The `athx` call to action is for ATHX articles only,** and every ATHX
    article ends on it (`checks.ts`).
- **Admin sign-in lasts 14 days** only once the App Hosting service account
  holds `roles/iam.serviceAccountTokenCreator` on itself, and the IAM
  Credentials API is enabled. Until then `createAdminSessionCookie` falls back
  to the one-hour ID token and logs why; the Guides admin header says which you
  have.

## Page conventions

- **Menus come from `src/lib/site-nav.ts` only** (header, mobile menu, footer). A page joins by an
  entry there, in the section that matches why the visitor came (Plans, Tools, Guides, Shop), with
  a one-line `blurb` and an `addedOn` date for its 45-day "New" badge. How, and what
  `site-nav.test.ts` checks: `docs/navigation.md`. Never hard-code a link in `Header.tsx`,
  `MobileNav.tsx` or `Footer.tsx`.

- **Every page's `<main>` is `<main id="main-content" tabIndex={-1}>`.** The skip link in
  the root layout (`SkipLink`) targets it, and `skip-link.test.ts` fails on a page that lacks
  it. `globals.css` removes the focus ring from a programmatically focused `<main>`.
- **A page that deliberately looks unlike the site** (the engine funnel, ATHX, the running
  plan, the X family pages) still carries a way back: `StandaloneBar` or its own logo link,
  and Terms, Contact and Cookie settings (`ConsentSettingsButton`) beside Privacy.
  `standalone-pages.test.ts` pins it.
- **The older calculator pages use `CalculatorShell`** (breadcrumb, FAQ and WebApplication
  structured data, "How it works", related tools). What each page says about its formula is
  in `src/lib/calculators/registry.ts`, and `calculators-registry.test.ts` checks every such
  sentence against the constant in the form: change a formula, change its sentence.
  A new calculator is a registry entry, a guide and a page.
- **The running plan's calendar (`src/lib/12-week-running-hyrox/schedule.ts`) works on
  `YYYY-MM-DD` strings, never `Date` instants.** A date typed into an `<input type="date">` is
  a day, not a moment; the old code turned it into UTC midnight and put sessions on the wrong
  day in some time zones. Race day lands on the chosen date whatever its weekday. Event ids carry
  no date, so a second import updates the events rather than adding a second set.
- **Icon-only buttons inside a form need `type="button"` and a name**, or pressing one submits
  the form.
- **The privacy policy was written from what the code does.** Its controller is "HybridX Hub, run by
  Jon Lee", with an email address and deliberately no postal address (Jon's choice,
  25 November 2026). When a new processor, a new field in a form, or a new place a lead is
  sent is added, change the policy in the same commit.
- **The home page opens with an ATHX prompt** (`AthxPrompt`: "Are you interested in ATHX?" and a link to
  `/athx-2027`, Jon, 26 November 2026), under the header and above the plan finder in every mode, because
  the rest of the home page is about HYROX. `athx-prompt.test.ts` pins its place and its contrast.
- **ATHX copy is plain** (Jon, 2 January 2027): explain the Endurance Zone, never sell it. No pacing catchphrase
  and no claim that the usual advice is wrong, on the page, in the calculator or in the guide email
  (`athx-content.test.ts` pins it). The run is 3 km for ATHX and Pro and 2.4 km for Lite.
- **XENOM** (Jon, 26 November 2026) may be retired in favour of the ATHX work and is much less
  popular than ATHX: write no XENOM content and put it on no new page. The plan finder still has
  one XENOM goal tile (`funnel.json`, `routing.ts`, tests pin the 6 x 4 matrix) until he decides.
- **HYROX finish times** (Jon, 26 November 2026): men's average about 1:40, beginner targets as written,
  and 1:30 to 1:40 as a realistic goal for ambitious women. No women's average is stated;
  `finish-times.test.ts` pins it.
- **The About page is a parked draft** in `src/app/_drafts/about` (Jon, 26 November 2026), linked from
  nowhere; `docs/parked-for-later.md` says how to publish it and `about-draft.test.ts` holds it there.
- **January Reset (`/january-reset`)** is one magnet, `january_reset`, in two versions, home and gym (`src/lib/january-reset.ts`;
  the page is `src/components/january-reset/`). Emails already sent link to `/january-reset/download?v=home|gym` and
  the four PDFs in `public/january-reset/`, so those addresses stay for good, and the follow-up journey hangs on the
  slug and its three tags, so don't rename them. The PDFs are dated January 2027: before 1 February Jon decides what the
  main page becomes (the idea is to take it out of the menus and point it to `/free-hyrox-plan`).
- **Prices on the shop carry no VAT wording** (Jon, 25 November 2026: he handles VAT outside the
  site). Do not add "inc. VAT" or similar to a price.

## The shop (paid PDFs)

`/hyrox-glasgow-2027` sells PDFs through Stripe Checkout; everything is in
`src/lib/shop/` and `docs/shop-setup.md`. It ships with `SHOP_SALES_OPEN` false
and its Stripe secrets commented out in `apphosting.yaml`, for the reason in
"Deploy gotchas" above. Prices live in `src/lib/shop/config.ts` and must equal
the Stripe Prices: checkout refuses on a mismatch. The PDFs are never in the
repo; `private/shop-source/` is gitignored and `scripts/shop-upload.ts` puts
them in private Storage.

## Running a magnet funnel locally

`npm run dev` is fine: with no mail credentials `getEmailProvider()` returns
`none`, and in development `sendEmail` logs a warning and discards the message
rather than failing. Capture forms report success and the lead path runs.

**A production build run locally does not do that.** `next start` sets
`NODE_ENV=production`, where `sendEmail` refuses to discard mail silently and
throws — so every magnet form shows *"We could not send that just now"*, which
reads like a bug in the funnel and is really an absent transport. That refusal
is deliberate: silently dropping mail once turned a misconfigured deploy into
subscribers who never received what they asked for.

To exercise the real send path locally, put the Brevo values in `.env` (or any
SMTP host — `SMTP_HOST`, `SMTP_PORT`, `SMTP_USER`, `SMTP_PASSWORD`) and set
`LEAD_TOKEN_SECRET` so confirmation links survive a restart.

When it happens on the deployed site instead, `GET /api/admin/email-check`
signed in as an admin reports which transport resolved and which credentials
are present, and the server log line names the provider and the underlying
error — `provider: none` means configuration, anything else is the relay's own
rejection.

## Testing

```bash
npm run test:run     # vitest, no watch
```

The suite deliberately covers what drifts silently across the project boundary:
the lead-token HMAC, the cross-repo field-name agreement with the app's bridge
contract, the outbox backoff, and the capture rate limiter. If a change touches
the wire format between this site and `hyroxedgeai`, it belongs in
`src/lib/__tests__/cross-repo-agreement.test.ts`.

## Known constraints

- `maxInstances: 1` in `apphosting.yaml` is no longer load-bearing. The capture rate
  limiter (`src/lib/rate-limit.ts`) holds its window in Firestore, shared across
  instances, with a deny-only in-process cache in front of it. It fails open if
  Firestore is unreachable, on the grounds that a lost signup is permanent and an
  unthrottled burst is not.

  The one thing to check before raising it: `LEAD_TOKEN_SECRET` must be set. Unset,
  `src/lib/lead-tokens.ts` falls back to a per-process random secret, so a
  confirmation link minted by one instance fails on another — which presents as an
  intermittently broken email rather than as a missing secret.

- **Contact messages (`hx_leads`) and the plan finder's raw visit batches (`hx_batches`) are deleted
  by the hourly job too** (`src/lib/retention.ts`), 12 months after the last change (30 days once a
  message is closed) and 400 days, so what the privacy policy says does not rest on a Firestore TTL
  policy. A TTL policy on `expireAt` for each is still worth having and never conflicts. A document
  with no `expireAt` Timestamp is never touched by either.

- Expired rate-limit windows are swept by `/api/cron/marketing-maintenance` on its
  hourly run. Documents also carry `expiresAt`, so a Firestore TTL policy on the
  `rateLimits` collection would do the same job with no code; the cron sweep exists
  so the collection stays bounded whether or not that policy was ever configured.

## The X family pages (`/una`, `/una/nerdy-bits`)

`/una` is the sales page for the seven linked UNA Watch apps; `/una/nerdy-bits`
is the method and its references. The apps live in `xhybrid-dev/una-hyrox`.

- **`/una` is about how the apps fit together, nothing else** (Jon, 22 December 2026: the page was
  cluttered; show the grouping and the links between apps, and put specifics a click deeper). The
  bands: hero with the reel, the map (`EcosystemMap`: four groups, choose an app to see what it shares
  and uses), four moments on the watch, then links. Features, screens and plans go on the app's own
  page: `/training`, `/race`, `/trail`, `/streak`, and `/una/x-run`, `/x-ride`, `/x-workout`,
  `/x-energy`, `/hybrid-clock` and `/glances` (all in `DetailShell`). Don't put them back on `/una`.
  - **Every link between apps is written once, in `src/lib/una-ecosystem.ts`,** and shows on both ends
    and on the detail pages. Check a new one against the watch repo first.
  - Copy is plain: say what it does, no slogans. Check 375 px before 1280 px. Keep every panel in the
    DOM (`hidden`). Old `/una#<app>` links choose that app on the map (`family-hash.ts`).
- **Say "Free on UNA Watch", not "100% free"** (`FREE_ON_WATCH_LINE`). The apps
  cost nothing once you own the watch; a bare "free" beside a hardware link
  reads as the watch being free.
- **X Energy (`/una/x-energy`)** is not one of the seven: it runs all day and
  records no sessions. Its facts and sums are in `src/lib/x-energy.ts`, and `x-energy.test.ts` pins them
  to the watch's own output (readiness 57 on the night in the screenshots). Change a rate or a weight there
  when the watch changes. Its listing's rules hold: no sleep stages, no stress claims, nothing diagnosed, no
  saving claimed for Battery saver. Copy is plain and direct (Jon, 22 December 2026): say what it does first.
- **Facts come from that repo's checked store text**
  (`hybridx-link/docs/STORE_RELEASE.md`) and live in `src/lib/una-family.ts`.
  What that document lists under "Not claimed" stays unclaimed here.
- **No version numbers or release status on the page** (Jon, 10 November 2026):
  all six apps are on the UNA app store, and a version goes stale. The athlete
  chooses which apps they want.
- **The nerdy page's calculators run the real sums.** `src/lib/una-maths.ts` restates the watch's
  load, fitness/fatigue and VO2max arithmetic, and `una-maths.test.ts` pins it
  to the watch's own hand-worked figures (a load of 39, a VO2max of 54.4). If
  a method changes on the watch, change it there and let the tests say what moved.
- **A reference goes on the nerdy page only once it has been checked to exist**
  with those details. Books are cited without a link rather than a guessed one.
- Watch screens in `public/una/screens/` are the apps' store previews
  (`<app>/Resources/previews/` in the watch repo); icons are the 1024 px brand
  masters, resized.
  - **Two are retouched:** X Trail's `map.png` and `elevation.png`. The
    simulator's test route is a straight double line and a sine wave, which
    did not look like a trail (Jon, 10 November 2026). `scripts/una-trail-screens.py
    <previews dir> public/una/screens/trail` redraws only the route and the
    profile, in the watch's own colours; every other pixel is the app's.
