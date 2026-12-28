import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { ChevronLeft, ChevronRight, Star } from "lucide-react";
import { BarList } from "@/components/charts/bar-list";
import { CompanyGrid, type GridItem } from "@/components/ui/company-grid";
import { CompanyLogo } from "@/components/ui/company-logo";
import {
  Breadcrumbs,
  ButtonLink,
  Card,
  CardHeader,
  Chip,
  Delta,
  Legend,
  Page,
  PageHeader,
  SegmentBar,
} from "@/components/ui/primitives";
import { StatTile } from "@/components/ui/stat-tile";
import { STATUS_COLOR, STATUSES, TEAM_SIZES, teamSizeBucket } from "@/lib/constants";
import { getBatch, getBatches } from "@/lib/data";
import { exploreHref } from "@/lib/filters";
import { num, pct } from "@/lib/format";
import { countBy, medianTeamSize, top } from "@/lib/stats";

export const dynamicParams = false;

export function generateStaticParams() {
  return getBatches().map((b) => ({ slug: b.slug }));
}

export async function generateMetadata({ params }: PageProps<"/batches/[slug]">): Promise<Metadata> {
  const { slug } = await params;
  const b = getBatch(slug);
  if (!b) return { title: "Batch not found" };
  return {
    title: `YC ${b.summary.batch}`,
    description: `All ${b.summary.count} companies from Y Combinator's ${b.summary.batch} batch: industries, locations, outcomes.`,
  };
}

export default async function BatchPage({ params }: PageProps<"/batches/[slug]">) {
  const { slug } = await params;
  const data = getBatch(slug);
  if (!data) notFound();
  const { summary: b, companies } = data;

  const all = getBatches();
  const i = all.findIndex((x) => x.slug === slug);
  const newer = i > 0 ? all[i - 1] : null;
  const older = i < all.length - 1 ? all[i + 1] : null;
  const exits = b.statuses.Acquired + b.statuses.Public;
  const ordinal = all.length - i;

  const industries = top(countBy(companies, (c) => c.industry), 8, ["Unspecified"]);
  const countries = top(countBy(companies, (c) => c.country), 8);
  const tags = top(countBy(companies, (c) => c.tags), 14);
  const partners = top(countBy(companies, (c) => c.partner), 8);
  const sizes = countBy(companies, (c) => teamSizeBucket(c.teamSize));
  const sorted = [...companies].sort(
    (a, b) => Number(b.topCompany) - Number(a.topCompany) || (b.teamSize ?? 0) - (a.teamSize ?? 0) || a.name.localeCompare(b.name),
  );
  const notable = sorted.slice(0, 6);

  return (
    <Page>
      <Breadcrumbs items={[{ label: "Batches", href: "/batches" }, { label: b.batch }]} />
      <div className="mt-5">
        <PageHeader
          title={b.batch}
          description={`YC's ${ordinal}${ordinal % 10 === 1 && ordinal !== 11 ? "st" : ordinal % 10 === 2 && ordinal !== 12 ? "nd" : ordinal % 10 === 3 && ordinal !== 13 ? "rd" : "th"} batch: ${num(b.count)} companies from ${b.countries} ${b.countries === 1 ? "country" : "countries"}.`}
          actions={
            <>
              {older && (
                <ButtonLink href={`/batches/${older.slug}`}>
                  <ChevronLeft className="size-4" /> {older.batch}
                </ButtonLink>
              )}
              {newer && (
                <ButtonLink href={`/batches/${newer.slug}`}>
                  {newer.batch} <ChevronRight className="size-4" />
                </ButtonLink>
              )}
            </>
          }
        />
      </div>

      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <StatTile
          label="Companies"
          value={num(b.count)}
          footer={older ? <Delta value={b.count / older.count - 1} suffix={`vs ${older.batch}`} /> : undefined}
        />
        <StatTile label="Still active" value={pct(b.statuses.Active, b.count)} footer={<span className="text-[12.5px] text-muted">{num(b.statuses.Active)} companies</span>} />
        <StatTile
          label="Exited"
          value={pct(exits, b.count)}
          footer={
            <span className="text-[12.5px] text-muted">
              {num(b.statuses.Acquired)} acquired · {num(b.statuses.Public)} public
            </span>
          }
        />
        <StatTile
          label="Building with AI"
          value={pct(b.ai, b.count)}
          footer={<span className="text-[12.5px] text-muted">{num(b.hiring)} hiring now</span>}
        />
      </div>

      <Card className="mt-4">
        <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
          <h2 className="text-[15px] font-semibold">Where {b.batch} is today</h2>
          <Legend items={STATUSES.map((s) => ({ label: `${s} ${num(b.statuses[s])}`, color: STATUS_COLOR[s] }))} />
        </div>
        <SegmentBar
          className="mt-4 h-3"
          label={`${b.batch} outcomes`}
          parts={STATUSES.map((s) => ({ label: s, value: b.statuses[s], color: STATUS_COLOR[s] }))}
        />
      </Card>

      <div className="mt-4 grid grid-cols-1 gap-4 lg:grid-cols-2">
        <Card>
          <CardHeader title="Industries" subtitle="Click to see those companies" />
          <BarList
            items={industries.map((d) => ({ ...d, note: pct(d.value, b.count), href: exploreHref({ batch: [b.batch], industry: [d.label] }) }))}
          />
        </Card>
        <Card>
          <CardHeader title="Headquarters" subtitle="By country" />
          <BarList
            color="var(--series-3)"
            items={countries.map((d) => ({ ...d, note: pct(d.value, b.count), href: exploreHref({ batch: [b.batch], country: [d.label] }) }))}
          />
        </Card>
        <Card>
          <CardHeader title="Team size today" subtitle={`Median: ${medianTeamSize(companies) ?? "—"} people`} />
          <BarList
            color="var(--series-2)"
            items={TEAM_SIZES.map((s) => ({
              label: `${s.label} people`,
              value: sizes.get(s.id) ?? 0,
              href: exploreHref({ batch: [b.batch], size: [s.id] }),
            }))}
          />
        </Card>
        <Card>
          <CardHeader title="Common tags" subtitle="What companies in this batch say they do" />
          <div className="flex flex-wrap gap-1.5">
            {tags.map((t) => (
              <Chip key={t.label} href={exploreHref({ batch: [b.batch], tag: [t.label] })}>
                {t.label} <span className="font-normal text-muted">{t.value}</span>
              </Chip>
            ))}
          </div>
          {partners.length > 0 && (
            <>
              <h3 className="mt-6 mb-2 text-[13px] font-semibold">YC group partners</h3>
              <div className="flex flex-wrap gap-1.5">
                {partners.map((p) => (
                  <Chip key={p.label} href={exploreHref({ batch: [b.batch], partner: [p.label] })}>
                    {p.label} <span className="font-normal text-muted">{p.value}</span>
                  </Chip>
                ))}
              </div>
            </>
          )}
        </Card>
      </div>

      {notable.length > 0 && (
        <Card className="mt-4">
          <CardHeader title="Notable companies" subtitle="Top companies first, then by team size" />
          <ul className="grid grid-cols-1 gap-2 sm:grid-cols-2 lg:grid-cols-3">
            {notable.map((c) => (
              <li key={c.slug}>
                <Link href={`/companies/${c.slug}`} className="flex items-center gap-3 rounded-xl bg-raised/60 p-3 transition-colors hover:bg-raised">
                  <CompanyLogo src={c.logo} name={c.name} />
                  <span className="min-w-0 flex-1">
                    <span className="flex items-center gap-1.5 text-[13.5px] font-medium">
                      {c.name}
                      {c.topCompany && <Star className="size-3 fill-[var(--accent)] text-accent" />}
                    </span>
                    <span className="block truncate text-[12px] text-muted">{c.oneLiner}</span>
                  </span>
                  {c.teamSize && <span className="tabular shrink-0 text-[11.5px] text-muted">{num(c.teamSize)} ppl</span>}
                </Link>
              </li>
            ))}
          </ul>
        </Card>
      )}

      <Card className="mt-4">
        <CardHeader
          title={`All ${num(b.count)} companies`}
          action={
            <Link href={exploreHref({ batch: [b.batch] })} className="text-[12.5px] font-medium text-brand hover:underline">
              Filter in explorer
            </Link>
          }
        />
        <CompanyGrid items={sorted.map((c): GridItem => [c.slug, c.name, c.logo, c.oneLiner, c.status])} />
      </Card>
    </Page>
  );
}
