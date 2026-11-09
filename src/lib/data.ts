import "server-only";
import { readFileSync } from "node:fs";
import path from "node:path";
import { isNewCompany } from "./constants";
import { batchSlug, slugify } from "./format";
import { countBy, summarizeBatches, top, type BatchSummary } from "./stats";
import type { Company, CompanyLite, Dataset } from "./types";

/*
 * The dataset is a static snapshot (see scripts/sync-data.mjs). It is parsed
 * once per server process. The memo lives on globalThis because Next.js can
 * evaluate a module more than once per process (per route bundle and render
 * pass), and re-parsing 7 MB of JSON each time made prerendering crawl.
 */
interface Memo {
  dataset?: Dataset;
  bySlug?: Map<string, Company>;
  batches?: BatchSummary[];
  industries?: IndustryInfo[];
}
const memo: Memo = ((globalThis as { __batchwise?: Memo }).__batchwise ??= {});

export function getDataset(): Dataset {
  if (!memo.dataset) {
    const file = path.join(process.cwd(), "src", "data", "companies.json");
    memo.dataset = JSON.parse(readFileSync(file, "utf8")) as Dataset;
  }
  return memo.dataset;
}

export function getCompanies(): Company[] {
  return getDataset().companies;
}

export function getCompany(slug: string): Company | undefined {
  memo.bySlug ??= new Map(getCompanies().map((c) => [c.slug, c]));
  return memo.bySlug.get(slug);
}

export function toLite(c: Company): CompanyLite {
  return {
    slug: c.slug,
    name: c.name,
    logo: c.logo,
    oneLiner: c.oneLiner,
    batch: c.batch,
    year: c.year,
    season: c.season,
    batchOrder: c.batchOrder,
    status: c.status,
    stage: c.stage,
    industry: c.industry,
    subindustry: c.subindustry,
    tags: c.tags,
    country: c.country,
    city: c.city,
    region: c.region,
    teamSize: c.teamSize,
    hiring: c.hiring,
    topCompany: c.topCompany,
    nonprofit: c.nonprofit,
    remote: c.remote,
    partner: c.partner,
    formerNames: c.formerNames,
    launchedAt: c.launchedAt,
    isNew: isNewCompany(c.launchedAt, getDataset().updatedAt),
  };
}

export function getBatches(): BatchSummary[] {
  memo.batches ??= summarizeBatches(getCompanies()).filter((b) => b.year != null);
  return memo.batches;
}

export function getBatch(slug: string) {
  const summary = getBatches().find((b) => b.slug === slug);
  if (!summary) return null;
  const companies = getCompanies().filter((c) => batchSlug(c.batch) === slug);
  return { summary, companies };
}

export interface IndustryInfo {
  name: string;
  slug: string;
  count: number;
  subindustries: { name: string; slug: string; count: number }[];
}

export function getIndustries(): IndustryInfo[] {
  if (!memo.industries) {
    const all = getCompanies();
    memo.industries = top(countBy(all, (c) => c.industry), 50, ["Unspecified"]).map(({ label, value }) => {
      const subs = top(
        countBy(
          all.filter((c) => c.industry === label),
          (c) => c.subindustry,
        ),
        50,
      ).map((s) => ({ name: s.label, slug: slugify(s.label), count: s.value }));
      return { name: label, slug: slugify(label), count: value, subindustries: subs };
    });
  }
  return memo.industries;
}

export function getIndustry(slug: string) {
  const info = getIndustries().find((i) => i.slug === slug);
  if (!info) return null;
  return { info, companies: getCompanies().filter((c) => c.industry === info.name) };
}

/** Companies most similar to `c`: shared tags, same subindustry, nearby batch. */
export function similarCompanies(c: Company, limit = 6): Company[] {
  const tags = new Set(c.tags);
  const scored: { co: Company; score: number }[] = [];
  for (const o of getCompanies()) {
    if (o.slug === c.slug) continue;
    let score = 0;
    for (const t of o.tags) if (tags.has(t)) score += 2;
    if (c.subindustry && o.subindustry === c.subindustry) score += 3;
    else if (o.industry === c.industry) score += 1;
    if (score < 4) continue;
    if (o.status === "Active") score += 0.5;
    if (c.year && o.year) score -= Math.min(2, Math.abs(c.year - o.year) / 4);
    scored.push({ co: o, score });
  }
  return scored
    .sort((a, b) => b.score - a.score || (b.co.teamSize ?? 0) - (a.co.teamSize ?? 0))
    .slice(0, limit)
    .map((s) => s.co);
}
