# Batchwise

An explorer for every startup Y Combinator has funded: what they build, where they're based, how each batch turned out, and where the trends are heading.

Live at **https://ezrabuild.github.io/batchwise/**, a fully static site on GitHub Pages.

Not affiliated with Y Combinator. Data comes from YC's public directory via the open-source [yc-oss/api](https://github.com/yc-oss/api) mirror.

## Features

- **Home: search + company cards.** A hero with one big search bar and quick filters (All, Hiring now, Top companies, The AI wave, Just added, latest batch, Surprise me), then a 4-column grid of company cards. One row of filters (year, batch, industry, location, status, team size, tags, more) sticks under the nav while you scroll. Every option shows a live count, and the URL is shareable.
- **Save companies**: bookmark from any card or profile; your list lives in the browser and can be shared as a link (`/saved?ids=…`).
- **Applied tracker**: tap **Applied** on a hiring company's card or profile once you've applied. The card keeps the flag, and `/applied` lists every application with its date, a link to the open roles, undo, and a CSV download. Stored in the browser, like Saved.
- **Compare**: pick up to four companies from cards or profiles and see them side by side (`/compare?c=…`), with shared tags highlighted.
- **Hiring links**: hiring companies link straight to their YC job board.
- **Just added**: companies YC listed in the last 30 days get a "New" badge and their own quick filter.
- **Company profiles**: description, facts, a link to open roles, subindustry trend, similar companies, batchmates.
- **Overview, Batches, Industries, Trends** (top nav): charts and deep dives.
- **Apply to YC** (`/apply`, the green pill in the top bar): a live countdown to the current on-time deadline, every application cycle since Winter 2025 with its source, estimates for the next three, a 17-step prep checklist that saves progress in the browser, how the process works, YC's standard deal, and what YC is funding right now. The pill's dot pulses while on-time applications are open and turns orange once only late applications are being read.
- **Share previews and SEO**: a generated Open Graph image for the site, plus `sitemap.xml` (all 6k+ company pages).
- **Fresh data**: a GitHub Action re-syncs the YC directory and the current application cycle (from ycombinator.com/apply) daily and commits only when something changed; the Pages workflow then rebuilds and redeploys the site.
- **Ctrl/⌘ K** command palette, light theme, responsive down to phone width.

## Stack

Next.js 16 (App Router, static export) · React 19 · TypeScript · Tailwind CSS v4 · Recharts · Radix UI · cmdk · lucide-react.

## Getting started

```bash
pnpm install
pnpm dev          # http://localhost:3000
pnpm build        # writes the whole site to out/
```

## Deploying

`.github/workflows/deploy-pages.yml` builds and publishes `out/` to GitHub Pages on every push to `main` and after each daily data sync. It sets `NEXT_PUBLIC_BASE_PATH=/batchwise` (the site lives under that path) and `NEXT_PUBLIC_SITE_URL=https://ezrabuild.github.io` (for absolute links in metadata and the sitemap). To preview that build locally, set both and serve `out/` under `/batchwise/`.

Because it's static, three things that need a server are left out: live open roles from YC's job board (profiles link to YC instead), the Claude-powered "Ask AI" search, and per-company share images. All three are in the git history, from before the move to GitHub Pages.

Refresh the data snapshot (fetches about 11 MB from yc-oss and rewrites `src/data/companies.json` only if companies changed; CI does this daily):

```bash
pnpm sync
pnpm sync:apply   # current YC application cycle -> src/data/yc-cycles.json
```

## How it's built

```
scripts/sync-data.mjs      fetch + normalize the directory -> src/data/companies.json
scripts/sync-apply.mjs     read the current cycle from ycombinator.com/apply -> src/data/yc-cycles.json
src/lib/apply.ts           application cycles, estimates and deadline phases (shared by server and browser)
src/lib/data.ts            server-only loader (parsed once per process) + lookups
src/lib/stats.ts           pure aggregations, shared by server pages and the browser
src/lib/lite.ts            compact wire format for the browser-side index
src/lib/filters.ts         explorer filter state <-> URL
src/app/api/companies.json the explorer's JSON index, written as a static file at build time
src/components/explorer    faceted search engine, hero search, card grid
src/components/lists       saved list, compare view and tray (localStorage-backed)
.github/workflows          daily data sync + GitHub Pages deploy
src/components/charts      Recharts wrappers, server-rendered sparklines and bar lists
```

Key decisions:

- **Static snapshot, not live fetching.** Builds are deterministic and never depend on a third-party host being up. `pnpm sync` (or a scheduled CI job) refreshes it.
- **Client-side faceting.** The explorer loads one compact index (about 470 KB gzipped, strings dictionary-encoded) and filters 6k+ companies in memory. Facet counts are computed in a single pass with a per-company bitmask of failed dimensions.
- **Everything is prerendered.** Every page, including all 6k+ company profiles, is written out at build time, so GitHub Pages serves plain files and nothing runs per request.
- **Chart colors are validated**, checked for colorblind separation and contrast against the card surface. Every chart has a legend or direct labels, so color is never the only cue.

## Data caveats

Status and team size reflect today, not Demo Day. "Building with AI" is based on self-reported tags. Trend charts stop at the last full cohort, because the directory already lists a few companies from batches that haven't started yet. See `/about` in the app for details.
