"use client";

import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { ArrowUpRight, Plus, Search, Star, X } from "lucide-react";
import { useEffect, useMemo, useRef, useState } from "react";
import { CompanyLogo } from "@/components/ui/company-logo";
import { StatusDot } from "@/components/ui/primitives";
import { cn, jobsUrl, num } from "@/lib/format";
import { compareStore, useList } from "@/lib/lists";
import type { CompanyLite } from "@/lib/types";
import { useCompanies } from "@/lib/use-companies";
import { withBase } from "@/lib/site";

function AddCompany({ data, exclude }: { data: CompanyLite[]; exclude: string[] }) {
  const [q, setQ] = useState("");
  const query = q.trim().toLowerCase();
  const matches = useMemo(() => {
    if (!query) return [];
    return data
      .filter((c) => !exclude.includes(c.slug) && c.name.toLowerCase().includes(query))
      .sort((a, b) => Number(b.name.toLowerCase().startsWith(query)) - Number(a.name.toLowerCase().startsWith(query)) || (b.teamSize ?? 0) - (a.teamSize ?? 0))
      .slice(0, 6);
  }, [data, exclude, query]);

  return (
    <div className="relative">
      <label className="flex h-10 items-center gap-2 rounded-xl bg-raised px-3 shadow-[inset_0_0_0_1px_var(--line)] focus-within:shadow-[inset_0_0_0_1.5px_var(--brand)]">
        <Search className="size-4 text-muted" />
        <span className="sr-only">Add a company to compare</span>
        <input
          value={q}
          onChange={(e) => setQ(e.target.value)}
          placeholder="Add a company…"
          className="min-w-0 flex-1 bg-transparent text-[13.5px] outline-none placeholder:text-muted"
        />
      </label>
      {matches.length > 0 && (
        <ul className="animate-pop absolute inset-x-0 top-12 z-20 overflow-hidden rounded-xl border border-line bg-raised p-1 shadow-pop">
          {matches.map((c) => (
            <li key={c.slug}>
              <button
                type="button"
                onClick={() => {
                  compareStore.toggle(c.slug);
                  setQ("");
                }}
                className="flex w-full items-center gap-2.5 rounded-lg px-2 py-1.5 text-left hover:bg-card"
              >
                <CompanyLogo src={c.logo} name={c.name} size="sm" />
                <span className="min-w-0 flex-1 truncate text-[13px] font-medium">{c.name}</span>
                <span className="text-[11.5px] text-muted">{c.batch}</span>
              </button>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}

const ROWS: { label: string; value: (c: CompanyLite) => React.ReactNode }[] = [
  { label: "Batch", value: (c) => c.batch },
  {
    label: "Status",
    value: (c) => (
      <span className="inline-flex items-center gap-1.5">
        <StatusDot status={c.status} /> {c.status}
      </span>
    ),
  },
  { label: "Stage", value: (c) => c.stage },
  { label: "Team size", value: (c) => (c.teamSize ? num(c.teamSize) : "—") },
  { label: "Industry", value: (c) => c.industry },
  { label: "Subindustry", value: (c) => c.subindustry ?? "—" },
  { label: "Location", value: (c) => [c.city, c.country].filter(Boolean).join(", ") || "—" },
  { label: "Region", value: (c) => c.region ?? "—" },
  { label: "Remote", value: (c) => c.remote ?? "No" },
  { label: "YC partner", value: (c) => c.partner ?? "—" },
  {
    label: "Hiring",
    value: (c) =>
      c.hiring ? (
        <a href={jobsUrl(c.slug)} target="_blank" rel="noopener noreferrer" className="inline-flex items-center gap-0.5 font-medium text-brand-strong hover:underline">
          Open roles <ArrowUpRight className="size-3" />
        </a>
      ) : (
        "No"
      ),
  },
  { label: "Top company", value: (c) => (c.topCompany ? "Yes" : "No") },
];

export function CompareView() {
  const sp = useSearchParams();
  const list = useList(compareStore);
  const { data } = useCompanies();
  const synced = useRef(false);

  // A shared ?c= link replaces the local selection once, on arrival.
  useEffect(() => {
    if (synced.current) return;
    synced.current = true;
    const fromUrl = sp.get("c")?.split(",").filter(Boolean);
    if (fromUrl?.length) compareStore.set(fromUrl);
  }, [sp]);

  // Keep the URL shareable as the selection changes.
  useEffect(() => {
    if (!synced.current) return;
    const qs = list.length ? `?c=${list.map(encodeURIComponent).join(",")}` : "";
    if (window.location.search !== qs) window.history.replaceState(window.history.state, "", withBase(`/compare${qs}`));
  }, [list]);

  const companies = useMemo(() => {
    if (!data) return [];
    const bySlug = new Map(data.map((c) => [c.slug, c]));
    return list.map((s) => bySlug.get(s)).filter((c) => !!c);
  }, [data, list]);

  const sharedTags = useMemo(() => {
    if (companies.length < 2) return new Set<string>();
    return new Set(companies[0].tags.filter((t) => companies.every((c) => c.tags.includes(t))));
  }, [companies]);

  return (
    <>
      <header className="mb-7 flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <h1 className="text-[26px] leading-tight font-semibold tracking-[-0.02em] sm:text-[30px]">Compare</h1>
          <p className="mt-2 text-[14.5px] text-ink-2">Put up to four YC companies side by side. The link is shareable.</p>
        </div>
        {list.length > 0 && (
          <button type="button" onClick={() => compareStore.clear()} className="text-[13px] font-medium text-muted hover:text-ink">
            Clear all
          </button>
        )}
      </header>

      {!data ? (
        <div className="animate-shimmer h-[420px] rounded-2xl bg-card" />
      ) : companies.length === 0 ? (
        <div className="mx-auto max-w-md rounded-2xl bg-card px-6 py-12 text-center">
          <p className="text-[15px] font-medium">Pick companies to compare</p>
          <p className="mt-1 mb-5 text-[13px] text-muted">Search below, or use the Compare button on any company card.</p>
          <AddCompany data={data} exclude={list} />
        </div>
      ) : (
        <div className="scroll-thin overflow-x-auto rounded-2xl bg-card">
          <table className="w-full min-w-[640px] border-collapse text-left text-[13px]">
            <thead>
              <tr>
                <th className="sticky left-0 z-10 w-[130px] bg-card p-4 align-bottom" />
                {companies.map((c) => (
                  <th key={c.slug} className="min-w-[180px] p-4 align-top font-normal">
                    <div className="flex items-start justify-between gap-2">
                      <CompanyLogo src={c.logo} name={c.name} size="lg" />
                      <button
                        type="button"
                        aria-label={`Remove ${c.name}`}
                        onClick={() => compareStore.toggle(c.slug)}
                        className="flex size-7 items-center justify-center rounded-lg text-muted hover:bg-raised hover:text-ink"
                      >
                        <X className="size-4" />
                      </button>
                    </div>
                    <Link href={`/companies/${c.slug}`} className="mt-3 flex items-center gap-1 text-[15px] font-semibold text-ink hover:text-brand">
                      {c.name}
                      {c.topCompany && <Star className="size-3.5 fill-[var(--accent)] text-accent" />}
                    </Link>
                    <p className="mt-1 line-clamp-2 text-[12.5px] leading-[18px] text-ink-2">{c.oneLiner}</p>
                  </th>
                ))}
                {companies.length < compareStore.max && (
                  <th className="min-w-[200px] p-4 align-top font-normal">
                    <div className="flex h-12 items-center gap-1.5 text-[12.5px] text-muted">
                      <Plus className="size-4" /> Add another
                    </div>
                    <div className="mt-3">
                      <AddCompany data={data} exclude={list} />
                    </div>
                  </th>
                )}
              </tr>
            </thead>
            <tbody>
              {ROWS.map((row) => (
                <tr key={row.label} className="border-t border-line">
                  <th scope="row" className="sticky left-0 z-10 bg-card px-4 py-3 text-[12.5px] font-medium text-muted">
                    {row.label}
                  </th>
                  {companies.map((c) => (
                    <td key={c.slug} className="px-4 py-3 text-ink">
                      {row.value(c)}
                    </td>
                  ))}
                  {companies.length < compareStore.max && <td />}
                </tr>
              ))}
              <tr className="border-t border-line">
                <th scope="row" className="sticky left-0 z-10 bg-card px-4 py-3 align-top text-[12.5px] font-medium text-muted">
                  Tags
                  {sharedTags.size > 0 && <span className="mt-1 block text-[11px] font-normal">Green = shared by all</span>}
                </th>
                {companies.map((c) => (
                  <td key={c.slug} className="px-4 py-3 align-top">
                    <div className="flex flex-wrap gap-1">
                      {c.tags.length
                        ? c.tags.map((t) => (
                            <span
                              key={t}
                              className={cn(
                                "rounded-md px-1.5 py-0.5 text-[11.5px]",
                                sharedTags.has(t) ? "bg-brand-soft font-medium text-brand-strong" : "bg-raised text-ink-2 shadow-[inset_0_0_0_1px_var(--line)]",
                              )}
                            >
                              {t}
                            </span>
                          ))
                        : "—"}
                    </div>
                  </td>
                ))}
                {companies.length < compareStore.max && <td />}
              </tr>
            </tbody>
          </table>
        </div>
      )}
    </>
  );
}
