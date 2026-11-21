import Link from "next/link";
import { ArrowUpRight, MapPin, Star } from "lucide-react";
import { CompanyLogo } from "@/components/ui/company-logo";
import { AppliedFlag, CompareToggle, SaveButton } from "@/components/ui/list-buttons";
import { StatusDot } from "@/components/ui/primitives";
import { cn, jobsUrl } from "@/lib/format";
import type { CompanyLite } from "@/lib/types";

function place(c: CompanyLite) {
  if (c.city && c.country) return `${c.city}, ${c.country === "United States" ? "US" : c.country}`;
  return c.country ?? (c.remote ? "Remote" : null);
}

/**
 * The whole card is clickable via a "stretched" link on the name, so the
 * save / compare / jobs controls can sit inside it as real buttons and links.
 */
export function CompanyCard({ c }: { c: CompanyLite }) {
  const where = place(c);
  return (
    <li className="group relative flex h-full flex-col rounded-2xl bg-card p-5 transition-all duration-200 hover:-translate-y-0.5 hover:bg-raised hover:shadow-[0_0_0_1px_var(--line),0_14px_32px_-14px_rgb(15_26_20/0.22)]">
      <div className="flex items-start justify-between gap-2">
        <CompanyLogo src={c.logo} name={c.name} size="lg" />
        <div className="flex items-center gap-1">
          <SaveButton slug={c.slug} name={c.name} />
          <span className="rounded-full bg-raised px-2.5 py-1 text-[11.5px] font-medium whitespace-nowrap text-ink-2 shadow-[inset_0_0_0_1px_var(--line)] group-hover:bg-card">
            {c.batch}
          </span>
        </div>
      </div>

      <div className="mt-4 flex items-center gap-1.5">
        <h3 className="min-w-0 truncate text-[15.5px] font-semibold tracking-[-0.01em] text-ink">
          <Link
            href={`/companies/${c.slug}`}
            className="card-link outline-none after:absolute after:inset-0 after:rounded-2xl focus-visible:after:ring-2 focus-visible:after:ring-brand"
          >
            {c.name}
          </Link>
        </h3>
        {c.topCompany && <Star aria-label="Top company" className="size-3.5 shrink-0 fill-[var(--accent)] text-accent" />}
        {c.isNew && (
          <span className="shrink-0 rounded-full bg-accent px-1.5 py-px text-[10px] font-semibold tracking-wide text-white uppercase">
            New
          </span>
        )}
      </div>
      <p className="mt-1 line-clamp-2 min-h-[40px] text-[13px] leading-5 text-ink-2">
        {c.oneLiner || <span className="text-muted">No description yet</span>}
      </p>

      <div className="mt-4 flex flex-wrap gap-1.5">
        <span className="rounded-md bg-brand-soft px-2 py-0.5 text-[11.5px] font-medium text-brand-strong">{c.industry}</span>
        {c.subindustry && (
          <span className="max-w-full truncate rounded-md bg-raised px-2 py-0.5 text-[11.5px] text-ink-2 shadow-[inset_0_0_0_1px_var(--line)] group-hover:bg-card">
            {c.subindustry}
          </span>
        )}
      </div>

      <div aria-hidden className="min-h-4 flex-1" />
      <div className="flex items-center gap-3 border-t border-line pt-3 text-[12px] text-muted">
        <span className="flex shrink-0 items-center gap-1.5">
          <StatusDot status={c.status} />
          {c.status}
        </span>
        {where && (
          <span className="flex min-w-0 items-center gap-1">
            <MapPin className="size-3 shrink-0" />
            <span className="truncate">{where}</span>
          </span>
        )}
        <span className="ml-auto flex shrink-0 items-center gap-1">
          <CompareToggle slug={c.slug} name={c.name} />
          <AppliedFlag slug={c.slug} name={c.name} hiring={c.hiring} />
          {c.hiring && (
            <a
              href={jobsUrl(c.slug)}
              target="_blank"
              rel="noopener noreferrer"
              title={`Open roles at ${c.name}`}
              className="relative z-10 flex items-center gap-0.5 rounded-md px-1.5 py-1 font-medium text-brand-strong hover:bg-brand-soft"
            >
              Hiring <ArrowUpRight className="size-3" />
            </a>
          )}
        </span>
      </div>
    </li>
  );
}

export function CardGrid({ children, className }: { children: React.ReactNode; className?: string }) {
  return <ul className={cn("grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4", className)}>{children}</ul>;
}

export function SkeletonCards({ n = 12 }: { n?: number }) {
  return (
    <CardGrid>
      {Array.from({ length: n }, (_, i) => (
        <li key={i} aria-hidden className="h-[244px] rounded-2xl bg-card p-5">
          <div className="animate-shimmer size-12 rounded-xl bg-card-hover" />
          <div className="animate-shimmer mt-5 h-4 w-32 rounded bg-card-hover" />
          <div className="animate-shimmer mt-3 h-3 w-full rounded bg-card-hover" />
          <div className="animate-shimmer mt-2 h-3 w-2/3 rounded bg-card-hover" />
        </li>
      ))}
    </CardGrid>
  );
}
