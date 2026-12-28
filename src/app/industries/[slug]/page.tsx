import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { Star } from "lucide-react";
import { BarList } from "@/components/charts/bar-list";
import { SeriesChart, StackedColumns } from "@/components/charts/series-charts";
import { CompanyLogo } from "@/components/ui/company-logo";
import { Breadcrumbs, Card, CardHeader, Chip, Page, PageHeader } from "@/components/ui/primitives";
import { StatTile } from "@/components/ui/stat-tile";
import { STATUS_COLOR } from "@/lib/constants";
import { getCompanies, getIndustries, getIndustry } from "@/lib/data";
import { exploreHref } from "@/lib/filters";
import { num, pct } from "@/lib/format";
import { byYear, countBy, isAI, statusCounts, tagTrends, top, trendEndYear } from "@/lib/stats";

export const dynamicParams = false;

export function generateStaticParams() {
  return getIndustries().map((i) => ({ slug: i.slug }));
}

export async function generateMetadata({ params }: PageProps<"/industries/[slug]">): Promise<Metadata> {
  const { slug } = await params;
  const d = getIndustry(slug);
  if (!d) return { title: "Industry not found" };
  return {
    title: `${d.info.name} startups`,
    description: `${d.info.count} Y Combinator ${d.info.name} companies: subindustries, trends, outcomes and notable startups.`,
  };
}

export default async function IndustryPage({ params }: PageProps<"/industries/[slug]">) {
  const { slug } = await params;
  const d = getIndustry(slug);
  if (!d) notFound();
  const { info, companies } = d;

  const all = getCompanies();
  const end = trendEndYear(all);
  const start = 2008;
  const mine = byYear(companies, start, end);
  const everyone = byYear(all, start, end);
  const shareRows = mine.map((r, i) => ({ year: r.year, share: everyone[i].total ? r.total / everyone[i].total : 0 }));
  const statuses = statusCounts(companies);
  const exits = statuses.Acquired + statuses.Public;
  const hiring = companies.filter((c) => c.hiring).length;
  const recentAI = companies.filter((c) => (c.year ?? 0) >= end - 1);
  const rising = tagTrends(companies, { recent: [end - 1, end], base: [end - 5, end - 2], minRecent: 5 }).slice(0, 8);
  const notable = [...companies]
    .sort((a, b) => Number(b.topCompany) - Number(a.topCompany) || (b.teamSize ?? 0) - (a.teamSize ?? 0))
    .slice(0, 9);

  return (
    <Page>
      <Breadcrumbs items={[{ label: "Industries", href: "/industries" }, { label: info.name }]} />
      <div className="mt-5">
        <PageHeader
          title={info.name}
          description={`${num(info.count)} YC companies, ${pct(info.count, all.length)} of everything YC has funded.`}
          actions={
            <Link
              href={exploreHref({ industry: [info.name] })}
              className="inline-flex h-9 items-center rounded-lg bg-brand px-3.5 text-[13px] font-medium text-white hover:bg-brand-strong"
            >
              Browse all {num(info.count)}
            </Link>
          }
        />
      </div>

      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <StatTile
          label={`Share of ${end} cohort`}
          value={`${(shareRows[shareRows.length - 1].share * 100).toFixed(0)}%`}
          trend={shareRows.slice(-12).map((r) => r.share)}
          footer={<span className="text-[12.5px] text-muted">{num(mine[mine.length - 1].total)} companies in {end}</span>}
        />
        <StatTile label="Still active" value={pct(statuses.Active, companies.length)} footer={<span className="text-[12.5px] text-muted">{num(statuses.Active)} companies</span>} />
        <StatTile
          label="Exited"
          value={pct(exits, companies.length)}
          footer={
            <span className="text-[12.5px] text-muted">
              {num(statuses.Acquired)} acquired · {num(statuses.Public)} public
            </span>
          }
        />
        <StatTile
          label="Building with AI"
          value={pct(recentAI.filter(isAI).length, recentAI.length)}
          unit={`since ${end - 1}`}
          footer={<span className="text-[12.5px] text-muted">{num(hiring)} hiring now</span>}
        />
      </div>

      <div className="mt-4 grid grid-cols-1 gap-4 lg:grid-cols-2">
        <Card>
          <CardHeader title="Companies per year" subtitle={`${info.name} companies in each cohort`} />
          <SeriesChart data={mine.map((r) => ({ year: r.year, total: r.total }))} series={[{ key: "total", label: info.name, color: "var(--series-1)" }]} />
        </Card>
        <Card>
          <CardHeader title="Share of each cohort" subtitle={`${info.name} as a percent of all YC companies that year`} />
          <SeriesChart
            data={shareRows}
            format="percent"
            series={[{ key: "share", label: "Share of cohort", color: "var(--series-2)" }]}
          />
        </Card>
      </div>

      <div className="mt-4 grid grid-cols-1 gap-4 lg:grid-cols-2">
        <Card>
          <CardHeader title="Subindustries" subtitle="Click one to see its companies" />
          {info.subindustries.length ? (
            <BarList
              labelWidth="w-[42%] sm:w-[200px]"
              items={info.subindustries.map((s) => ({
                label: s.name,
                value: s.count,
                note: pct(s.count, info.count),
                href: exploreHref({ sub: [s.name] }),
              }))}
            />
          ) : (
            <p className="text-[13px] text-muted">YC doesn&apos;t split {info.name} into subindustries.</p>
          )}
        </Card>
        <Card>
          <CardHeader title="Outcomes by cohort" subtitle="Where each year's companies are today" />
          <StackedColumns
            height={240}
            data={byYear(companies, 2010, end).map((y) => ({ year: y.year, Public: y.Public, Acquired: y.Acquired, Active: y.Active, Inactive: y.Inactive }))}
            stacks={[
              { key: "Public", label: "Public", color: STATUS_COLOR.Public },
              { key: "Acquired", label: "Acquired", color: STATUS_COLOR.Acquired },
              { key: "Active", label: "Active", color: STATUS_COLOR.Active },
              { key: "Inactive", label: "Inactive", color: STATUS_COLOR.Inactive },
            ]}
          />
        </Card>
      </div>

      <div className="mt-4 grid grid-cols-1 gap-4 lg:grid-cols-5">
        <Card className="lg:col-span-2">
          <CardHeader title="Rising tags" subtitle={`Biggest share gains within ${info.name}, ${end - 1}–${end}`} />
          <ul className="space-y-2">
            {rising.map((t) => (
              <li key={t.tag} className="flex items-center justify-between gap-3 text-[13px]">
                <Link href={exploreHref({ industry: [info.name], tag: [t.tag] })} className="truncate text-ink hover:text-brand">
                  {t.tag}
                </Link>
                <span className="tabular shrink-0 text-muted">
                  {(t.baseShare * 100).toFixed(0)}% → <span className="font-medium text-ink">{(t.recentShare * 100).toFixed(0)}%</span>
                </span>
              </li>
            ))}
          </ul>
          <h3 className="mt-6 mb-2 text-[13px] font-semibold">Top countries</h3>
          <div className="flex flex-wrap gap-1.5">
            {top(countBy(companies, (c) => c.country), 8).map((c) => (
              <Chip key={c.label} href={exploreHref({ industry: [info.name], country: [c.label] })}>
                {c.label} <span className="font-normal text-muted">{c.value}</span>
              </Chip>
            ))}
          </div>
        </Card>
        <Card className="lg:col-span-3">
          <CardHeader title="Notable companies" subtitle="Top companies first, then by team size" />
          <ul className="grid grid-cols-1 gap-x-6 sm:grid-cols-2">
            {notable.map((c) => (
              <li key={c.slug}>
                <Link href={`/companies/${c.slug}`} className="-mx-2 flex items-center gap-3 rounded-lg px-2 py-2 transition-colors hover:bg-card-hover">
                  <CompanyLogo src={c.logo} name={c.name} size="sm" />
                  <span className="min-w-0 flex-1">
                    <span className="flex items-center gap-1.5 text-[13px] font-medium">
                      <span className="truncate">{c.name}</span>
                      {c.topCompany && <Star className="size-3 shrink-0 fill-[var(--accent)] text-accent" />}
                    </span>
                    <span className="block truncate text-[11.5px] text-muted">{c.oneLiner}</span>
                  </span>
                  <span className="shrink-0 text-[11.5px] text-muted">{c.batch}</span>
                </Link>
              </li>
            ))}
          </ul>
        </Card>
      </div>
    </Page>
  );
}
