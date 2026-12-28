/**
 * Where the site lives. On GitHub Pages it is served from a sub-path
 * (https://ezrabuild.github.io/batchwise), so the deploy workflow sets:
 *   NEXT_PUBLIC_BASE_PATH=/batchwise
 *   NEXT_PUBLIC_SITE_URL=https://ezrabuild.github.io
 * Locally both are unset and the site runs at http://localhost:3000.
 */
export const BASE_PATH = (process.env.NEXT_PUBLIC_BASE_PATH ?? "").replace(/\/$/, "");

/** A root-relative path with the base path in front. next/link and the router add it themselves; plain fetch and history calls don't. */
export function withBase(path: string) {
  return `${BASE_PATH}${path}`;
}

/** Absolute base URL for metadata (share images, sitemap, canonical links), base path included. */
export function siteUrl() {
  const origin = (process.env.NEXT_PUBLIC_SITE_URL ?? "http://localhost:3000").replace(/\/$/, "");
  return `${origin}${BASE_PATH}`;
}
