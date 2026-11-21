# Batchwise

An explorer for every startup Y Combinator has funded: what they build, where they're based, how each batch turned out, and where the trends are heading.

Not affiliated with Y Combinator. Data comes from YC's public directory via the open-source [yc-oss/api](https://github.com/yc-oss/api) mirror.

## Features

- **Home: search + company cards.** A hero with one big search bar and quick filters (All, Hiring now, Top companies, The AI wave, Just added, latest batch, Surprise me), then a 4-column grid of company cards. One row of filters (year, batch, industry, location, status, team size, tags, more) sticks under the nav while you scroll. Every option shows a live count, and the URL is shareable.
- **Ask AI** (optional): describe what you want ("fintech startups in Africa that are hiring") and Claude turns it into filters. See *AI search* below.
- **Save companies**: bookmark from any card or profile; your list lives in the browser and can be shared as a link (`/saved?ids=…`).
- **Open roles + Send to Doorknock**: hiring companies' profiles list their real roles from YC's job board (salary, equity, location, visa, skills), read at request time and cached for a few hours. Each role has **Apply on YC** and **Send to Doorknock**, which opens [Doorknock](https://doorknock.justsee.me)'s Add a post page prefilled with the role, its details and the founders, ready to score against your CV.
- **Applied tracker**: tap **Applied** on a hiring company's card or profile once you've applied. The card keeps the flag, and `/applied` lists every application with its date, a link to the open roles, undo, and a CSV download. Stored in the browser, like Saved.
- **Compare**: pick up to four companies from cards or profiles and see them side by side (`/compare?c=…`), with shared tags highlighted.
- **Hiring links**: hiring companies link straight to their YC job board.
- **Just added**: companies YC listed in the last 30 days get a "New" badge and their own quick filter.
- **Company profiles**: description, facts, open roles, subindustry trend, similar companies, batchmates.
- **Overview, Batches, Industries, Trends** (top nav): charts and deep dives.
- **Apply to YC** (`/apply`, the green pill in the top bar): a live countdown to the current on-time deadline, every application cycle since Winter 2025 with its source, estimates for the next three, a 17-step prep checklist that saves progress in the browser, how the process works, YC's standard deal, and what YC is funding right now. The pill's dot pulses while on-time applications are open and turns orange once only late applications are being read.
- **Share previews and SEO**: generated Open Graph images for the site and every company, plus `sitemap.xml` (all 6k+ company pages) and `robots.txt`.
- **Fresh data**: a GitHub Action re-syncs the YC directory and the current application cycle (from ycombinator.com/apply) daily, and commits only when something changed, which redeploys the site.
- **Analytics**: Vercel Web Analytics counts page views without cookies. Turn it on once in the Vercel dashboard (project → Analytics → Enable).
- **Ctrl/⌘ K** command palette, light theme, responsive down to phone width.

## AI search

Off by default; the "Ask AI" button only appears when one of these is set (redeploy after changing it):

| Variable | Effect |
| --- | --- |
| `ANTHROPIC_API_KEY` | Calls the Claude API directly (model `claude-opus-5-5`, with refusal fallbacks). |
| `AI_GATEWAY_API_KEY` | Routes through Vercel AI Gateway. |
| `AI_SEARCH_PROVIDER=gateway` | Routes through AI Gateway using the deployment's OIDC token, no key needed. Requires paid AI Gateway credits (the free tier doesn't include Claude models). |
| `AI_SEARCH_PROVIDER=anthropic` | Direct Claude API using the SDK's default credentials (an `ant auth login` profile works locally). |
| `AI_SEARCH_MODEL` | Optional model override. |

The endpoint (`POST /api/ai-search`) limits query length, rate-limits per IP, caches repeat queries, and checks every returned value against the real data. For hard limits, add a Vercel Firewall rate-limit rule and an AI Gateway budget.

## Stack

Next.js 16 (App Router, Cache Components, Partial Prefetching) · React 19 · TypeScript · Tailwind CSS v4 · Recharts · Radix UI · cmdk · lucide-react.

## Getting started

```bash
pnpm install
pnpm dev          # http://localhost:3000
pnpm build && pnpm start
```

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
src/app/api/companies      prerendered JSON index for the explorer and command palette
src/components/explorer    faceted search engine, hero search, card grid
src/components/lists       saved list, compare view and tray (localStorage-backed)
src/lib/ai-search.ts       natural-language search via Claude (structured output)
.github/workflows          daily data sync
src/components/charts      Recharts wrappers, server-rendered sparklines and bar lists
```

Key decisions:

- **Static snapshot, not live fetching.** Builds are deterministic and never depend on a third-party host being up. `pnpm sync` (or a scheduled CI job) refreshes it.
- **Client-side faceting.** The explorer loads one compact index (about 470 KB gzipped, strings dictionary-encoded) and filters 6k+ companies in memory. Facet counts are computed in a single pass with a per-company bitmask of failed dimensions.
- **Prerender what's hot, stream the rest.** Overview, list pages, every batch and industry, top companies and the latest batches are prerendered. Other company profiles render on first request behind a `loading.tsx` skeleton, so navigation stays instant.
- **Chart colors are validated**, checked for colorblind separation and contrast against the card surface. Every chart has a legend or direct labels, so color is never the only cue.

## Data caveats

Status and team size reflect today, not Demo Day. "Building with AI" is based on self-reported tags. Trend charts stop at the last full cohort, because the directory already lists a few companies from batches that haven't started yet. See `/about` in the app for details.
