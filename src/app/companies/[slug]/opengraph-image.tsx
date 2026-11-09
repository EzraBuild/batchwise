import { ImageResponse } from "next/og";
import { C, Footer, logoDataUrl, OG_SIZE, ogOptions } from "@/components/og";
import { getCompany } from "@/lib/data";
import { initials, num } from "@/lib/format";

export const alt = "Company profile on Batchwise";
export const size = OG_SIZE;
export const contentType = "image/png";

const STATUS_DOT: Record<string, string> = {
  Active: "#12996a",
  Acquired: "#2a78d6",
  Public: "#e0a000",
  Inactive: "#9aa8a0",
};

export default async function Image({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  const c = getCompany(slug);
  if (!c) {
    return new ImageResponse(
      (
        <div style={{ width: "100%", height: "100%", display: "flex", padding: 72, background: C.page }}>
          <Footer />
        </div>
      ),
      ogOptions(),
    );
  }

  const logo = await logoDataUrl(c.logo);
  const oneLiner = c.oneLiner.length > 110 ? `${c.oneLiner.slice(0, 107)}…` : c.oneLiner;
  const chips = [c.batch, c.subindustry ?? c.industry, c.teamSize ? `${num(c.teamSize)} people` : null].filter((x): x is string => !!x);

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
          background: `radial-gradient(70% 80% at 0% 0%, #d6efe3 0%, ${C.page} 65%)`,
        }}
      >
        <div style={{ display: "flex", alignItems: "center", gap: 40 }}>
          <div
            style={{
              width: 168,
              height: 168,
              borderRadius: 36,
              background: "#fff",
              border: `2px solid ${C.line}`,
              display: "flex",
              alignItems: "center",
              justifyContent: "center",
              overflow: "hidden",
            }}
          >
            {logo ? (
              // eslint-disable-next-line @next/next/no-img-element -- next/og renders plain <img>
              <img src={logo} width={140} height={140} style={{ objectFit: "contain" }} alt="" />
            ) : (
              <div style={{ fontSize: 64, fontWeight: 600, color: C.ink2 }}>{initials(c.name)}</div>
            )}
          </div>
          <div style={{ display: "flex", flexDirection: "column", flex: 1 }}>
            <div style={{ display: "flex", alignItems: "center", gap: 16 }}>
              <div style={{ fontSize: 76, fontWeight: 600, color: C.ink, letterSpacing: -2.5, lineHeight: 1 }}>{c.name}</div>
            </div>
            <div style={{ display: "flex", alignItems: "center", gap: 10, marginTop: 18, fontSize: 26, color: C.ink2 }}>
              <div style={{ width: 14, height: 14, borderRadius: 999, background: STATUS_DOT[c.status] ?? C.muted }} />
              {[c.status, c.hiring && "Hiring", c.topCompany && "Top company"].filter(Boolean).join(" · ")}
            </div>
          </div>
        </div>

        <div style={{ display: "flex", flexDirection: "column", gap: 28 }}>
          {oneLiner && <div style={{ fontSize: 40, color: C.ink, lineHeight: 1.25, letterSpacing: -0.5 }}>{oneLiner}</div>}
          <div style={{ display: "flex", gap: 14 }}>
            {chips.map((t) => (
              <div
                key={t}
                style={{ display: "flex", padding: "10px 22px", borderRadius: 999, background: C.brandSoft, color: C.brandStrong, fontSize: 24, fontWeight: 600 }}
              >
                {t}
              </div>
            ))}
          </div>
        </div>

        <Footer right="YC company profile" />
      </div>
    ),
    ogOptions(),
  );
}
