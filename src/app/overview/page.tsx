import type { Metadata } from "next";
import Link from "next/link";
import { ArrowRight, ArrowUpRight } from "lucide-react";
import { SeriesChart, StackedColumns } from "@/components/charts/series-charts";
import { Sparkline } from "@/components/charts/sparkline";
import { SwitchBarList, type BarListOption } from "@/components/charts/switch-bar-list";
import { CompanyLogo } from "@/components/ui/company-logo";
import { Card, CardFooterLink, CardHeader, Delta, Page, PageHeader, SegmentBar } from "@/components/ui/primitives";
import { StatTile } from "@/components/ui/stat-tile";
import { STATUS_COLOR } from "@/lib/constants";
import { getBatches, getCompanies, getDataset } from "@/lib/data";
import { exploreHref } from "@/lib/filters";
import { formatDate, num, pct } from "@/lib/format";
import { byYear, countBy, isAI, statusCounts, tagTrends, top, trendEndYear } from "@/lib/stats";

export const metadata: Metadata = {
  title: "Overview",
  description: "The YC portfolio in numbers: companies per year, outcomes by cohort, industries, geography and rising themes.",
};

export default function OverviewPage() {
  const all = getCompanies();
  const { updatedAt } = getDataset();
  const end = trendEndYear(all);
  const years = byYear(all, 2005, end);
  const cur = years[years.length - 1];
  const prev = years[years.length - 2];
  const statuses = statusCounts(all);
  const exits = statuses.Acquired + statuses.Public;
  const hiring = all.filter((c) => c.hiring).length;
  const aiTotal = all.filter(isAI).length;
  const aiShare = years.map((y) => (y.total ? y.ai / y.total : 0));
  const batches = getBatches();
  const latest = batches.find((b) => b.year != null && b.year <= end) ?? batches[0];
  const latestCompanies = all.filter((c) => c.batch === latest.batch);

  // Rankings with period switches
  const windows: { id: string; label: string; from: number }[] = [
    { id: "all", label: "All time", from: 0 },
    { id: "5y", label: `Since ${end - 4}`, from: end - 4 },
    { id: "1y", label: `${end} only`, from: end },
  ];
  const industryOptions: BarListOption[] = windows.map((w) => {
    const list = all.filter((c) => (c.year ?? 0) >= w.from && (c.year ?? 0) <= end);
    return {
      id: w.id,
      label: w.label,
      items: top(countBy(list, (c) => c.industry), 6, ["Unspecified"]).map((d) => ({
        ...d,
        note: pct(d.value, list.length),
        href: exploreHref({ industry: [d.label], from: w.from || null }),
      })),
      total: { label: "Total", value: `${num(list.length)} companies` },
    };
  });
  const placeOptions: BarListOption[] = [
    ...windows.slice(0, 2).map((w) => {
      const list = all.filter((c) => (c.year ?? 0) >= w.from && (c.year ?? 0) <= end);
      const outsideUS = list.filter((c) => c.country && c.country !== "United States").length;
      return {
        id: w.id,
        label: w.label,
        items: top(countBy(list, (c) => c.country), 6).map((d) => ({
          ...d,
          note: pct(d.value, list.length),
          href: exploreHref({ country: [d.label], from: w.from || null }),
        })),
        total: { label: "Based outside the US", value: pct(outsideUS, list.length) },
      };
    }),
    {
      id: "cities",
      label: "Top cities",
      items: top(countBy(all, (c) => c.city), 6).map((d) => ({ ...d, note: pct(d.value, all.length), href: exploreHref({ q: d.label }) })),
      total: { label: "Cities represented", value: num(new Set(all.map((c) => c.city).filter(Boolean)).size) },
    },
  ];

  const rising = tagTrends(all, { recent: [end - 1, end], base: [end - 5, end - 2], minRecent: 20 }).slice(0, 6);
  const breakout = all
    .filter((c) => c.topCompany)
    .sort((a, b) => (b.teamSize ?? 0) - (a.teamSize ?? 0))
    .slice(0, 12);

  return (
    <Page>
      <PageHeader
        eyebrow={`Data synced ${formatDate(updatedAt)}`}
        title="The YC landscape"
        description={`Every company Y Combinator has funded since 2005: what they build, where they come from, and how they turned out.`}
      />

      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <StatTile
          label="Companies funded"
          value={num(all.length)}
          trend={years.slice(-14).map((y) => y.total)}
          footer={<Delta value={cur.total / prev.total - 1} suffix={`vs ${end - 1}`} />}
        />
        <StatTile
          label="Building with AI"
          value={pct(cur.ai, cur.total)}
          unit={`of ${end}`}
          trend={aiShare.slice(-14)}
          trendColor="var(--series-3)"
          footer={<span className="text-[12.5px] text-muted">{num(aiTotal)} AI companies all-time</span>}
        />
        <StatTile
          label="Exits"
          value={num(exits)}
          unit={pct(exits, all.length, 1)}
          footer={
            <span className="text-[12.5px] text-muted">
              {num(statuses.Acquired)} acquired · {num(statuses.Public)} public
            </span>
          }
        />
        <StatTile
          label="Hiring right now"
          value={num(hiring)}
          footer={
            <Link href="/?hiring=1" className="inline-flex items-center gap-1 text-[12.5px] font-medium text-brand hover:underline">
              Browse open roles <ArrowRight className="size-3.5" />
            </Link>
          }
        />
      </div>

      <div className="mt-4 grid grid-cols-1 gap-4 lg:grid-cols-2">
        <Card>
          <CardHeader title="Companies per year" subtitle="Each year's cohort, and how many build with AI" />
          <SeriesChart
            data={years.map((y) => ({ year: y.year, total: y.total, ai: y.ai }))}
            series={[
              { key: "total", label: "All companies", color: "var(--series-1)" },
              { key: "ai", label: "AI-tagged", color: "var(--series-3)", type: "line" },
            ]}
          />
        </Card>
        <Card>
          <CardHeader title="How each cohort turned out" subtitle="Status today, by batch year · click a year to explore it" />
          <StackedColumns
            data={years.map((y) => ({ year: y.year, Public: y.Public, Acquired: y.Acquired, Active: y.Active, Inactive: y.Inactive }))}
            stacks={[
              { key: "Public", label: "Public", color: STATUS_COLOR.Public },
              { key: "Acquired", label: "Acquired", color: STATUS_COLOR.Acquired },
              { key: "Active", label: "Active", color: STATUS_COLOR.Active },
              { key: "Inactive", label: "Inactive", color: STATUS_COLOR.Inactive },
            ]}
            hrefTemplate="/?from={year}&to={year}"
          />
        </Card>
      </div>

      <div className="mt-4 grid grid-cols-1 gap-4 lg:grid-cols-2">
        <SwitchBarList title="What they build" subtitle="Companies by industry" options={industryOptions} />
        <SwitchBarList title="Where they're based" subtitle="Headquarters location" options={placeOptions} color="var(--series-3)" />
      </div>

      <div className="mt-4 grid grid-cols-1 gap-4 lg:grid-cols-5">
        <Card className="lg:col-span-3">
          <CardHeader
            title="Rising themes"
            subtitle={`Tags with the biggest jump in share: ${end - 1}–${end} vs ${end - 5}–${end - 2}`}
            action={
              <Link href="/trends" className="text-[12.5px] font-medium text-brand hover:underline">
                All trends
              </Link>
            }
          />
          <ul className="divide-y divide-line">
            {rising.map((t) => (
              <li key={t.tag}>
                <Link
                  href={exploreHref({ tag: [t.tag], from: end - 1 })}
                  className="group -mx-2 flex items-center gap-4 rounded-lg px-2 py-2.5 transition-colors hover:bg-card-hover"
                >
                  <span className="min-w-0 flex-1">
                    <span className="block truncate text-[13.5px] font-medium text-ink">{t.tag}</span>
                    <span className="text-[12px] text-muted">
                      {num(t.recentCount)} companies · {(t.baseShare * 100).toFixed(1)}% → {(t.recentShare * 100).toFixed(1)}%
                    </span>
                  </span>
                  <Sparkline values={t.series.map((s) => s.share)} width={88} height={30} color="var(--series-1)" baseline="min" />
                  <span className="w-14 text-right text-[13px] font-semibold text-up tabular">
                    +{(t.delta * 100).toFixed(1)}
                    <span className="text-[11px] font-medium">pt</span>
                  </span>
                </Link>
              </li>
            ))}
          </ul>
        </Card>

        <Card className="flex flex-col lg:col-span-2">
          <CardHeader
            title={`Latest batch: ${latest.batch}`}
            subtitle={`${num(latest.count)} companies · ${latest.countries} countries`}
          />
          <SegmentBar
            label={`${latest.batch} outcomes`}
            parts={(["Active", "Acquired", "Public", "Inactive"] as const).map((s) => ({
              label: s,
              value: latest.statuses[s],
              color: STATUS_COLOR[s],
            }))}
          />
          <div className="mt-5 grid grid-cols-3 gap-3 text-center">
            <div className="rounded-xl bg-raised p-3">
              <div className="text-lg font-semibold">{pct(latest.ai, latest.count)}</div>
              <div className="text-[11.5px] text-muted">AI-tagged</div>
            </div>
            <div className="rounded-xl bg-raised p-3">
              <div className="text-lg font-semibold">{pct(latest.hiring, latest.count)}</div>
              <div className="text-[11.5px] text-muted">Hiring</div>
            </div>
            <div className="rounded-xl bg-raised p-3">
              <div className="truncate text-lg font-semibold">{latest.topIndustries[0]?.label ?? "—"}</div>
              <div className="text-[11.5px] text-muted">Top industry</div>
            </div>
          </div>
          <ul className="mt-5 space-y-1.5">
            {latest.topIndustries.map((d) => (
              <li key={d.label} className="flex items-center justify-between text-[12.5px]">
                <span className="text-ink-2">{d.label}</span>
                <span className="tabular text-muted">{pct(d.value, latest.count)}</span>
              </li>
            ))}
          </ul>
          <div className="mt-5 flex flex-wrap gap-1.5">
            {latestCompanies
              .filter((c) => c.logo)
              .sort((a, b) => (b.teamSize ?? 0) - (a.teamSize ?? 0))
              .slice(0, 14)
              .map((c) => (
                <Link key={c.slug} href={`/companies/${c.slug}`} title={c.name} className="rounded-lg transition-transform hover:-translate-y-0.5">
                  <CompanyLogo src={c.logo} name={c.name} size="md" />
                </Link>
              ))}
          </div>
          <div className="mt-auto">
            <CardFooterLink href={`/batches/${latest.slug}`}>See the full {latest.batch} batch</CardFooterLink>
          </div>
        </Card>
      </div>

      <Card className="mt-4">
        <CardHeader
          title="Breakout companies"
          subtitle="YC's own list of its most successful companies"
          action={
            <Link href="/?top=1&sort=team" className="text-[12.5px] font-medium text-brand hover:underline">
              View all
            </Link>
          }
        />
        <ul className="grid grid-cols-1 gap-2 sm:grid-cols-2 lg:grid-cols-3">
          {breakout.map((c) => (
            <li key={c.slug}>
              <Link
                href={`/companies/${c.slug}`}
                className="group flex items-center gap-3 rounded-xl bg-raised/60 p-3 transition-colors hover:bg-raised"
              >
                <CompanyLogo src={c.logo} name={c.name} size="md" />
                <span className="min-w-0 flex-1">
                  <span className="flex items-center gap-1.5 text-[13.5px] font-medium text-ink">
                    {c.name}
                    <ArrowUpRight className="size-3.5 text-muted opacity-0 transition-opacity group-hover:opacity-100" />
                  </span>
                  <span className="block truncate text-[12px] text-muted">{c.oneLiner}</span>
                </span>
                <span className="shrink-0 text-[11.5px] text-muted">{c.batch}</span>
              </Link>
            </li>
          ))}
        </ul>
      </Card>

    </Page>
  );
}
