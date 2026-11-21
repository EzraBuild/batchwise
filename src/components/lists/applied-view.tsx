"use client";

import Link from "next/link";
import { ArrowUpRight, CircleCheckBig, Download, Undo2 } from "lucide-react";
import { useMemo } from "react";
import { CompanyLogo } from "@/components/ui/company-logo";
import { appliedStore, useApplied } from "@/lib/applied";
import { jobsUrl, num } from "@/lib/format";
import type { CompanyLite } from "@/lib/types";
import { useCompanies } from "@/lib/use-companies";
import { ListTabs } from "./list-tabs";

function appliedOn(iso: string) {
  const d = new Date(iso);
  const days = Math.floor((Date.now() - d.getTime()) / 86_400_000);
  const date = d.toLocaleDateString("en-US", { month: "short", day: "numeric", year: d.getFullYear() === new Date().getFullYear() ? undefined : "numeric" });
  if (days <= 0) return { date, ago: "today" };
  if (days === 1) return { date, ago: "yesterday" };
  return { date, ago: `${days} days ago` };
}

function downloadCsv(rows: { c: CompanyLite; at: string }[]) {
  const esc = (v: string) => (/[",\n]/.test(v) ? `"${v.replace(/"/g, '""')}"` : v);
  const lines = [
    ["company", "batch", "applied_on", "still_hiring", "yc_profile", "open_roles"].join(","),
    ...rows.map(({ c, at }) =>
      [c.name, c.batch, at.slice(0, 10), c.hiring ? "yes" : "no", `https://www.ycombinator.com/companies/${c.slug}`, jobsUrl(c.slug)]
        .map(esc)
        .join(","),
    ),
  ];
  const url = URL.createObjectURL(new Blob([lines.join("\n")], { type: "text/csv" }));
  const a = Object.assign(document.createElement("a"), { href: url, download: "batchwise-applied.csv" });
  a.click();
  URL.revokeObjectURL(url);
}

export function AppliedView() {
  const applied = useApplied();
  const { data } = useCompanies();

  // Most recent first; companies that left the directory are dropped quietly.
  const rows = useMemo(() => {
    if (!data) return null;
    const bySlug = new Map(data.map((c) => [c.slug, c]));
    return [...applied]
      .sort((a, b) => b.at.localeCompare(a.at))
      .map((a) => ({ c: bySlug.get(a.slug), at: a.at }))
      .filter((r): r is { c: CompanyLite; at: string } => !!r.c);
  }, [applied, data]);

  return (
    <>
      <ListTabs active="applied" />
      <header className="mb-7 flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <h1 className="text-[26px] leading-tight font-semibold tracking-[-0.02em] sm:text-[30px]">Applied</h1>
          <p className="mt-2 text-[14.5px] text-ink-2">
            {applied.length
              ? `You've applied to ${num(applied.length)} ${applied.length === 1 ? "company" : "companies"}. The list stays in this browser.`
              : "Track the companies you've applied to. The list stays in this browser."}
          </p>
        </div>
        {rows && rows.length > 0 && (
          <button
            type="button"
            onClick={() => downloadCsv(rows)}
            className="inline-flex h-9 items-center gap-1.5 self-start rounded-lg bg-raised px-3.5 text-[13px] font-medium shadow-[inset_0_0_0_1px_var(--line)] hover:shadow-[inset_0_0_0_1px_var(--line-strong)] sm:self-auto"
          >
            <Download className="size-4" /> Download CSV
          </button>
        )}
      </header>

      {applied.length === 0 ? (
        <div className="rounded-2xl bg-card px-6 py-16 text-center">
          <CircleCheckBig className="mx-auto size-8 text-muted" strokeWidth={1.5} />
          <p className="mt-3 text-[15px] font-medium text-ink">No applications yet</p>
          <p className="mx-auto mt-1 max-w-sm text-[13px] text-muted">
            Open Hiring now, apply on a company&apos;s job board, then tap <strong className="font-medium text-ink-2">Applied</strong>{" "}
            on its card so it shows up here.
          </p>
          <Link
            href="/?hiring=1"
            className="mt-5 inline-flex h-9 items-center rounded-lg bg-brand px-4 text-[13px] font-medium text-white hover:bg-brand-strong"
          >
            See who&apos;s hiring
          </Link>
        </div>
      ) : !rows ? (
        <div className="flex flex-col gap-2">
          {Array.from({ length: Math.min(6, applied.length) }, (_, i) => (
            <div key={i} aria-hidden className="animate-shimmer h-[76px] rounded-2xl bg-card" />
          ))}
        </div>
      ) : (
        <ul className="flex flex-col gap-2">
          {rows.map(({ c, at }) => {
            const when = appliedOn(at);
            return (
              <li key={c.slug} className="flex items-center gap-4 rounded-2xl bg-card p-4 sm:px-5">
                <CompanyLogo src={c.logo} name={c.name} size="md" />
                <div className="min-w-0 flex-1">
                  <div className="flex flex-wrap items-baseline gap-x-2">
                    <Link href={`/companies/${c.slug}`} className="truncate text-[15px] font-semibold text-ink hover:underline">
                      {c.name}
                    </Link>
                    <span className="text-[12px] text-muted">{c.batch}</span>
                  </div>
                  <p className="truncate text-[13px] text-ink-2">{c.oneLiner}</p>
                </div>
                <div className="hidden shrink-0 text-right sm:block">
                  <div className="text-[13px] font-medium text-ink">Applied {when.date}</div>
                  <div className="text-[12px] text-muted">{when.ago}</div>
                </div>
                <div className="flex shrink-0 items-center gap-1">
                  {c.hiring ? (
                    <a
                      href={jobsUrl(c.slug)}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="hidden h-8 items-center gap-1 rounded-lg px-2.5 text-[12.5px] font-medium text-brand-strong hover:bg-brand-soft md:inline-flex"
                    >
                      Open roles <ArrowUpRight className="size-3.5" />
                    </a>
                  ) : (
                    <span className="hidden px-2.5 text-[12.5px] text-muted md:inline">No longer hiring</span>
                  )}
                  <button
                    type="button"
                    onClick={() => appliedStore.remove(c.slug)}
                    aria-label={`Remove ${c.name} from applied`}
                    title="Remove from applied"
                    className="flex size-8 items-center justify-center rounded-lg text-muted hover:bg-raised hover:text-ink"
                  >
                    <Undo2 className="size-4" />
                  </button>
                </div>
              </li>
            );
          })}
        </ul>
      )}
    </>
  );
}
