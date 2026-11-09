import type { Status } from "./types";

export const SITE = {
  name: "Batchwise",
  tagline: "Every YC startup, in one place",
  description:
    "Explore every company Y Combinator has funded: what they build, where they're based, how each batch did, and the trends behind them.",
};

export const STATUSES: Status[] = ["Active", "Acquired", "Public", "Inactive"];

export const STATUS_COLOR: Record<Status, string> = {
  Active: "var(--status-active)",
  Acquired: "var(--status-acquired)",
  Public: "var(--status-public)",
  Inactive: "var(--status-inactive)",
};

export const STATUS_HINT: Record<Status, string> = {
  Active: "Still operating",
  Acquired: "Bought by another company",
  Public: "Listed on a stock exchange",
  Inactive: "Shut down",
};

/** Tags that mark a company as building with AI. Tag data is self-reported. */
export const AI_TAGS = new Set([
  "AI",
  "Generative AI",
  "Machine Learning",
  "AI Assistant",
  "Computer Vision",
  "Reinforcement Learning",
  "Deep Learning",
  "Conversational AI",
  "AI-Enhanced Learning",
  "AI-powered Drug Discovery",
  "NLP",
  "ML",
  "Swarm AI",
]);

export const TEAM_SIZES = [
  { id: "1-10", label: "1–10", min: 1, max: 10 },
  { id: "11-50", label: "11–50", min: 11, max: 50 },
  { id: "51-200", label: "51–200", min: 51, max: 200 },
  { id: "201-1000", label: "201–1,000", min: 201, max: 1000 },
  { id: "1000+", label: "1,000+", min: 1001, max: Infinity },
] as const;

export type TeamSizeId = (typeof TEAM_SIZES)[number]["id"];

export function teamSizeBucket(size: number | null): TeamSizeId | null {
  if (!size) return null;
  return TEAM_SIZES.find((b) => size >= b.min && size <= b.max)?.id ?? null;
}

/** A company counts as "just added" if YC listed it this many days before the sync. */
export const NEW_WINDOW_DAYS = 30;

export function isNewCompany(launchedAt: number | null, updatedAt: string) {
  if (!launchedAt) return false;
  return Date.parse(updatedAt) / 1000 - launchedAt < NEW_WINDOW_DAYS * 86400;
}

export const SEASON_ORDER = ["Winter", "Spring", "Summer", "Fall"] as const;

export const LOGO_PREFIX = "https://bookface-images.s3.amazonaws.com/small_logos/";
