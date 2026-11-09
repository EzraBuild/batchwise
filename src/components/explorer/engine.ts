import { teamSizeBucket } from "@/lib/constants";
import { relevance, textMatch, type Filters } from "@/lib/filters";
import type { CompanyLite } from "@/lib/types";

/*
 * Faceted search over the in-memory index.
 *
 * Within a facet, selected values are OR'ed; across facets they're AND'ed.
 * Each option's count answers "how many results would I get if I added this?",
 * i.e. the company passes every *other* active filter. We get that in a single
 * pass by recording which dimensions each company fails as a bitmask.
 */

const DIMS = [
  "q",
  "year",
  "batch",
  "industry", // industry OR subindustry
  "location", // region OR country
  "status",
  "stage",
  "size",
  "tag",
  "partner",
  "hiring",
  "top",
  "remote",
  "nonprofit",
  "new",
] as const;
type Dim = (typeof DIMS)[number];
const BIT = Object.fromEntries(DIMS.map((d, i) => [d, 1 << i])) as Record<Dim, number>;

export interface FacetCounts {
  year: Map<number, number>;
  batch: Map<string, number>;
  industry: Map<string, number>;
  sub: Map<string, number>;
  region: Map<string, number>;
  country: Map<string, number>;
  status: Map<string, number>;
  stage: Map<string, number>;
  size: Map<string, number>;
  tag: Map<string, number>;
  partner: Map<string, number>;
  hiring: number;
  top: number;
  remote: number;
  nonprofit: number;
  new: number;
}

const inc = <K>(m: Map<K, number>, k: K | null | undefined) => {
  if (k == null || k === "") return;
  m.set(k, (m.get(k) ?? 0) + 1);
};
const toSet = (a: string[]) => (a.length ? new Set(a) : null);

export function runQuery(data: CompanyLite[], f: Filters) {
  const q = f.q.trim().toLowerCase();
  const sets = {
    batch: toSet(f.batch),
    industry: toSet(f.industry),
    sub: toSet(f.sub),
    region: toSet(f.region),
    country: toSet(f.country),
    status: toSet(f.status),
    stage: toSet(f.stage),
    size: toSet(f.size),
    tag: toSet(f.tag),
    partner: toSet(f.partner),
  };

  const facets: FacetCounts = {
    year: new Map(),
    batch: new Map(),
    industry: new Map(),
    sub: new Map(),
    region: new Map(),
    country: new Map(),
    status: new Map(),
    stage: new Map(),
    size: new Map(),
    tag: new Map(),
    partner: new Map(),
    hiring: 0,
    top: 0,
    remote: 0,
    nonprofit: 0,
    new: 0,
  };
  const results: CompanyLite[] = [];

  for (const c of data) {
    let mask = 0;
    if (q && !textMatch(c, q)) mask |= BIT.q;
    if ((f.from && (!c.year || c.year < f.from)) || (f.to && (!c.year || c.year > f.to))) mask |= BIT.year;
    if (sets.batch && !sets.batch.has(c.batch)) mask |= BIT.batch;
    if ((sets.industry || sets.sub) && !(sets.industry?.has(c.industry) || (c.subindustry && sets.sub?.has(c.subindustry))))
      mask |= BIT.industry;
    if (
      (sets.region || sets.country) &&
      !((c.region && sets.region?.has(c.region)) || (c.country && sets.country?.has(c.country)))
    )
      mask |= BIT.location;
    if (sets.status && !sets.status.has(c.status)) mask |= BIT.status;
    if (sets.stage && !sets.stage.has(c.stage)) mask |= BIT.stage;
    if (sets.size && !sets.size.has(teamSizeBucket(c.teamSize) ?? "")) mask |= BIT.size;
    if (sets.tag && !c.tags.some((t) => sets.tag!.has(t))) mask |= BIT.tag;
    if (sets.partner && !(c.partner && sets.partner.has(c.partner))) mask |= BIT.partner;
    if (f.hiring && !c.hiring) mask |= BIT.hiring;
    if (f.top && !c.topCompany) mask |= BIT.top;
    if (f.remote && !c.remote) mask |= BIT.remote;
    if (f.nonprofit && !c.nonprofit) mask |= BIT.nonprofit;
    if (f.new && !c.isNew) mask |= BIT.new;

    if (mask === 0) results.push(c);

    // Passes everything except (at most) dimension d?
    const only = (d: Dim) => (mask & ~BIT[d]) === 0;
    if (only("year")) inc(facets.year, c.year);
    if (only("batch")) inc(facets.batch, c.batch);
    if (only("industry")) {
      inc(facets.industry, c.industry);
      inc(facets.sub, c.subindustry);
    }
    if (only("location")) {
      inc(facets.region, c.region);
      inc(facets.country, c.country);
    }
    if (only("status")) inc(facets.status, c.status);
    if (only("stage")) inc(facets.stage, c.stage);
    if (only("size")) inc(facets.size, teamSizeBucket(c.teamSize));
    if (only("tag")) for (const t of c.tags) inc(facets.tag, t);
    if (only("partner")) inc(facets.partner, c.partner);
    if (only("hiring") && c.hiring) facets.hiring++;
    if (only("top") && c.topCompany) facets.top++;
    if (only("remote") && c.remote) facets.remote++;
    if (only("nonprofit") && c.nonprofit) facets.nonprofit++;
    if (only("new") && c.isNew) facets.new++;
  }

  const sort = f.sort === "relevance" && !q ? "newest" : f.sort;
  if (sort === "relevance") {
    const score = new Map(results.map((c) => [c, relevance(c, q)]));
    results.sort((a, b) => score.get(b)! - score.get(a)! || b.batchOrder - a.batchOrder);
  } else if (sort === "newest") {
    results.sort((a, b) => b.batchOrder - a.batchOrder || Number(b.topCompany) - Number(a.topCompany) || a.name.localeCompare(b.name));
  } else if (sort === "oldest") {
    results.sort((a, b) => (a.batchOrder || 1e9) - (b.batchOrder || 1e9) || a.name.localeCompare(b.name));
  } else if (sort === "added") {
    results.sort((a, b) => (b.launchedAt ?? 0) - (a.launchedAt ?? 0) || a.name.localeCompare(b.name));
  } else if (sort === "team") {
    results.sort((a, b) => (b.teamSize ?? 0) - (a.teamSize ?? 0) || a.name.localeCompare(b.name));
  } else if (sort === "name") {
    results.sort((a, b) => a.name.localeCompare(b.name, "en", { sensitivity: "base" }));
  }

  return { results, facets };
}
