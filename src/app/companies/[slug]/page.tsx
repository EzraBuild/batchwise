import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { Suspense } from "react";
import { ArrowUpRight, Briefcase, Globe, MapPin, Star, Users } from "lucide-react";
import { ColumnChart } from "@/components/charts/series-charts";
import { OpenRoles, OpenRolesSkeleton } from "@/components/company/open-roles";
import { CompanyLogo } from "@/components/ui/company-logo";
import { AppliedToggle, CompareToggle, SaveButton } from "@/components/ui/list-buttons";
import {
  Breadcrumbs,
  ButtonLink,
  Card,
  CardFooterLink,
  CardHeader,
  Chip,
  Page,
  SegmentBar,
  StatusBadge,
} from "@/components/ui/primitives";
import { STATUS_COLOR, STATUS_HINT } from "@/lib/constants";
import { getCompanies, getCompany, similarCompanies } from "@/lib/data";
import { exploreHref } from "@/lib/filters";
import { batchSlug, hostname, jobsUrl, num, pct, slugify } from "@/lib/format";
import { countBy, isAI, statusCounts, top, trendEndYear } from "@/lib/stats";
import type { Company } from "@/lib/types";

/*
 * Prerender the companies people are most likely to open (top companies and
 * the latest batches). Every other profile renders on first request and is
 * then cached like a static page.
 */
export function generateStaticParams() {
  const all = getCompanies();
  const recent = new Set([...new Set(all.filter((c) => c.year).map((c) => c.batch))].slice(0, 4));
  return all.filter((c) => c.topCompany || recent.has(c.batch)).map((c) => ({ slug: c.slug }));
}

export async function generateMetadata({ params }: PageProps<"/companies/[slug]">): Promise<Metadata> {
  const { slug } = await params;
  const c = getCompany(slug);
  if (!c) return { title: "Company not found" };
  return {
    title: `${c.name} (${c.batch})`,
    description: c.oneLiner ? `${c.name}: ${c.oneLiner}. YC ${c.batch}, ${c.industry}.` : `${c.name}, YC ${c.batch}.`,
  };
}

function Fact({ label, children }: { label: string; children: React.ReactNode }) {
  return (
    <div className="flex items-start justify-between gap-4 py-2.5">
      <dt className="shrink-0 text-[13px] text-muted">{label}</dt>
      <dd className="min-w-0 text-right text-[13px] font-medium text-ink">{children}</dd>
    </div>
  );
}

function MiniCompany({ c }: { c: Company }) {
  return (
    <li>
      <Link href={`/companies/${c.slug}`} className="-mx-2 flex items-center gap-3 rounded-lg px-2 py-2 transition-colors hover:bg-card-hover">
        <CompanyLogo src={c.logo} name={c.name} size="sm" />
        <span className="min-w-0 flex-1">
          <span className="block truncate text-[13px] font-medium text-ink">{c.name}</span>
          <span className="block truncate text-[12px] text-muted">{c.oneLiner}</span>
        </span>
        <span className="shrink-0 text-[11.5px] text-muted">{c.batch}</span>
      </Link>
    </li>
  );
}

export default async function CompanyPage({ params }: PageProps<"/companies/[slug]">) {
  const { slug } = await params;
  const c = getCompany(slug);
  if (!c) notFound();

  const all = getCompanies();
  const batchmates = all.filter((o) => o.batch === c.batch);
  const sameIndustryInBatch = batchmates.filter((o) => o.industry === c.industry && o.slug !== c.slug);
  const similar = similarCompanies(c, 6);
  const batchStatuses = statusCounts(batchmates);

  // How has this company's subindustry grown over time?
  const peers = all.filter((o) => (c.subindustry ? o.subindustry === c.subindustry : o.industry === c.industry));
  const perYear = countBy(peers, (o) => (o.year ? String(o.year) : null));
  const firstYear = Math.min(2010, c.year ?? 2010);
  const lastYear = trendEndYear(all);
  const years = Array.from({ length: lastYear - firstYear + 1 }, (_, i) => firstYear + i);
  const peerSeries = years.map((y) => ({ label: String(y), value: perYear.get(String(y)) ?? 0, href: exploreHref({ from: y, to: y, ...(c.subindustry ? { sub: [c.subindustry] } : { industry: [c.industry] }) }) }));
  const peerLabel = c.subindustry ?? c.industry;
  const batchIndustries = top(countBy(batchmates, (o) => o.industry), 5, ["Unspecified"]);
  const site = c.website ? hostname(c.website) : null;

  return (
    <Page>
      <Breadcrumbs
        items={[
          { label: "Companies", href: "/" },
          { label: c.batch, href: `/batches/${batchSlug(c.batch)}` },
          { label: c.name },
        ]}
      />

      {/* Hero */}
      <header className="mt-5 mb-7 flex flex-col gap-5 sm:flex-row sm:items-start">
        <CompanyLogo src={c.logo} name={c.name} size="xl" />
        <div className="min-w-0 flex-1">
          <div className="flex flex-wrap items-center gap-2">
            <h1 className="text-[28px] leading-tight font-semibold tracking-[-0.02em] sm:text-[32px]">{c.name}</h1>
            {c.topCompany && (
              <Chip tone="accent">
                <Star className="size-3 fill-current" /> Top company
              </Chip>
            )}
          </div>
          {c.oneLiner && <p className="mt-1.5 text-[16px] text-ink-2">{c.oneLiner}</p>}
          <div className="mt-3 flex flex-wrap items-center gap-2">
            <StatusBadge status={c.status} />
            <Chip href={`/batches/${batchSlug(c.batch)}`}>{c.batch}</Chip>
            <Chip href={`/industries/${slugify(c.industry)}`}>{c.industry}</Chip>
            {c.hiring && (
              <Chip tone="brand">
                <Briefcase className="size-3" /> Hiring
              </Chip>
            )}
            {c.nonprofit && <Chip>Nonprofit</Chip>}
          </div>
          <div className="mt-5 flex flex-wrap items-center gap-2">
            {c.hiring && (
              <ButtonLink href={jobsUrl(c.slug)} external variant="primary">
                <Briefcase className="size-4" /> View open roles
              </ButtonLink>
            )}
            {c.website && (
              <ButtonLink href={c.website} external variant={c.hiring ? "secondary" : "primary"}>
                <Globe className="size-4" /> Website
              </ButtonLink>
            )}
            <ButtonLink href={`https://www.ycombinator.com/companies/${c.slug}`} external>
              YC profile <ArrowUpRight className="size-3.5" />
            </ButtonLink>
            <span aria-hidden className="mx-1 hidden h-6 w-px bg-line sm:block" />
            <SaveButton slug={c.slug} name={c.name} labeled />
            <CompareToggle slug={c.slug} name={c.name} labeled />
            {c.hiring && <AppliedToggle slug={c.slug} name={c.name} labeled />}
          </div>
        </div>
      </header>

      <div className="grid grid-cols-1 gap-4 lg:grid-cols-3">
        <div className="flex flex-col gap-4 lg:col-span-2">
          <Card>
            <CardHeader title={`About ${c.name}`} />
            {c.description ? (
              <div className="space-y-3 text-[14.5px] leading-[1.7] whitespace-pre-line text-ink-2">{c.description}</div>
            ) : (
              <p className="text-[14px] text-muted">{c.name} hasn&apos;t published a longer description yet.</p>
            )}
            {c.tags.length > 0 && (
              <div className="mt-5 flex flex-wrap gap-1.5 border-t border-line pt-5">
                {c.tags.map((t) => (
                  <Chip key={t} href={exploreHref({ tag: [t] })}>
                    {t}
                  </Chip>
                ))}
              </div>
            )}
          </Card>

          {c.hiring && (
            <Suspense fallback={<OpenRolesSkeleton />}>
              <OpenRoles c={c} />
            </Suspense>
          )}

          <Card>
            <CardHeader
              title={`${peerLabel} at YC over time`}
              subtitle={`Companies funded per year in ${peerLabel}${c.year ? ` · ${c.name} joined in ${c.year}` : ""}`}
            />
            <ColumnChart data={peerSeries} highlight={c.year ? String(c.year) : undefined} height={200} />
          </Card>

          {similar.length > 0 && (
            <Card>
              <CardHeader title="Similar companies" subtitle="Shared tags and industry, across all batches" />
              <ul className="grid grid-cols-1 gap-x-6 sm:grid-cols-2">
                {similar.map((o) => (
                  <MiniCompany key={o.slug} c={o} />
                ))}
              </ul>
            </Card>
          )}
        </div>

        <div className="flex flex-col gap-4">
          <Card>
            <CardHeader title="Company facts" />
            <dl className="-my-2.5 divide-y divide-line">
              <Fact label="Batch">
                <Link href={`/batches/${batchSlug(c.batch)}`} className="hover:text-brand">
                  {c.batch}
                </Link>
              </Fact>
              <Fact label="Status">
                <span title={STATUS_HINT[c.status]}>{c.status}</span>
              </Fact>
              <Fact label="Stage">{c.stage}</Fact>
              <Fact label="Team size">
                {c.teamSize ? (
                  <span className="inline-flex items-center gap-1.5">
                    <Users className="size-3.5 text-muted" /> {num(c.teamSize)}
                  </span>
                ) : (
                  "—"
                )}
              </Fact>
              <Fact label="Industry">
                <Link href={`/industries/${slugify(c.industry)}`} className="hover:text-brand">
                  {c.industry}
                </Link>
                {c.subindustry && <span className="block text-[12px] font-normal text-muted">{c.subindustry}</span>}
              </Fact>
              <Fact label="Location">
                {c.locations.length ? (
                  c.locations.map((l) => (
                    <span key={l} className="flex items-center justify-end gap-1.5">
                      <MapPin className="size-3.5 shrink-0 text-muted" /> {l}
                    </span>
                  ))
                ) : (
                  "—"
                )}
                {c.remote && <span className="block text-[12px] font-normal text-muted">{c.remote}</span>}
              </Fact>
              {c.partner && (
                <Fact label="YC partner">
                  <Link href={exploreHref({ partner: [c.partner] })} className="hover:text-brand">
                    {c.partner}
                  </Link>
                </Fact>
              )}
              {site && (
                <Fact label="Website">
                  <a href={c.website!} target="_blank" rel="noopener noreferrer" className="hover:text-brand">
                    {site}
                  </a>
                </Fact>
              )}
              {c.formerNames.length > 0 && <Fact label="Formerly">{c.formerNames.join(", ")}</Fact>}
              {isAI(c) && <Fact label="Builds with AI">Yes</Fact>}
            </dl>
          </Card>

          <Card>
            <CardHeader title={`The ${c.batch} batch`} subtitle={`${num(batchmates.length)} companies funded together`} />
            <SegmentBar
              label="Batch outcomes"
              parts={(["Active", "Acquired", "Public", "Inactive"] as const).map((s) => ({
                label: s,
                value: batchStatuses[s],
                color: STATUS_COLOR[s],
              }))}
            />
            <p className="mt-2.5 text-[12.5px] text-muted">
              {pct(batchStatuses.Active, batchmates.length)} still active · {pct(batchStatuses.Acquired + batchStatuses.Public, batchmates.length)} exited
            </p>
            <ul className="mt-4 space-y-1.5">
              {batchIndustries.map((d) => (
                <li key={d.label} className="flex items-center justify-between text-[12.5px]">
                  <span className={d.label === c.industry ? "font-medium text-ink" : "text-ink-2"}>{d.label}</span>
                  <span className="tabular text-muted">{pct(d.value, batchmates.length)}</span>
                </li>
              ))}
            </ul>
            <CardFooterLink href={`/batches/${batchSlug(c.batch)}`}>Explore {c.batch}</CardFooterLink>
          </Card>

          {sameIndustryInBatch.length > 0 && (
            <Card>
              <CardHeader
                title={`${c.industry} batchmates`}
                subtitle={`${num(sameIndustryInBatch.length)} other ${c.industry} companies in ${c.batch}`}
              />
              <ul>
                {sameIndustryInBatch
                  .sort((a, b) => (b.teamSize ?? 0) - (a.teamSize ?? 0))
                  .slice(0, 5)
                  .map((o) => (
                    <MiniCompany key={o.slug} c={o} />
                  ))}
              </ul>
              {sameIndustryInBatch.length > 5 && (
                <CardFooterLink href={exploreHref({ batch: [c.batch], industry: [c.industry] })}>See all {num(sameIndustryInBatch.length)}</CardFooterLink>
              )}
            </Card>
          )}
        </div>
      </div>
    </Page>
  );
}
