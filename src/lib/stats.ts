/**
 * Pure aggregation helpers. They run on the server for static pages and in the
 * browser for the explorer, so they only depend on fields CompanyLite carries.
 */
import { AI_TAGS, STATUSES } from "./constants";
import { batchSlug, slugify } from "./format";
import type { CompanyLite, Status } from "./types";

type C = Omit<CompanyLite, "isNew">;

export interface Datum {
  label: string;
  value: number;
  href?: string;
}

export function isAI(c: Pick<C, "tags">) {
  return c.tags.some((t) => AI_TAGS.has(t));
}

export function countBy<T>(items: T[], key: (t: T) => string | string[] | null | undefined) {
  const m = new Map<string, number>();
  for (const item of items) {
    const k = key(item);
    if (k == null) continue;
    for (const v of Array.isArray(k) ? k : [k]) {
      if (!v) continue;
      m.set(v, (m.get(v) ?? 0) + 1);
    }
  }
  return m;
}

export function top(m: Map<string, number>, n = 8, exclude: string[] = []): Datum[] {
  return [...m.entries()]
    .filter(([k]) => !exclude.includes(k))
    .sort((a, b) => b[1] - a[1] || a[0].localeCompare(b[0]))
    .slice(0, n)
    .map(([label, value]) => ({ label, value }));
}

export function statusCounts(companies: C[]): Record<Status, number> {
  const out = { Active: 0, Acquired: 0, Public: 0, Inactive: 0 } as Record<Status, number>;
  for (const c of companies) out[c.status] = (out[c.status] ?? 0) + 1;
  return out;
}

/**
 * The last year with a "real" cohort. The directory lists a handful of
 * companies from batches that haven't started yet; plotting them would show a
 * fake collapse at the end of every trend line.
 */
export function trendEndYear(companies: C[]) {
  const perYear = countBy(companies, (c) => (c.year ? String(c.year) : null));
  const years = [...perYear.keys()].map(Number).sort((a, b) => a - b);
  for (let i = years.length - 1; i >= 0; i--) {
    if ((perYear.get(String(years[i])) ?? 0) >= 50) return years[i];
  }
  return years[years.length - 1] ?? new Date().getFullYear();
}

export interface YearRow {
  year: number;
  total: number;
  ai: number;
  Active: number;
  Acquired: number;
  Public: number;
  Inactive: number;
}

export function byYear(companies: C[], from?: number, to?: number): YearRow[] {
  const start = from ?? Math.min(...companies.filter((c) => c.year).map((c) => c.year!));
  const end = to ?? trendEndYear(companies);
  const rows = new Map<number, YearRow>();
  for (let y = start; y <= end; y++) {
    rows.set(y, { year: y, total: 0, ai: 0, Active: 0, Acquired: 0, Public: 0, Inactive: 0 });
  }
  for (const c of companies) {
    const row = c.year ? rows.get(c.year) : undefined;
    if (!row) continue;
    row.total++;
    row[c.status]++;
    if (isAI(c)) row.ai++;
  }
  return [...rows.values()];
}

export interface TagTrend {
  tag: string;
  slug: string;
  recentShare: number;
  baseShare: number;
  recentCount: number;
  delta: number;
  /** share of each year's cohort carrying the tag */
  series: { year: number; share: number }[];
}

/** Tags whose share of each cohort grew (or shrank) the most between two windows. */
export function tagTrends(
  companies: C[],
  opts: { recent: [number, number]; base: [number, number]; minRecent?: number; direction?: "up" | "down" },
): TagTrend[] {
  const { recent, base, minRecent = 15, direction = "up" } = opts;
  const inRange = (c: C, [a, b]: [number, number]) => c.year != null && c.year >= a && c.year <= b;
  const recentSet = companies.filter((c) => inRange(c, recent));
  const baseSet = companies.filter((c) => inRange(c, base));
  const recentTags = countBy(recentSet, (c) => c.tags);
  const baseTags = countBy(baseSet, (c) => c.tags);
  const years = byYear(companies, base[0], recent[1]);
  const totals = new Map(years.map((r) => [r.year, r.total]));

  const trends: TagTrend[] = [];
  for (const [tag, recentCount] of recentTags) {
    if (recentCount < minRecent && direction === "up") continue;
    const baseCount = baseTags.get(tag) ?? 0;
    if (direction === "down" && baseCount < minRecent) continue;
    const recentShare = recentCount / Math.max(1, recentSet.length);
    const baseShare = baseCount / Math.max(1, baseSet.length);
    trends.push({
      tag,
      slug: slugify(tag),
      recentShare,
      baseShare,
      recentCount,
      delta: recentShare - baseShare,
      series: [],
    });
  }
  trends.sort((a, b) => (direction === "up" ? b.delta - a.delta : a.delta - b.delta));
  const picked = trends.slice(0, 12);

  // Fill year-by-year share only for the tags we return.
  const pickedSet = new Set(picked.map((t) => t.tag));
  const perYearTag = new Map<string, Map<number, number>>();
  for (const c of companies) {
    if (!c.year || c.year < base[0] || c.year > recent[1]) continue;
    for (const t of c.tags) {
      if (!pickedSet.has(t)) continue;
      let m = perYearTag.get(t);
      if (!m) perYearTag.set(t, (m = new Map()));
      m.set(c.year, (m.get(c.year) ?? 0) + 1);
    }
  }
  for (const t of picked) {
    const m = perYearTag.get(t.tag) ?? new Map();
    t.series = years.map((r) => ({ year: r.year, share: (m.get(r.year) ?? 0) / Math.max(1, totals.get(r.year) ?? 0) }));
  }
  return picked;
}

/** Share of each year's cohort matching a predicate. */
export function shareByYear(companies: C[], pred: (c: C) => boolean, from: number, to: number) {
  return byYear(companies, from, to).map((r) => r.year).map((year) => {
    let n = 0;
    let hit = 0;
    for (const c of companies) {
      if (c.year !== year) continue;
      n++;
      if (pred(c)) hit++;
    }
    return { year, share: n ? hit / n : 0, count: hit, total: n };
  });
}

export interface BatchSummary {
  batch: string;
  slug: string;
  year: number | null;
  season: string | null;
  order: number;
  count: number;
  statuses: Record<Status, number>;
  topIndustries: Datum[];
  hiring: number;
  ai: number;
  countries: number;
}

export function summarizeBatches(companies: C[]): BatchSummary[] {
  const groups = new Map<string, C[]>();
  for (const c of companies) {
    let g = groups.get(c.batch);
    if (!g) groups.set(c.batch, (g = []));
    g.push(c);
  }
  return [...groups.entries()]
    .map(([batch, list]) => ({
      batch,
      slug: batchSlug(batch),
      year: list[0].year,
      season: list[0].season,
      order: list[0].batchOrder,
      count: list.length,
      statuses: statusCounts(list),
      topIndustries: top(countBy(list, (c) => c.industry), 3, ["Unspecified"]),
      hiring: list.filter((c) => c.hiring).length,
      ai: list.filter(isAI).length,
      countries: new Set(list.map((c) => c.country).filter(Boolean)).size,
    }))
    .sort((a, b) => b.order - a.order);
}

export function medianTeamSize(companies: C[]) {
  const sizes = companies.map((c) => c.teamSize).filter((n): n is number => !!n).sort((a, b) => a - b);
  if (!sizes.length) return null;
  const mid = Math.floor(sizes.length / 2);
  return sizes.length % 2 ? sizes[mid] : Math.round((sizes[mid - 1] + sizes[mid]) / 2);
}

export { STATUSES };
