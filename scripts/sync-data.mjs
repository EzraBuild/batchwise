#!/usr/bin/env node
/**
 * Pulls the public YC company directory (mirrored daily by github.com/yc-oss/api)
 * and writes a normalized snapshot to src/data/companies.json.
 *
 *   pnpm sync            # fetch from the network
 *   pnpm sync ./all.json # normalize a local copy instead
 *
 * The app only ever reads the snapshot, so builds are deterministic and never
 * depend on a third-party host being up.
 */
import { readFile, writeFile, mkdir } from "node:fs/promises";
import { dirname, resolve } from "node:path";
import { fileURLToPath } from "node:url";

const SOURCE = "https://yc-oss.github.io/api/companies/all.json";
const META = "https://yc-oss.github.io/api/meta.json";
const root = resolve(dirname(fileURLToPath(import.meta.url)), "..");
const OUT = resolve(root, "src/data/companies.json");

const SEASONS = ["Winter", "Spring", "Summer", "Fall"];

// Region labels that YC mixes into `regions` alongside countries.
const REGION_LABELS = new Map([
  ["America / Canada", "North America"],
  ["Latin America", "Latin America"],
  ["Europe", "Europe"],
  ["South Asia", "South Asia"],
  ["Southeast Asia", "Southeast Asia"],
  ["East Asia", "East Asia"],
  ["Middle East and North Africa", "Middle East & N. Africa"],
  ["Africa", "Africa"],
  ["Oceania", "Oceania"],
]);
const NOT_COUNTRIES = new Set([
  ...REGION_LABELS.keys(),
  "Remote",
  "Partly Remote",
  "Fully Remote",
  "Unspecified",
]);
const COUNTRY_ALIASES = {
  USA: "United States",
  "United States of America": "United States",
  Czechia: "Czech Republic",
};

function country(raw) {
  if (!raw) return null;
  const c = raw.trim();
  return COUNTRY_ALIASES[c] ?? c;
}

function parseBatch(batch) {
  const m = /^(Winter|Spring|Summer|Fall) (\d{4})$/.exec(batch ?? "");
  if (!m) return { season: null, year: null, order: 0 };
  const year = Number(m[2]);
  const season = m[1];
  return { season, year, order: year * 10 + SEASONS.indexOf(season) };
}

function clean(s) {
  return typeof s === "string" ? s.trim() : "";
}

function normalize(c) {
  const locations = clean(c.all_locations)
    .split(";")
    .map((s) => s.trim())
    .filter((s) => s && s !== "Remote");
  const first = locations[0]?.split(",").map((s) => s.trim()) ?? [];
  const regions = Array.isArray(c.regions) ? c.regions : [];

  const ctry =
    country(first.length > 1 ? first[first.length - 1] : null) ??
    country(regions.find((r) => !NOT_COUNTRIES.has(r)) ?? null);
  const region =
    REGION_LABELS.get(regions.find((r) => REGION_LABELS.has(r)) ?? "") ?? null;

  const [industry, sub] = clean(c.subindustry).split("->").map((s) => s.trim());
  const { season, year, order } = parseBatch(c.batch);
  const logo = clean(c.small_logo_thumb_url);

  return {
    id: c.id,
    slug: c.slug,
    name: clean(c.name),
    formerNames: (c.former_names ?? []).map(clean).filter(Boolean),
    logo: logo.startsWith("http") ? logo : null,
    website: clean(c.website) || null,
    oneLiner: clean(c.one_liner),
    description: clean(c.long_description),
    teamSize: typeof c.team_size === "number" && c.team_size > 0 ? c.team_size : null,
    industry: clean(c.industry) || industry || "Unspecified",
    subindustry: sub || null,
    tags: (c.tags ?? []).map(clean).filter(Boolean),
    batch: clean(c.batch) || "Unspecified",
    season,
    year,
    batchOrder: order,
    status: clean(c.status) || "Active",
    stage: clean(c.stage) || "Early",
    partner: c.partners && c.partners !== "Unspecified" ? clean(c.partners) : null,
    locations,
    city: first.length > 1 ? first[0] : null,
    country: ctry,
    region,
    remote: regions.includes("Fully Remote")
      ? "Fully remote"
      : regions.includes("Partly Remote")
        ? "Partly remote"
        : null,
    hiring: Boolean(c.isHiring),
    topCompany: Boolean(c.top_company),
    nonprofit: Boolean(c.nonprofit),
    launchedAt: typeof c.launched_at === "number" ? c.launched_at : null,
    demoDayVideo: Boolean(c.demo_day_video_public),
    appVideo: Boolean(c.app_video_public),
  };
}

async function fetchJson(url) {
  const res = await fetch(url, { headers: { "user-agent": "batchwise-sync" } });
  if (!res.ok) throw new Error(`${url} -> HTTP ${res.status}`);
  return res.json();
}

async function main() {
  const local = process.argv[2];
  let raw;
  let updatedAt = new Date().toISOString();

  if (local) {
    raw = JSON.parse(await readFile(resolve(local), "utf8"));
  } else {
    const [all, meta] = await Promise.all([
      fetchJson(SOURCE),
      fetchJson(META).catch(() => null),
    ]);
    raw = all;
    if (meta?.last_updated) updatedAt = meta.last_updated;
  }

  if (!Array.isArray(raw) || raw.length < 1000) {
    throw new Error(`Refusing to write: expected thousands of companies, got ${raw?.length}`);
  }

  const seen = new Set();
  const companies = raw
    .map(normalize)
    .filter((c) => c.slug && c.name && !seen.has(c.slug) && seen.add(c.slug))
    .sort((a, b) => b.batchOrder - a.batchOrder || a.name.localeCompare(b.name));

  // The upstream timestamp changes every day; only rewrite (and so commit and
  // redeploy) when the companies themselves changed.
  try {
    const previous = JSON.parse(await readFile(OUT, "utf8"));
    if (JSON.stringify(previous.companies) === JSON.stringify(companies)) {
      console.log(`No changes (${companies.length} companies).`);
      return;
    }
  } catch {
    // no previous snapshot: write a fresh one
  }

  await mkdir(dirname(OUT), { recursive: true });
  await writeFile(OUT, JSON.stringify({ updatedAt, source: SOURCE, companies }));

  const kb = Math.round(Buffer.byteLength(JSON.stringify(companies)) / 1024);
  console.log(`Wrote ${companies.length} companies (${kb} KB) -> ${OUT}`);
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
