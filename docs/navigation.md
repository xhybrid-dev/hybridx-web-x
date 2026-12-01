# The site's menus, and how to add a page or feature

Every menu on the site is built from one file, `src/lib/site-nav.ts`:

| Where | Built from | Shows |
|---|---|---|
| Desktop header | `primaryNav()` | One dropdown per section, then The App and UNA Watch |
| Mobile menu (`src/components/MobileNav.tsx`) | `primaryNav()` | Free Trial and Log In, "Not sure where to start?", one collapsible section each with a line per page, then The App and UNA Watch |
| Footer | `footerColumns()` | Everything, in four columns |

Never add a link straight into `Header.tsx`, `MobileNav.tsx` or `Footer.tsx`:
add it to `site-nav.ts` and all three follow.

## The sections, by what the visitor came to do

| Section | For | Put here |
|---|---|---|
| **Plans** | "I want a plan" | Training plans and plan finders, free or paid |
| **Tools** | "I want to work something out" | Calculators and generators. A new single-purpose calculator goes on its category hub (`/calculators/running`, `/strength`, `/general-health`), not in the menu, unless it is a headline tool |
| **Guides** | "I want to understand" | Explainers, rules, pillar pages. Single articles live under `/guides`, never in the menu |
| **Shop** | "I want to buy" | Race packs (added and removed automatically while on sale), books, kit |
| **The App**, **UNA Watch** | Products | Top-level links only |

If a page fits none of these, it belongs in the footer only (contact, legal, account help),
or it needs a new section: agree that first, since every section added makes the menu longer.

## Adding a page

1. **Choose the section** from the table above.
2. **Add the link** to that section in `primaryNav()`:
   ```ts
   { label: 'Sled Push Calculator', href: '/calculators/sled-push', blurb: 'Your sled split from your 5 km time', addedOn: '2026-12-01' },
   ```
   - `label`: what the page is, in two to four words.
   - `blurb`: one short line (48 characters at most) on what the athlete gets there. It is shown under the label in the mobile menu.
   - `addedOn`: the day it joins the menu. The page carries a **New** badge in both menus, and its section shows one in the mobile menu, for 45 days (`NEW_FOR_DAYS`). After that it drops off by itself.
   - Order within a section: most useful first. The hub link ("All …") goes last.
3. **Add it to the footer** (`footerColumns()`) in the matching column. No blurb is needed there.
4. **Add it to the sitemap** if it is a page to be found in search (see `src/lib/sitemap.ts` and the sitemap dates note in CLAUDE.md).
5. **Run the tests**: `npx vitest run src/lib/__tests__/site-nav.test.ts`.

## What the tests hold you to

`src/lib/__tests__/site-nav.test.ts` fails when:
- a page in the sitemap is in no menu (and not on a category hub or reached from `/una`);
- a header section has no description, a header link has no blurb, or a blurb runs past one line;
- a section has more than `MAX_GROUP_LINKS` (9) links: move some to a hub page instead;
- an `addedOn` date is not `YYYY-MM-DD`;
- a link is a `#` placeholder;
- the mobile menu stops being built from `primaryNav()`.

## Seeing what is new

- On the site: the **New** badge, in the desktop dropdowns and the mobile menu (on the page and on its section).
- In the code: `grep -n addedOn src/lib/site-nav.ts` lists every dated link. Remove an old `addedOn` whenever you like; it only drives the badge.
