import type { Metadata, Viewport } from "next";
import { Geist } from "next/font/google";
import { Analytics } from "@vercel/analytics/next";
import { AppShell } from "@/components/shell/app-shell";
import { SITE } from "@/lib/constants";
import { getDataset } from "@/lib/data";
import { formatDate, num } from "@/lib/format";
import { siteUrl } from "@/lib/site";
import "./globals.css";

const geist = Geist({ variable: "--font-geist-sans", subsets: ["latin"] });

export const metadata: Metadata = {
  metadataBase: new URL(siteUrl()),
  title: { default: `${SITE.name} · ${SITE.tagline}`, template: `%s · ${SITE.name}` },
  description: SITE.description,
  openGraph: { siteName: SITE.name, type: "website" },
  twitter: { card: "summary_large_image" },
};

export const viewport: Viewport = {
  themeColor: "#f4f8f5",
  colorScheme: "light",
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  const { updatedAt, companies } = getDataset();
  return (
    <html lang="en" className={`${geist.variable} antialiased`}>
      <body className="min-h-dvh">
        <AppShell total={num(companies.length)} updatedAt={formatDate(updatedAt)}>
          {children}
        </AppShell>
        <Analytics />
      </body>
    </html>
  );
}
