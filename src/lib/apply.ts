import raw from "@/data/yc-cycles.json";
import { batchShort } from "./format";

/*
 * YC application cycles. Known cycles come from src/data/yc-cycles.json, which
 * scripts/sync-apply.mjs refreshes daily from ycombinator.com/apply. The next
 * few cycles after the newest known one are estimated from the same season a
 * year earlier, and are always labelled as estimates.
 *
 * Pure functions only: this module is shared by server and client components.
 */

export type Season = "Winter" | "Spring" | "Summer" | "Fall";
export type CycleSource = "yc" | "reported" | "estimate";

export interface Cycle {
  batch: string;
  short: string;
  season: Season;
  year: number;
  /** On-time deadline, as an ISO instant. */
  deadline: string;
  /** "Decisions by" date for on-time applicants (YYYY-MM-DD), when known. */
  decisionsBy: string | null;
  interviews: string | null;
  source: CycleSource;
  sourceUrl: string | null;
  /** First day of the batch, as an ISO instant (midnight Pacific). */
  starts: string;
  months: string;
}

export const YC_APPLY_PAGE = "https://www.ycombinator.com/apply";
export const APPLY_URL = raw.applyUrl;
export const REMINDER_URL = "https://www.ycombinator.com/apply/reminder";
export const CYCLES_UPDATED_AT = raw.updatedAt;

const SEASONS: Season[] = ["Winter", "Spring", "Summer", "Fall"];
const START_MONTH: Record<Season, number> = { Winter: 0, Spring: 3, Summer: 6, Fall: 9 };
export const SEASON_MONTHS: Record<Season, string> = {
  Winter: "January – March",
  Spring: "April – June",
  Summer: "July – September",
  Fall: "October – December",
};
const ESTIMATES_AHEAD = 3;

function parseBatch(batch: string): { season: Season; year: number } {
  const m = /^(Winter|Spring|Summer|Fall) (\d{4})$/.exec(batch);
  if (!m) throw new Error(`Unexpected batch name: ${batch}`);
  return { season: m[1] as Season, year: Number(m[2]) };
}

function make(
  season: Season,
  year: number,
  rest: Pick<Cycle, "deadline" | "decisionsBy" | "interviews" | "source" | "sourceUrl">,
): Cycle {
  const batch = `${season} ${year}`;
  return {
    batch,
    short: batchShort(batch),
    season,
    year,
    // Midnight Pacific is 08:00 UTC; close enough for "has the batch started".
    starts: new Date(Date.UTC(year, START_MONTH[season], 1, 8)).toISOString(),
    months: SEASON_MONTHS[season],
    ...rest,
  };
}

function next(season: Season, year: number) {
  const i = SEASONS.indexOf(season);
  return i === SEASONS.length - 1 ? { season: SEASONS[0], year: year + 1 } : { season: SEASONS[i + 1], year };
}

let memo: Cycle[] | null = null;

/** Every cycle, newest deadline first: estimates, then the current one, then the past. */
export function getCycles(): Cycle[] {
  if (memo) return memo;
  const known = raw.cycles.map((c) => {
    const { season, year } = parseBatch(c.batch);
    return make(season, year, {
      deadline: c.deadline,
      decisionsBy: c.decisionsBy,
      interviews: c.interviews,
      source: c.source as CycleSource,
      sourceUrl: c.sourceUrl,
    });
  });
  known.sort((a, b) => Date.parse(b.deadline) - Date.parse(a.deadline));

  const estimates: Cycle[] = [];
  let cursor = known[0];
  for (let i = 0; i < ESTIMATES_AHEAD && cursor; i++) {
    const { season, year } = next(cursor.season, cursor.year);
    const template = known.find((c) => c.season === season);
    if (!template) break;
    const d = new Date(template.deadline);
    d.setUTCFullYear(d.getUTCFullYear() + (year - template.year));
    const est = make(season, year, {
      deadline: d.toISOString(),
      decisionsBy: null,
      interviews: null,
      source: "estimate",
      sourceUrl: null,
    });
    estimates.unshift(est);
    cursor = est;
  }
  memo = [...estimates, ...known];
  return memo;
}

export function currentCycle(): Cycle {
  const all = getCycles();
  return all.find((c) => c.batch === raw.current) ?? all.find((c) => c.source !== "estimate")!;
}

/** The cycle right after the current one (usually an estimate). */
export function nextCycle(): Cycle | null {
  const all = getCycles();
  const i = all.indexOf(currentCycle());
  return i > 0 ? all[i - 1] : null;
}

export type Phase =
  /** Before the on-time deadline. */
  | { kind: "open"; cycle: Cycle; msLeft: number }
  /** Past the deadline; YC still reads late applications until the batch starts. */
  | { kind: "late"; cycle: Cycle; next: Cycle | null }
  /** The batch has started and the site hasn't seen the next cycle yet. */
  | { kind: "between"; next: Cycle | null };

export function phaseAt(now: number): Phase {
  const cycle = currentCycle();
  const deadline = Date.parse(cycle.deadline);
  if (now < deadline) return { kind: "open", cycle, msLeft: deadline - now };
  if (now < Date.parse(cycle.starts)) return { kind: "late", cycle, next: nextCycle() };
  return { kind: "between", next: nextCycle() };
}

export type CycleState = "open" | "late" | "upcoming" | "closed";

export function cycleState(c: Cycle, now: number): CycleState {
  const deadline = Date.parse(c.deadline);
  if (c.batch === raw.current) {
    if (now < deadline) return "open";
    if (now < Date.parse(c.starts)) return "late";
    return "closed";
  }
  return deadline > now ? "upcoming" : "closed";
}

/* ---------- formatting (deterministic: always Pacific time, YC's own zone) ---------- */

const PT = "America/Los_Angeles";

/** "Mon, Nov 2, 2026" */
export function deadlineDay(c: Cycle) {
  return new Date(c.deadline).toLocaleDateString("en-US", {
    weekday: "short",
    month: "short",
    day: "numeric",
    year: "numeric",
    timeZone: PT,
  });
}

/** "8:00 PM PT" */
export function deadlineTime(c: Cycle) {
  const t = new Date(c.deadline).toLocaleTimeString("en-US", { hour: "numeric", minute: "2-digit", timeZone: PT });
  return `${t} PT`;
}

/** Estimates are only good to roughly a third of a month: "Early Feb 2027". */
export function roughDeadline(c: Cycle) {
  const d = new Date(c.deadline);
  const day = Number(d.toLocaleDateString("en-US", { day: "numeric", timeZone: PT }));
  const part = day <= 10 ? "Early" : day <= 20 ? "Mid" : "Late";
  return `${part} ${d.toLocaleDateString("en-US", { month: "short", year: "numeric", timeZone: PT })}`;
}

/** "Fri, Dec 11, 2026" from "2026-12-11". */
export function formatDay(ymd: string) {
  const [y, m, d] = ymd.split("-").map(Number);
  return new Date(Date.UTC(y, m - 1, d, 12)).toLocaleDateString("en-US", {
    weekday: "short",
    month: "short",
    day: "numeric",
    year: "numeric",
    timeZone: "UTC",
  });
}

/** "January – March 2027" */
export function batchRange(c: Cycle) {
  return `${c.months} ${c.year}`;
}

export function splitDuration(ms: number) {
  const s = Math.max(0, Math.floor(ms / 1000));
  return { days: Math.floor(s / 86400), hours: Math.floor((s % 86400) / 3600), minutes: Math.floor((s % 3600) / 60), seconds: s % 60 };
}

/** "12 days left", "5 hours left", "Under an hour left". */
export function timeLeft(ms: number) {
  const { days, hours } = splitDuration(ms);
  if (days >= 2) return `${days} days left`;
  if (days === 1) return `1 day ${hours}h left`;
  if (hours >= 1) return `${hours} hour${hours === 1 ? "" : "s"} left`;
  return "Under an hour left";
}

export function daysSince(iso: string, now: number) {
  return Math.max(0, Math.floor((now - Date.parse(iso)) / 86_400_000));
}
