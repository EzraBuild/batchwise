import { ImageResponse } from "next/og";
import { C, Footer, ogOptions } from "@/components/og";
import { getBatches, getCompanies } from "@/lib/data";
import { num } from "@/lib/format";

/*
 * The site's share image, written to out/og.png at build time. A route with a
 * .png name (not the opengraph-image convention, which writes a file with no
 * extension) so GitHub Pages serves it as image/png. Linked from the root
 * layout's metadata.
 */
export const dynamic = "force-static";

export async function GET() {
  const total = getCompanies().length;
  const batches = getBatches().length;
  return new ImageResponse(
    (
      <div
        style={{
          width: "100%",
          height: "100%",
          display: "flex",
          flexDirection: "column",
          justifyContent: "space-between",
          padding: 72,
          fontFamily: "Geist",
          background: `radial-gradient(70% 80% at 50% 0%, #d6efe3 0%, ${C.page} 70%)`,
        }}
      >
        <Footer />
        <div style={{ display: "flex", flexDirection: "column" }}>
          <div style={{ fontSize: 84, fontWeight: 600, color: C.ink, letterSpacing: -3, lineHeight: 1.02 }}>Every YC startup,</div>
          <div style={{ fontSize: 84, fontWeight: 600, color: C.ink, letterSpacing: -3, lineHeight: 1.02 }}>in one place</div>
          <div style={{ marginTop: 28, fontSize: 32, color: C.ink2 }}>
            {`Search and filter ${num(total)} companies from ${batches} batches.`}
          </div>
        </div>
        <div style={{ display: "flex", gap: 14 }}>
          {["By batch", "By industry", "By country", "Hiring now", "Compare"].map((t) => (
            <div
              key={t}
              style={{ display: "flex", padding: "10px 22px", borderRadius: 999, background: "#fff", border: `2px solid ${C.line}`, fontSize: 24, color: C.ink2 }}
            >
              {t}
            </div>
          ))}
        </div>
      </div>
    ),
    ogOptions(),
  );
}
