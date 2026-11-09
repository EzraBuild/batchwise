/**
 * Absolute base URL for metadata (OG images, sitemap, canonical links).
 * On Vercel, VERCEL_PROJECT_PRODUCTION_URL is the project's production domain.
 */
export function siteUrl() {
  const explicit = process.env.NEXT_PUBLIC_SITE_URL;
  if (explicit) return explicit.replace(/\/$/, "");
  const vercel = process.env.VERCEL_PROJECT_PRODUCTION_URL;
  if (vercel) return `https://${vercel}`;
  return "http://localhost:3000";
}
