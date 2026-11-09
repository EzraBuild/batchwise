/**
 * Compact wire format for the browser-side company index.
 *
 * Repeated strings (batches, industries, tags, countries…) go into lookup
 * tables and each company becomes a small tuple of indexes. This keeps the
 * whole directory at a few hundred KB gzipped, so the explorer can filter and
 * facet 6k+ companies instantly without a server round trip.
 */
import { isNewCompany, LOGO_PREFIX } from "./constants";
import type { CompanyLite, Season, Stage, Status } from "./types";

type Row = [
  slug: string,
  name: string,
  logo: string,
  oneLiner: string,
  batch: number,
  status: number,
  stage: number,
  industry: number,
  subindustry: number,
  tags: number[],
  country: number,
  city: string,
  region: number,
  teamSize: number,
  flags: number,
  partner: number,
  formerNames: string[],
  /** days since epoch the company was listed on YC (0 = unknown) */
  launchDay: number,
];

export interface LiteIndex {
  v: 2;
  updatedAt: string;
  batches: [name: string, year: number | null, season: string | null, order: number][];
  statuses: string[];
  stages: string[];
  industries: string[];
  subindustries: string[];
  tags: string[];
  countries: string[];
  regions: string[];
  partners: string[];
  rows: Row[];
}

const F_HIRING = 1;
const F_TOP = 2;
const F_NONPROFIT = 4;
const F_FULLY_REMOTE = 8;
const F_PARTLY_REMOTE = 16;

class Dict {
  list: string[] = [];
  private map = new Map<string, number>();
  id(v: string | null | undefined) {
    if (v == null || v === "") return -1;
    let i = this.map.get(v);
    if (i === undefined) {
      i = this.list.length;
      this.list.push(v);
      this.map.set(v, i);
    }
    return i;
  }
}

export function encodeIndex(companies: CompanyLite[], updatedAt: string): LiteIndex {
  const batchIds = new Map<string, number>();
  const batches: LiteIndex["batches"] = [];
  const statuses = new Dict();
  const stages = new Dict();
  const industries = new Dict();
  const subs = new Dict();
  const tags = new Dict();
  const countries = new Dict();
  const regions = new Dict();
  const partners = new Dict();

  const rows: Row[] = companies.map((c) => {
    let b = batchIds.get(c.batch);
    if (b === undefined) {
      b = batches.length;
      batches.push([c.batch, c.year, c.season, c.batchOrder]);
      batchIds.set(c.batch, b);
    }
    const flags =
      (c.hiring ? F_HIRING : 0) |
      (c.topCompany ? F_TOP : 0) |
      (c.nonprofit ? F_NONPROFIT : 0) |
      (c.remote === "Fully remote" ? F_FULLY_REMOTE : 0) |
      (c.remote === "Partly remote" ? F_PARTLY_REMOTE : 0);
    return [
      c.slug,
      c.name,
      c.logo?.startsWith(LOGO_PREFIX) ? c.logo.slice(LOGO_PREFIX.length) : (c.logo ?? ""),
      c.oneLiner,
      b,
      statuses.id(c.status),
      stages.id(c.stage),
      industries.id(c.industry),
      subs.id(c.subindustry),
      c.tags.map((t) => tags.id(t)),
      countries.id(c.country),
      c.city ?? "",
      regions.id(c.region),
      c.teamSize ?? 0,
      flags,
      partners.id(c.partner),
      c.formerNames,
      c.launchedAt ? Math.floor(c.launchedAt / 86400) : 0,
    ];
  });

  return {
    v: 2,
    updatedAt,
    batches,
    statuses: statuses.list,
    stages: stages.list,
    industries: industries.list,
    subindustries: subs.list,
    tags: tags.list,
    countries: countries.list,
    regions: regions.list,
    partners: partners.list,
    rows,
  };
}

export function decodeIndex(ix: LiteIndex): CompanyLite[] {
  const at = (list: string[], i: number) => (i >= 0 ? list[i] : null);
  return ix.rows.map((r) => {
    const [name, year, season, order] = ix.batches[r[4]];
    const flags = r[14];
    const launchedAt = r[17] ? r[17] * 86400 : null;
    return {
      slug: r[0],
      name: r[1],
      logo: r[2] ? (r[2].startsWith("http") ? r[2] : LOGO_PREFIX + r[2]) : null,
      oneLiner: r[3],
      batch: name,
      year,
      season: season as Season | null,
      batchOrder: order,
      status: at(ix.statuses, r[5]) as Status,
      stage: at(ix.stages, r[6]) as Stage,
      industry: at(ix.industries, r[7]) ?? "Unspecified",
      subindustry: at(ix.subindustries, r[8]),
      tags: r[9].map((t) => ix.tags[t]),
      country: at(ix.countries, r[10]),
      city: r[11] || null,
      region: at(ix.regions, r[12]),
      teamSize: r[13] || null,
      hiring: (flags & F_HIRING) !== 0,
      topCompany: (flags & F_TOP) !== 0,
      nonprofit: (flags & F_NONPROFIT) !== 0,
      remote: flags & F_FULLY_REMOTE ? "Fully remote" : flags & F_PARTLY_REMOTE ? "Partly remote" : null,
      partner: at(ix.partners, r[15]),
      formerNames: r[16],
      launchedAt,
      isNew: isNewCompany(launchedAt, ix.updatedAt),
    };
  });
}
