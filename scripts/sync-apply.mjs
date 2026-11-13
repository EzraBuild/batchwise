#!/usr/bin/env node
/**
 * Reads the current YC application cycle from ycombinator.com/apply and records
 * it in src/data/yc-cycles.json (batch, on-time deadline, decision date).
 *
 *   pnpm sync:apply              # fetch from the network
 *   pnpm sync:apply ./apply.html # parse a saved copy instead
 *
 * Past cycles stay in the file, so it builds up a history over time. The file
 * is only rewritten when something actually changed. If YC changes its page and
 * parsing fails, the script warns and leaves the file alone; it never fails the
 * daily sync job.
 */
import { readFile, writeFile } from "node:fs/promises";
import { dirname, resolve } from "node:path";
import { fileURLToPath } from "node:url";

const SOURCE = "https://www.ycombinator.com/apply";
const root = resolve(dirname(fileURLToPath(import.meta.url)), "..");
const OUT = resolve(root, "src/data/yc-cycles.json");

const START_MONTH = { Winter: 0, Spring: 3, Summer: 6, Fall: 9 };
const MONTHS = ["january", "february", "march", "april", "may", "june", "july", "august", "september", "october", "november", "december"];

function decodeEntities(s) {
  return s
    .replace(/&quot;/g, '"')
    .replace(/&#x27;|&#39;/g, "'")
    .replace(/&lt;/g, "<")
    .replace(/&gt;/g, ">")
    .replace(/&amp;/g, "&");
}

function pageText(html) {
  return decodeEntities(
    html
      .replace(/<script[\s\S]*?<\/script>|<style[\s\S]*?<\/style>/g, " ")
      .replace(/<[^>]+>/g, " "),
  ).replace(/\s+/g, " ");
}

/** Minutes east of UTC for America/Los_Angeles at a given instant (e.g. -480 in winter). */
function ptOffset(ts) {
  const name = new Intl.DateTimeFormat("en-US", { timeZone: "America/Los_Angeles", timeZoneName: "longOffset" })
    .formatToParts(new Date(ts))
    .find((p) => p.type === "timeZoneName").value;
  const m = /GMT([+-])(\d{2}):(\d{2})/.exec(name);
  return m ? (m[1] === "-" ? -1 : 1) * (Number(m[2]) * 60 + Number(m[3])) : -480;
}

/** A Pacific wall-clock time as an ISO instant. */
function pacific(y, month, day, hour, minute) {
  const guess = Date.UTC(y, month, day, hour + 8, minute);
  return new Date(Date.UTC(y, month, day, hour, minute) - ptOffset(guess) * 60_000).toISOString();
}

/** "November 2" -> { month, day }. */
function monthDay(s) {
  const m = /^([A-Za-z]+)\s+(\d{1,2})$/.exec((s ?? "").trim());
  if (!m) return null;
  const month = MONTHS.indexOf(m[1].toLowerCase());
  return month < 0 ? null : { month, day: Number(m[2]) };
}

/**
 * YC shows dates without a year. They fall before (or in) the month the batch
 * starts, so a Winter 2027 deadline of "November 2" means November 2026.
 */
function yearFor(batchYear, season, month) {
  return month <= START_MONTH[season] ? batchYear : batchYear - 1;
}

export function parseApplyPage(html) {
  const attr = /data-page="([^"]+)"/.exec(html);
  if (!attr) throw new Error("no data-page attribute");
  const props = JSON.parse(decodeEntities(attr[1])).props ?? {};
  const batch = props.batch_name_long;
  const bm = /^(Winter|Spring|Summer|Fall) (\d{4})$/.exec(batch ?? "");
  if (!bm) throw new Error(`unexpected batch name: ${batch}`);
  const season = bm[1];
  const batchYear = Number(bm[2]);

  const due = monthDay(props.deadline);
  if (!due) throw new Error(`unexpected deadline: ${props.deadline}`);

  const text = pageText(html);
  // "The deadline to apply on-time is November 2 at 8pm PT" (or "...was ...").
  const time = /deadline to apply on-time (?:is|was)[^.]*? at (\d{1,2})(?::(\d{2}))?\s*(am|pm) PT/i.exec(text);
  let hour = 20;
  let minute = 0;
  if (time) {
    hour = (Number(time[1]) % 12) + (time[3].toLowerCase() === "pm" ? 12 : 0);
    minute = Number(time[2] ?? 0);
  }
  const deadline = pacific(yearFor(batchYear, season, due.month), due.month, due.day, hour, minute);

  let decisionsBy = null;
  const yes = monthDay(props.yes_no_day);
  if (yes) {
    let y = yearFor(batchYear, season, yes.month);
    if (Date.UTC(y, yes.month, yes.day) < Date.parse(deadline)) y += 1;
    decisionsBy = `${y}-${String(yes.month + 1).padStart(2, "0")}-${String(yes.day).padStart(2, "0")}`;
  }

  const interviews = /interviews will be held by video conference in ([A-Za-z ,]+?)\./i.exec(text)?.[1]?.trim() ?? null;
  const applyUrl = props.apply_url ?? null;

  return { batch, deadline, decisionsBy, interviews, applyUrl };
}

async function main() {
  const local = process.argv[2];
  let html;
  try {
    if (local) {
      html = await readFile(resolve(local), "utf8");
    } else {
      const res = await fetch(SOURCE, {
        headers: { "user-agent": "Mozilla/5.0 (compatible; batchwise-sync)" },
        signal: AbortSignal.timeout(30_000),
      });
      if (!res.ok) throw new Error(`HTTP ${res.status}`);
      html = await res.text();
    }
  } catch (err) {
    console.warn(`Could not load ${local ?? SOURCE}: ${err.message}. Keeping the current file.`);
    return;
  }

  let found;
  try {
    found = parseApplyPage(html);
  } catch (err) {
    console.warn(`Could not read the application cycle: ${err.message}. Keeping the current file.`);
    return;
  }

  const file = JSON.parse(await readFile(OUT, "utf8"));
  const before = JSON.stringify({ ...file, updatedAt: null });

  const cycle = {
    batch: found.batch,
    deadline: found.deadline,
    decisionsBy: found.decisionsBy,
    interviews: found.interviews,
    source: "yc",
    sourceUrl: SOURCE,
  };
  // A cycle that is no longer current can't cite the live page any more (it now
  // shows the next batch), so point it at the archived copy nearest its deadline.
  const others = file.cycles
    .filter((c) => c.batch !== found.batch)
    .map((c) =>
      c.sourceUrl === SOURCE
        ? { ...c, sourceUrl: `https://web.archive.org/web/${c.deadline.slice(0, 10).replace(/-/g, "")}/${SOURCE}` }
        : c,
    );
  file.cycles = [cycle, ...others].sort((a, b) => Date.parse(b.deadline) - Date.parse(a.deadline));
  file.current = found.batch;
  if (found.applyUrl) file.applyUrl = found.applyUrl;

  if (JSON.stringify({ ...file, updatedAt: null }) === before) {
    console.log(`No changes (${found.batch}, deadline ${found.deadline}).`);
    return;
  }
  file.updatedAt = new Date().toISOString();
  await writeFile(OUT, `${JSON.stringify(file, null, 2)}\n`);
  console.log(`Updated ${found.batch}: deadline ${found.deadline}, decisions by ${found.decisionsBy ?? "n/a"}.`);
}

if (process.argv[1] && resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  await main();
}
