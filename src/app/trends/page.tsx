import type { Metadata } from "next";
import Link from "next/link";
import { ColumnChart, SeriesChart } from "@/components/charts/series-charts";
import { Sparkline } from "@/components/charts/sparkline";
import { TagCompare, type TagSeries } from "@/components/charts/tag-compare";
import { Card, CardHeader, Page, PageHeader } from "@/components/ui/primitives";
import { getCompanies } from "@/lib/data";
import { exploreHref } from "@/lib/filters";
import { num } from "@/lib/format";
import { byYear, countBy, medianTeamSize, tagTrends, top, trendEndYear, type TagTrend } from "@/lib/stats";

export const metadata: Metadata = {
  title: "Trends",
  description: "How Y Combinator's portfolio is changing: rising and fading themes, the AI wave, geography and outcomes by cohort.",
};

function TrendList({ items, end, tone }: { items: TagTrend[]; end: number; tone: "up" | "down" }) {
  return (
    <ul className="divide-y divide-line">
      {items.map((t) => (
        <li key={t.tag}>
          <Link
            href={exploreHref({ tag: [t.tag], from: tone === "up" ? end - 1 : null })}
            className="-mx-2 flex items-center gap-3 rounded-lg px-2 py-2.5 transition-colors hover:bg-card-hover"
          >
            <span className="min-w-0 flex-1">
              <span className="block truncate text-[13.5px] font-medium text-ink">{t.tag}</span>
              <span className="text-[12px] text-muted">
                {(t.baseShare * 100).toFixed(1)}% → {(t.recentShare * 100).toFixed(1)}% of companies
              </span>
            </span>
            <Sparkline values={t.series.map((s) => s.share)} width={80} height={28} color={tone === "up" ? "var(--series-1)" : "var(--series-3)"} baseline="min" />
            <span className={`tabular w-14 text-right text-[13px] font-semibold ${tone === "up" ? "text-up" : "text-down"}`}>
              {t.delta > 0 ? "+" : ""}
              {(t.delta * 100).toFixed(1)}
              <span className="text-[11px] font-medium">pt</span>
            </span>
          </Link>
        </li>
      ))}
    </ul>
  );
}

export default function TrendsPage() {
  const all = getCompanies();
  const end = trendEndYear(all);
  const start = 2012;
  const years = byYear(all, start, end);
  const yearList = years.map((y) => y.year);
  const recent: [number, number] = [end - 1, end];
  const base: [number, number] = [end - 5, end - 2];

  const rising = tagTrends(all, { recent, base, minRecent: 20 }).slice(0, 8);
  const fading = tagTrends(all, { recent, base, minRecent: 20, direction: "down" }).slice(0, 8);

  // Tag share per cohort for the comparison tool (top tags only, keeps payload small).
  const topTags = top(countBy(all, (c) => c.tags), 120).map((t) => t.label);
  const idx = new Map(topTags.map((t, i) => [t, i]));
  const counts = topTags.map(() => yearList.map(() => 0));
  for (const c of all) {
    if (!c.year || c.year < start || c.year > end) continue;
    for (const t of c.tags) {
      const i = idx.get(t);
      if (i !== undefined) counts[i][c.year - start]++;
    }
  }
  const tagSeries: TagSeries[] = topTags.map((tag, i) => ({
    tag,
    total: counts[i].reduce((s, n) => s + n, 0),
    shares: counts[i].map((n, j) => (years[j].total ? n / years[j].total : 0)),
  }));

  const geo = years.map((y) => {
    const cohort = all.filter((c) => c.year === y.year);
    const known = cohort.filter((c) => c.country);
    return { year: y.year, outside: known.length ? known.filter((c) => c.country !== "United States").length / known.length : 0 };
  });
  const outcomes = byYear(all, 2008, end).map((y) => ({
    year: y.year,
    exited: y.total ? (y.Acquired + y.Public) / y.total : 0,
    inactive: y.total ? y.Inactive / y.total : 0,
  }));
  const teams = byYear(all, 2008, end).map((y) => ({
    label: String(y.year),
    value: medianTeamSize(all.filter((c) => c.year === y.year && c.teamSize)) ?? 0,
  }));

  return (
    <Page>
      <PageHeader
        title="Trends"
        description={`How YC's portfolio is shifting. "Recent" means ${recent[0]}–${recent[1]}; the comparison window is ${base[0]}–${base[1]}. Tags are self-reported by companies.`}
      />

      <Card>
        <CardHeader title="Compare themes over time" subtitle="Share of each year's cohort carrying a tag. Add up to four." />
        <TagCompare years={yearList} tags={tagSeries} initial={["AI", "SaaS", "Fintech", "Developer Tools"]} />
      </Card>

      <div className="mt-4 grid grid-cols-1 gap-4 lg:grid-cols-2">
        <Card>
          <CardHeader title="Rising" subtitle="Biggest gains in share of companies" />
          <TrendList items={rising} end={end} tone="up" />
        </Card>
        <Card>
          <CardHeader title="Fading" subtitle="Biggest drops in share of companies" />
          <TrendList items={fading} end={end} tone="down" />
        </Card>
      </div>

      <div className="mt-4 grid grid-cols-1 gap-4 lg:grid-cols-2">
        <Card>
          <CardHeader title="Going global" subtitle="Share of each cohort headquartered outside the US" />
          <SeriesChart data={geo} format="percent" series={[{ key: "outside", label: "Outside the US", color: "var(--series-3)" }]} />
        </Card>
        <Card>
          <CardHeader title="Exits and shutdowns by cohort" subtitle="Older cohorts have had more time for both" />
          <SeriesChart
            data={outcomes}
            format="percent"
            series={[
              { key: "exited", label: "Acquired or public", color: "var(--series-2)" },
              { key: "inactive", label: "Shut down", color: "var(--series-3)", type: "line" },
            ]}
          />
        </Card>
      </div>

      <Card className="mt-4">
        <CardHeader
          title="How big do they get?"
          subtitle={`Median team size today, by batch year (${num(all.filter((c) => c.teamSize).length)} companies report a size)`}
        />
        <ColumnChart data={teams} color="var(--series-2)" unit="median team size" height={220} />
      </Card>
    </Page>
  );
}
