import { readFileSync } from "node:fs";
import path from "node:path";
import { cacheLife } from "next/cache";

/* Shared pieces for generated share images (next/og renders a subset of CSS: flexbox only). */

export const OG_SIZE = { width: 1200, height: 630 };

export const C = {
  page: "#f4f8f5",
  card: "#ecf3ee",
  ink: "#0f1a14",
  ink2: "#47564e",
  muted: "#7c8a82",
  brand: "#12996a",
  brandSoft: "#d3ecdf",
  brandStrong: "#0b7a54",
  line: "#dbe5de",
};

let fonts: { name: string; data: Buffer; weight: 400 | 600; style: "normal" }[] | null = null;

/** Geist (SIL Open Font License, see src/assets/fonts/OFL.txt) in the two weights the images use. */
export function ogOptions() {
  if (!fonts) {
    const dir = path.join(process.cwd(), "src", "assets", "fonts");
    fonts = [
      { name: "Geist", data: readFileSync(path.join(dir, "Geist-Regular.ttf")), weight: 400, style: "normal" },
      { name: "Geist", data: readFileSync(path.join(dir, "Geist-SemiBold.ttf")), weight: 600, style: "normal" },
    ];
  }
  return { ...OG_SIZE, fonts };
}

export function Mark({ size = 44 }: { size?: number }) {
  return (
    <svg width={size} height={size} viewBox="0 0 32 32">
      <rect width="32" height="32" rx="8" fill={C.brand} />
      <rect x="8" y="17" width="4" height="7" rx="1.5" fill="#fff" opacity="0.7" />
      <rect x="14" y="12" width="4" height="12" rx="1.5" fill="#fff" opacity="0.85" />
      <rect x="20" y="7" width="4" height="17" rx="1.5" fill="#fff" />
    </svg>
  );
}

export function Footer({ right }: { right?: string }) {
  return (
    <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", width: "100%" }}>
      <div style={{ display: "flex", alignItems: "center", gap: 14 }}>
        <Mark />
        <div style={{ fontSize: 30, fontWeight: 600, color: C.ink, letterSpacing: -0.5 }}>Batchwise</div>
      </div>
      {right && <div style={{ fontSize: 24, color: C.muted }}>{right}</div>}
    </div>
  );
}

/** Cached forever once it succeeds; a failure throws, so it is retried next time instead of cached. */
async function fetchLogo(url: string): Promise<string> {
  "use cache";
  cacheLife("max");
  const res = await fetch(url, { signal: AbortSignal.timeout(10_000) });
  if (!res.ok) throw new Error(`logo ${res.status}`);
  const type = res.headers.get("content-type") ?? "image/png";
  if (!/^image\/(png|jpe?g|gif|webp)/.test(type)) throw new Error(`logo type ${type}`);
  const buf = Buffer.from(await res.arrayBuffer());
  return `data:${type};base64,${buf.toString("base64")}`;
}

/** A broken or slow logo never breaks the image: callers fall back to initials. */
export async function logoDataUrl(url: string | null): Promise<string | null> {
  if (!url) return null;
  try {
    return await fetchLogo(url);
  } catch (err) {
    console.warn("[og] logo unavailable", url, err instanceof Error ? err.message : err);
    return null;
  }
}
