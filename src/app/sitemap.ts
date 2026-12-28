import type { MetadataRoute } from "next";
import { getBatches, getCompanies, getDataset, getIndustries } from "@/lib/data";
import { siteUrl } from "@/lib/site";

// Written to a file at build time (the site is a static export).
export const dynamic = "force-static";

export default function sitemap(): MetadataRoute.Sitemap {
  const base = siteUrl();
  const lastModified = new Date(getDataset().updatedAt);
  const page = (path: string, priority: number, changeFrequency: "daily" | "weekly" = "weekly") => ({
    url: `${base}${path}`,
    lastModified,
    changeFrequency,
    priority,
  });
  return [
    page("/", 1, "daily"),
    page("/overview", 0.8, "daily"),
    page("/batches", 0.7),
    page("/industries", 0.7),
    page("/trends", 0.7),
    page("/apply", 0.8, "daily"),
    page("/about", 0.3),
    ...getBatches().map((b) => page(`/batches/${b.slug}`, 0.6)),
    ...getIndustries().map((i) => page(`/industries/${i.slug}`, 0.6)),
    ...getCompanies().map((c) => page(`/companies/${c.slug}`, c.topCompany ? 0.7 : 0.5)),
  ];
}
