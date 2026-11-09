/**
 * Explorer filter state <-> URL. Multi-value facets use repeated params
 * (`?industry=B2B&industry=Fintech`) because some values contain commas
 * ("Engineering, Product and Design").
 */
import type { CompanyLite } from "./types";

export const LIST_FACETS = [
  "batch",
  "industry",
  "sub",
  "country",
  "region",
  "status",
  "stage",
  "size",
  "tag",
  "partner",
] as const;
export type ListFacet = (typeof LIST_FACETS)[number];

export const FLAGS = ["hiring", "top", "nonprofit", "remote", "new"] as const;
export type Flag = (typeof FLAGS)[number];

export const SORTS = [
  { id: "relevance", label: "Best match" },
  { id: "newest", label: "Newest batch" },
  { id: "oldest", label: "Oldest batch" },
  { id: "added", label: "Recently added" },
  { id: "team", label: "Largest team" },
  { id: "name", label: "Name A–Z" },
] as const;
export type SortId = (typeof SORTS)[number]["id"];

export type Filters = {
  q: string;
  from: number | null;
  to: number | null;
  sort: SortId;
} & Record<ListFacet, string[]> &
  Record<Flag, boolean>;

export const EMPTY_FILTERS: Filters = {
  q: "",
  from: null,
  to: null,
  sort: "relevance",
  batch: [],
  industry: [],
  sub: [],
  country: [],
  region: [],
  status: [],
  stage: [],
  size: [],
  tag: [],
  partner: [],
  hiring: false,
  top: false,
  nonprofit: false,
  remote: false,
  new: false,
};

const year = (v: string | null) => {
  const n = v ? Number.parseInt(v, 10) : NaN;
  return Number.isFinite(n) && n > 1990 && n < 2100 ? n : null;
};

export function parseFilters(sp: URLSearchParams): Filters {
  const f: Filters = { ...EMPTY_FILTERS };
  f.q = sp.get("q") ?? "";
  f.from = year(sp.get("from"));
  f.to = year(sp.get("to"));
  const sort = sp.get("sort");
  f.sort = SORTS.some((s) => s.id === sort) ? (sort as SortId) : "relevance";
  for (const k of LIST_FACETS) f[k] = [...new Set(sp.getAll(k).filter(Boolean))];
  for (const k of FLAGS) f[k] = sp.get(k) === "1";
  return f;
}

export function serializeFilters(f: Partial<Filters>): string {
  const sp = new URLSearchParams();
  if (f.q?.trim()) sp.set("q", f.q.trim());
  if (f.from) sp.set("from", String(f.from));
  if (f.to) sp.set("to", String(f.to));
  for (const k of LIST_FACETS) for (const v of f[k] ?? []) sp.append(k, v);
  for (const k of FLAGS) if (f[k]) sp.set(k, "1");
  if (f.sort && f.sort !== "relevance") sp.set("sort", f.sort);
  return sp.toString();
}

export function exploreHref(f: Partial<Filters>) {
  const qs = serializeFilters(f);
  return qs ? `/?${qs}` : "/";
}

export function activeFilterCount(f: Filters) {
  let n = 0;
  if (f.from || f.to) n++;
  for (const k of LIST_FACETS) n += f[k].length;
  for (const k of FLAGS) if (f[k]) n++;
  return n;
}

/* ---------------------------------------------------------- matching --- */

export function textMatch(c: CompanyLite, q: string) {
  return (
    c.name.toLowerCase().includes(q) ||
    c.oneLiner.toLowerCase().includes(q) ||
    c.tags.some((t) => t.toLowerCase().includes(q)) ||
    c.formerNames.some((n) => n.toLowerCase().includes(q)) ||
    (c.city?.toLowerCase().includes(q) ?? false)
  );
}

export function relevance(c: CompanyLite, q: string) {
  const name = c.name.toLowerCase();
  let s = 0;
  if (name === q) s += 100;
  else if (name.startsWith(q)) s += 60;
  else if (name.includes(q)) s += 40;
  if (c.tags.some((t) => t.toLowerCase() === q)) s += 25;
  if (c.oneLiner.toLowerCase().includes(q)) s += 15;
  if (c.topCompany) s += 6;
  s += Math.min(5, Math.log10((c.teamSize ?? 1) + 1) * 1.6);
  return s;
}
