import { clsx, type ClassValue } from "clsx";
import { twMerge } from "tailwind-merge";

export function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs));
}

const nf = new Intl.NumberFormat("en-US");
const compact = new Intl.NumberFormat("en-US", { notation: "compact", maximumFractionDigits: 1 });

export function num(n: number) {
  return nf.format(n);
}

export function compactNum(n: number) {
  return n < 10_000 ? nf.format(n) : compact.format(n);
}

export function pct(part: number, whole: number, digits = 0) {
  if (!whole) return "0%";
  return `${((part / whole) * 100).toFixed(digits)}%`;
}

export function share(part: number, whole: number) {
  return whole ? part / whole : 0;
}

export function signedPct(delta: number, digits = 0) {
  const v = (delta * 100).toFixed(digits);
  return `${delta > 0 ? "+" : ""}${v}%`;
}

export function slugify(s: string) {
  return s
    .toLowerCase()
    .normalize("NFKD")
    .replace(/[̀-ͯ]/g, "")
    .replace(/&/g, "and")
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "");
}

export function batchSlug(batch: string) {
  return slugify(batch);
}

/** "Winter 2012" -> "W12", "Fall 2025" -> "F25" */
/** YC's short batch names: W26, X26 (Spring), S26 (Summer), F26. */
export function batchShort(batch: string) {
  const m = /^(Winter|Spring|Summer|Fall) \d{2}(\d{2})$/.exec(batch);
  if (!m) return batch;
  const letter = { Winter: "W", Spring: "X", Summer: "S", Fall: "F" }[m[1] as "Winter" | "Spring" | "Summer" | "Fall"];
  return `${letter}${m[2]}`;
}

/** YC's job board for a company. */
export function jobsUrl(slug: string) {
  return `https://www.ycombinator.com/companies/${slug}/jobs`;
}

export function hostname(url: string) {
  try {
    return new URL(url).hostname.replace(/^www\./, "");
  } catch {
    return url;
  }
}

export function initials(name: string) {
  const parts = name.replace(/[^\p{L}\p{N} ]/gu, "").trim().split(/\s+/);
  return (parts[0]?.[0] ?? "?").toUpperCase() + (parts[1]?.[0] ?? "").toUpperCase();
}

export function formatDate(iso: string) {
  return new Date(iso).toLocaleDateString("en-US", {
    month: "short",
    day: "numeric",
    year: "numeric",
    timeZone: "UTC",
  });
}
