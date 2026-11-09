# Batchwise

An explorer for every startup Y Combinator has funded: what they build, where they're based, how each batch turned out, and where the trends are heading.

Not affiliated with Y Combinator. Data comes from YC's public directory via the open-source [yc-oss/api](https://github.com/yc-oss/api) mirror.

## Features

- **Home: search + company cards.** A hero with one big search bar and quick filters (All, Hiring now, Top companies, The AI wave, latest batch), then a 4-column grid of company cards. One row of filters (year, batch, industry, location, status, team size, tags, more) sticks under the nav while you scroll. Every option shows a live count, and the URL is shareable.
- **Company profiles**: description, facts, tags, how its subindustry has grown at YC, similar companies, batch context, same-industry batchmates.
- **Overview, Batches, Industries, Trends** (top nav): charts and deep dives for anyone who wants the bigger picture.
- **Ctrl/⌘ K** command palette for companies, batches, industries, tags and pages.
- Light theme only, minimal top nav, responsive down to phone width.

## Stack

Next.js 16 (App Router, Cache Components, Partial Prefetching) · React 19 · TypeScript · Tailwind CSS v4 · Recharts · Radix UI · cmdk · lucide-react.

## Getting started

```bash
pnpm install
pnpm dev          # http://localhost:3000
pnpm build && pnpm start
```

Refresh the data snapshot (fetches about 11 MB from yc-oss and writes `src/data/companies.json`):

```bash
pnpm sync
```

## How it's built

```
scripts/sync-data.mjs      fetch + normalize the directory -> src/data/companies.json
src/lib/data.ts            server-only loader (parsed once per process) + lookups
src/lib/stats.ts           pure aggregations, shared by server pages and the browser
src/lib/lite.ts            compact wire format for the browser-side index
src/lib/filters.ts         explorer filter state <-> URL
src/app/api/companies      prerendered JSON index for the explorer and command palette
src/components/explorer    faceted search engine, hero search, card grid
src/components/charts      Recharts wrappers, server-rendered sparklines and bar lists
```

Key decisions:

- **Static snapshot, not live fetching.** Builds are deterministic and never depend on a third-party host being up. `pnpm sync` (or a scheduled CI job) refreshes it.
- **Client-side faceting.** The explorer loads one compact index (about 470 KB gzipped, strings dictionary-encoded) and filters 6k+ companies in memory. Facet counts are computed in a single pass with a per-company bitmask of failed dimensions.
- **Prerender what's hot, stream the rest.** Overview, list pages, every batch and industry, top companies and the latest batches are prerendered. Other company profiles render on first request behind a `loading.tsx` skeleton, so navigation stays instant.
- **Chart colors are validated**, checked for colorblind separation and contrast against the card surface. Every chart has a legend or direct labels, so color is never the only cue.

## Data caveats

Status and team size reflect today, not Demo Day. "Building with AI" is based on self-reported tags. Trend charts stop at the last full cohort, because the directory already lists a few companies from batches that haven't started yet. See `/about` in the app for details.
