"use client";

import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { Briefcase, CalendarPlus, Layers, Loader2, RotateCcw, Search, Sparkles, Trophy, Undo2, WandSparkles, X, type LucideIcon } from "lucide-react";
import { useDeferredValue, useEffect, useMemo, useRef, useState } from "react";
import { PillSelect } from "@/components/charts/switch-bar-list";
import { SurpriseButton } from "@/components/ui/surprise-button";
import { STATUS_COLOR, STATUS_HINT, STATUSES, TEAM_SIZES } from "@/lib/constants";
import {
  EMPTY_FILTERS,
  SORTS,
  activeFilterCount,
  exploreHref,
  parseFilters,
  serializeFilters,
  type Filters,
  type ListFacet,
  type SortId,
} from "@/lib/filters";
import { cn, num } from "@/lib/format";
import type { CompanyLite } from "@/lib/types";
import { useCompanies } from "@/lib/use-companies";
import { runQuery, type FacetCounts } from "./engine";
import { ActiveChip, FilterPopover, OptionList, TogglePill, type Option } from "./filter-controls";
import { CardGrid, CompanyCard, SkeletonCards } from "./results";

const PAGE = 48;
const AI_WAVE = ["AI", "Generative AI"];

/* ------------------------------------------------------------ hero bits --- */

type AiState = { status: "idle" | "loading" | "error" | "done"; message?: string; prev?: Filters };

function SearchBox({
  value,
  onChange,
  readOnly,
  onAsk,
  ai,
}: {
  value: string;
  onChange?: (v: string) => void;
  readOnly?: boolean;
  onAsk?: () => void;
  ai?: AiState;
}) {
  const words = value.trim().split(/\s+/).filter(Boolean).length;
  const loading = ai?.status === "loading";
  return (
    <div>
      <label className="relative flex h-14 w-full items-center rounded-2xl bg-raised shadow-[0_0_0_1px_var(--line),0_10px_30px_-12px_rgb(15_26_20/0.18)] transition-shadow focus-within:shadow-[0_0_0_2px_var(--brand),0_10px_30px_-12px_rgb(15_26_20/0.18)]">
        <Search className="pointer-events-none absolute left-5 size-5 text-muted" />
        <span className="sr-only">Search companies</span>
        <input
          type="search"
          value={value}
          readOnly={readOnly}
          onChange={(e) => onChange?.(e.target.value)}
          onKeyDown={(e) => {
            if (e.key === "Enter" && onAsk && words >= 3 && !loading) {
              e.preventDefault();
              onAsk();
            }
          }}
          placeholder={onAsk ? "Search startups, or describe what you're looking for…" : "Search startups by name, product, tag or city…"}
          className="h-full w-full min-w-0 rounded-2xl bg-transparent pr-2 pl-13 text-[15px] text-ink outline-none placeholder:text-muted [&::-webkit-search-cancel-button]:hidden"
        />
        {value && onChange && (
          <button
            type="button"
            aria-label="Clear search"
            onClick={() => onChange("")}
            className="flex size-8 shrink-0 items-center justify-center rounded-lg text-muted hover:bg-card hover:text-ink"
          >
            <X className="size-4" />
          </button>
        )}
        {onAsk && (
          <button
            type="button"
            onClick={onAsk}
            disabled={loading || value.trim().length < 3}
            title="Let AI turn your sentence into filters"
            className="mr-2 ml-1 inline-flex h-10 shrink-0 items-center gap-1.5 rounded-xl bg-ink px-3.5 text-[13px] font-medium text-white transition-opacity hover:opacity-90 disabled:opacity-35"
          >
            {loading ? <Loader2 className="size-4 animate-spin" /> : <WandSparkles className="size-4" />}
            <span className="hidden sm:inline">Ask AI</span>
          </button>
        )}
      </label>
      {onAsk && words >= 3 && ai?.status !== "done" && ai?.status !== "error" && !loading && (
        <p className="mt-2 text-center text-[12px] text-muted">
          Press <kbd className="rounded border border-line px-1 text-[11px]">Enter</kbd> to let AI turn this into filters
        </p>
      )}
    </div>
  );
}

interface Quick {
  id: string;
  label: string;
  icon?: LucideIcon;
  href: string;
  active: (f: Filters) => boolean;
  toggle: (f: Filters) => Partial<Filters>;
}

function quickFilters(latestBatch: string): Quick[] {
  return [
    {
      id: "all",
      label: "All companies",
      href: "/",
      active: (f) => activeFilterCount(f) === 0 && !f.q.trim(),
      toggle: () => ({ ...EMPTY_FILTERS }),
    },
    {
      id: "hiring",
      label: "Hiring now",
      icon: Briefcase,
      href: exploreHref({ hiring: true }),
      active: (f) => f.hiring,
      toggle: (f) => ({ hiring: !f.hiring }),
    },
    {
      id: "top",
      label: "Top companies",
      icon: Trophy,
      href: exploreHref({ top: true, sort: "team" }),
      active: (f) => f.top,
      toggle: (f) => ({ top: !f.top, sort: !f.top ? "team" : "relevance" }),
    },
    {
      id: "ai",
      label: "The AI wave",
      icon: Sparkles,
      href: exploreHref({ tag: AI_WAVE }),
      active: (f) => AI_WAVE.every((t) => f.tag.includes(t)),
      toggle: (f) =>
        AI_WAVE.every((t) => f.tag.includes(t))
          ? { tag: f.tag.filter((t) => !AI_WAVE.includes(t)) }
          : { tag: [...new Set([...f.tag, ...AI_WAVE])] },
    },
    {
      id: "new",
      label: "Just added",
      icon: CalendarPlus,
      href: exploreHref({ new: true, sort: "added" }),
      active: (f) => f.new,
      toggle: (f) => ({ new: !f.new, sort: !f.new ? "added" : "relevance" }),
    },
    {
      id: "latest",
      label: latestBatch,
      icon: Layers,
      href: exploreHref({ batch: [latestBatch] }),
      active: (f) => f.batch.length === 1 && f.batch[0] === latestBatch,
      toggle: (f) => ({ batch: f.batch.length === 1 && f.batch[0] === latestBatch ? [] : [latestBatch] }),
    },
  ];
}

function QuickChips({
  f,
  quick,
  onPick,
  children,
}: {
  f: Filters;
  quick: Quick[];
  onPick?: (q: Quick) => void;
  children?: React.ReactNode;
}) {
  return (
    <div className="mx-auto mt-5 flex max-w-[940px] flex-wrap justify-center gap-2">
      {quick.map((q) => {
        const on = q.active(f);
        const cls = cn(
          "inline-flex h-9 items-center gap-1.5 rounded-full px-4 text-[13px] font-medium transition-colors",
          on
            ? "bg-ink text-white"
            : "bg-raised text-ink-2 shadow-[inset_0_0_0_1px_var(--line)] hover:text-ink hover:shadow-[inset_0_0_0_1px_var(--line-strong)]",
        );
        const body = (
          <>
            {q.icon && <q.icon className="size-3.5" strokeWidth={2} />}
            {q.label}
          </>
        );
        return onPick ? (
          <button key={q.id} type="button" aria-pressed={on} onClick={() => onPick(q)} className={cls}>
            {body}
          </button>
        ) : (
          <Link key={q.id} href={q.href} className={cls}>
            {body}
          </Link>
        );
      })}
      {children}
    </div>
  );
}

const FILTER_LABELS = ["Year", "Batch", "Industry", "Location", "Status", "Team size", "Tags", "More"];

/** Static stand-in shown in the prerendered HTML until the explorer hydrates. */
export function ExplorerFallback({
  initial,
  total,
  latestBatch,
}: {
  initial: CompanyLite[];
  total: number;
  latestBatch: string;
  aiEnabled?: boolean;
}) {
  return (
    <>
      <div className="mx-auto max-w-[680px]">
        <SearchBox value="" readOnly />
      </div>
      <QuickChips f={EMPTY_FILTERS} quick={quickFilters(latestBatch)}>
        <SurpriseButton />
      </QuickChips>
      <div className="mt-12 flex flex-wrap items-center gap-2 py-3">
        {FILTER_LABELS.map((l) => (
          <span
            key={l}
            className="inline-flex h-8 items-center rounded-lg bg-raised px-3 text-[12.5px] font-medium text-ink-2 shadow-[inset_0_0_0_1px_var(--line)]"
          >
            {l}
          </span>
        ))}
        <span className="ml-auto text-[13px] text-muted">
          <span className="font-semibold text-ink">{num(total)}</span> companies
        </span>
      </div>
      <div className="mt-4">
        <CardGrid>
          {initial.map((c) => (
            <CompanyCard key={c.slug} c={c} />
          ))}
        </CardGrid>
      </div>
    </>
  );
}

/* ------------------------------------------------------------- explorer --- */

function useUniverse(data: CompanyLite[] | null) {
  return useMemo(() => {
    if (!data) return null;
    const batches = new Map<string, number>();
    const industries = new Map<string, Set<string>>();
    const regions = new Set<string>();
    const countries = new Set<string>();
    const tags = new Set<string>();
    const partners = new Set<string>();
    let minYear = 9999;
    let maxYear = 0;
    for (const c of data) {
      if (c.year) {
        batches.set(c.batch, c.batchOrder);
        minYear = Math.min(minYear, c.year);
        maxYear = Math.max(maxYear, c.year);
      }
      if (!industries.has(c.industry)) industries.set(c.industry, new Set());
      if (c.subindustry) industries.get(c.industry)!.add(c.subindustry);
      if (c.region) regions.add(c.region);
      if (c.country) countries.add(c.country);
      for (const t of c.tags) tags.add(t);
      if (c.partner) partners.add(c.partner);
    }
    return {
      batches: [...batches.entries()].sort((a, b) => b[1] - a[1]).map(([b]) => b),
      industries,
      regions: [...regions],
      countries: [...countries],
      tags: [...tags],
      partners: [...partners],
      minYear,
      maxYear,
    };
  }, [data]);
}

const byCount = (m: Map<string, number>) => (a: string, b: string) => (m.get(b) ?? 0) - (m.get(a) ?? 0) || a.localeCompare(b);

export function Explorer({
  initial,
  total,
  latestBatch,
  aiEnabled,
}: {
  initial: CompanyLite[];
  total: number;
  latestBatch: string;
  aiEnabled?: boolean;
}) {
  const sp = useSearchParams();
  const spString = sp.toString();
  const [filters, setFilters] = useState<Filters>(() => parseFilters(new URLSearchParams(spString)));
  const [limit, setLimit] = useState(PAGE);
  const { data, error } = useCompanies();
  const universe = useUniverse(data);
  const quick = useMemo(() => quickFilters(latestBatch), [latestBatch]);
  const [ai, setAi] = useState<AiState>({ status: "idle" });

  const askAi = async () => {
    const query = filters.q.trim();
    if (query.length < 3) return;
    setAi({ status: "loading" });
    try {
      const res = await fetch("/api/ai-search", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({ query }),
      });
      const json = (await res.json()) as { filters?: Partial<Filters>; summary?: string; error?: string };
      if (!res.ok || !json.filters) throw new Error(json.error ?? "AI search failed.");
      const prev = filters;
      setFilters({ ...EMPTY_FILTERS, ...json.filters });
      setLimit(PAGE);
      setAi({ status: "done", message: json.summary || query, prev });
    } catch (e) {
      setAi({ status: "error", message: e instanceof Error ? e.message : "AI search failed." });
    }
  };

  // URL changed from outside (nav link, back button) -> adopt it.
  const [seenSp, setSeenSp] = useState(spString);
  if (spString !== seenSp) {
    setSeenSp(spString);
    if (spString !== serializeFilters(filters)) {
      setFilters(parseFilters(new URLSearchParams(spString)));
      setLimit(PAGE);
    }
  }

  // State -> URL without a navigation, so every view is shareable.
  useEffect(() => {
    const qs = serializeFilters(filters);
    if (qs !== window.location.search.replace(/^\?/, "")) {
      window.history.replaceState(window.history.state, "", qs ? `?${qs}` : window.location.pathname);
    }
  }, [filters]);

  const update = (patch: Partial<Filters>) => {
    setFilters((f) => ({ ...f, ...patch }));
    setLimit(PAGE);
  };
  const toggle = (k: ListFacet, v: string) => {
    setFilters((f) => ({ ...f, [k]: f[k].includes(v) ? f[k].filter((x) => x !== v) : [...f[k], v] }));
    setLimit(PAGE);
  };

  const deferred = useDeferredValue(filters);
  const stale = deferred !== filters;
  const query = useMemo(() => (data ? runQuery(data, deferred) : null), [data, deferred]);

  // Infinite scroll
  const sentinel = useRef<HTMLDivElement>(null);
  const resultCount = query?.results.length ?? 0;
  useEffect(() => {
    const el = sentinel.current;
    if (!el || limit >= resultCount) return;
    const io = new IntersectionObserver(
      (entries) => {
        if (entries[0].isIntersecting) setLimit((l) => l + PAGE);
      },
      { rootMargin: "800px" },
    );
    io.observe(el);
    return () => io.disconnect();
  }, [limit, resultCount]);

  const f = filters;
  const nActive = activeFilterCount(f);
  const pristine = nActive === 0 && !f.q.trim();

  return (
    <>
      <div className="mx-auto max-w-[680px]">
        <SearchBox
          value={f.q}
          onChange={(q) => {
            update({ q });
            if (ai.status !== "loading") setAi({ status: "idle" });
          }}
          onAsk={aiEnabled ? askAi : undefined}
          ai={ai}
        />
        {ai.status === "done" && (
          <div className="mt-3 flex items-center justify-center gap-2 text-[13px]">
            <span className="inline-flex min-w-0 items-center gap-1.5 rounded-full bg-brand-soft px-3 py-1 text-brand-strong">
              <Sparkles className="size-3.5 shrink-0" />
              <span className="truncate">{ai.message}</span>
            </span>
            {ai.prev && (
              <button
                type="button"
                onClick={() => {
                  setFilters(ai.prev!);
                  setAi({ status: "idle" });
                }}
                className="inline-flex shrink-0 items-center gap-1 text-[12.5px] font-medium text-muted hover:text-ink"
              >
                <Undo2 className="size-3.5" /> Undo
              </button>
            )}
          </div>
        )}
        {ai.status === "error" && <p className="mt-2 text-center text-[12.5px] text-down">{ai.message}</p>}
      </div>
      <QuickChips f={f} quick={quick} onPick={(q) => update(q.toggle(f))}>
        <SurpriseButton />
      </QuickChips>

      {/* Filter row: sticks under the top bar while you scroll the grid */}
      <div className="sticky top-16 z-30 -mx-4 mt-12 bg-page/90 px-4 py-3 backdrop-blur-md sm:-mx-6 sm:px-6 lg:-mx-8 lg:px-8">
        <div className="flex flex-col gap-3 lg:flex-row lg:items-center">
          <div className="scroll-thin -mx-4 flex gap-2 overflow-x-auto px-4 sm:mx-0 sm:flex-wrap sm:overflow-visible sm:px-0">
            {universe && query ? (
              <FilterBar f={f} facets={query.facets} universe={universe} update={update} toggle={toggle} />
            ) : (
              FILTER_LABELS.map((l) => (
                <span
                  key={l}
                  className="inline-flex h-8 shrink-0 items-center rounded-lg bg-raised px-3 text-[12.5px] font-medium text-muted shadow-[inset_0_0_0_1px_var(--line)]"
                >
                  {l}
                </span>
              ))
            )}
          </div>
          <div className="flex items-center justify-between gap-3 lg:ml-auto lg:justify-end">
            <span className="text-[13px] whitespace-nowrap text-muted">
              <span className="font-semibold text-ink">{num(query ? query.results.length : total)}</span> companies
            </span>
            <PillSelect<SortId>
              label="Sort by"
              value={f.sort}
              onChange={(v) => update({ sort: v })}
              options={SORTS.map((s) => ({ id: s.id, label: s.id === "relevance" && !f.q ? "Newest first" : s.label }))}
            />
          </div>
        </div>

        {nActive > 0 && (
          <div className="mt-3 flex flex-wrap items-center gap-1.5">
            <ActiveChips f={f} update={update} toggle={toggle} />
            <button
              type="button"
              onClick={() => update({ ...EMPTY_FILTERS, q: f.q, sort: f.sort })}
              className="ml-1 inline-flex h-7 items-center gap-1 rounded-full px-2 text-[12px] font-medium text-muted hover:text-ink"
            >
              <RotateCcw className="size-3" /> Clear all
            </button>
          </div>
        )}
      </div>

      <div className="mt-4">
        {error ? (
          <div className="rounded-2xl bg-card p-10 text-center">
            <p className="text-sm text-ink">Couldn&apos;t load the company directory.</p>
            <button type="button" onClick={() => window.location.reload()} className="mt-3 text-sm font-medium text-brand hover:underline">
              Try again
            </button>
          </div>
        ) : !query ? (
          pristine ? (
            <CardGrid>
              {initial.map((c) => (
                <CompanyCard key={c.slug} c={c} />
              ))}
            </CardGrid>
          ) : (
            <SkeletonCards />
          )
        ) : query.results.length === 0 ? (
          <div className="rounded-2xl bg-card px-6 py-16 text-center">
            <p className="text-[15px] font-medium text-ink">No companies match</p>
            <p className="mt-1 text-[13px] text-muted">Try a broader search or remove a filter.</p>
            <button
              type="button"
              onClick={() => update({ ...EMPTY_FILTERS })}
              className="mt-5 inline-flex h-9 items-center rounded-lg bg-brand px-4 text-[13px] font-medium text-white hover:bg-brand-strong"
            >
              Show all companies
            </button>
          </div>
        ) : (
          <div className={cn("transition-opacity", stale && "opacity-60")}>
            <CardGrid>
              {query.results.slice(0, limit).map((c) => (
                <CompanyCard key={c.slug} c={c} />
              ))}
            </CardGrid>
            {limit < query.results.length && (
              <div ref={sentinel} className="flex justify-center py-10">
                <button
                  type="button"
                  onClick={() => setLimit((l) => l + PAGE)}
                  className="h-10 rounded-xl bg-raised px-5 text-[13px] font-medium text-ink-2 shadow-[inset_0_0_0_1px_var(--line)] hover:text-ink"
                >
                  Show more · {num(query.results.length - limit)} left
                </button>
              </div>
            )}
          </div>
        )}
      </div>
    </>
  );
}

/* ------------------------------------------------------------- filters --- */

type Universe = NonNullable<ReturnType<typeof useUniverse>>;

function FilterBar({
  f,
  facets,
  universe: u,
  update,
  toggle,
}: {
  f: Filters;
  facets: FacetCounts;
  universe: Universe;
  update: (p: Partial<Filters>) => void;
  toggle: (k: ListFacet, v: string) => void;
}) {
  const summary = (vals: string[]) => (vals.length === 1 ? vals[0] : vals.length > 1 ? `${vals.length}` : undefined);
  const years = useMemo(() => {
    const out: number[] = [];
    for (let y = u.maxYear; y >= u.minYear; y--) out.push(y);
    return out;
  }, [u]);

  const industryOptions: Option[] = useMemo(() => {
    const out: Option[] = [];
    for (const ind of [...u.industries.keys()].sort(byCount(facets.industry))) {
      out.push({ value: `i:${ind}`, label: ind, count: facets.industry.get(ind) ?? 0 });
      for (const s of [...u.industries.get(ind)!].sort(byCount(facets.sub))) {
        out.push({ value: `s:${s}`, label: s, count: facets.sub.get(s) ?? 0, indent: true });
      }
    }
    return out;
  }, [u, facets]);

  const yearLabel = f.from || f.to ? (f.from === f.to ? `${f.from}` : `${f.from ?? u.minYear}–${f.to ?? u.maxYear}`) : undefined;
  const maxYearCount = Math.max(1, ...facets.year.values());
  const moreActive = f.stage.length + f.partner.length + (f.remote ? 1 : 0) + (f.nonprofit ? 1 : 0);

  return (
    <>
      <FilterPopover label="Year" active={f.from || f.to ? 1 : 0} summary={yearLabel} width={320} onClear={() => update({ from: null, to: null })}>
        <div className="p-3">
          <div className="flex h-[64px] items-end gap-[2px]">
            {[...years].reverse().map((y) => {
              const n = facets.year.get(y) ?? 0;
              const inRange = (!f.from || y >= f.from) && (!f.to || y <= f.to);
              return (
                <button
                  key={y}
                  type="button"
                  title={`${y}: ${num(n)} companies`}
                  aria-label={`Only ${y} (${n} companies)`}
                  onClick={() => update({ from: y, to: y })}
                  className="flex h-full min-w-0 flex-1 items-end"
                >
                  <span
                    className="block w-full rounded-t-[2px] bg-[var(--series-1)] transition-opacity hover:opacity-80"
                    style={{ height: `${Math.max(3, (n / maxYearCount) * 100)}%`, opacity: inRange ? 1 : 0.25 }}
                  />
                </button>
              );
            })}
          </div>
          <div className="mt-1 flex justify-between text-[10.5px] text-muted">
            <span>{u.minYear}</span>
            <span>{u.maxYear}</span>
          </div>
          <div className="mt-3 grid grid-cols-2 gap-2">
            {(["from", "to"] as const).map((k) => (
              <label key={k} className="text-[11.5px] font-medium text-muted">
                {k === "from" ? "From" : "To"}
                <select
                  value={f[k] ?? ""}
                  onChange={(e) => update({ [k]: e.target.value ? Number(e.target.value) : null })}
                  className="mt-1 h-9 w-full rounded-lg bg-card px-2 text-[13px] text-ink shadow-[inset_0_0_0_1px_var(--line)] outline-none"
                >
                  <option value="">Any</option>
                  {years.map((y) => (
                    <option key={y} value={y}>
                      {y}
                    </option>
                  ))}
                </select>
              </label>
            ))}
          </div>
          <div className="mt-3 flex flex-wrap gap-1.5">
            {[
              { label: "Last 2 years", from: u.maxYear - 2, to: null },
              { label: "2020s", from: 2020, to: 2029 },
              { label: "2010s", from: 2010, to: 2019 },
              { label: "2005–2009", from: 2005, to: 2009 },
            ].map((p) => (
              <button
                key={p.label}
                type="button"
                onClick={() => update({ from: p.from, to: p.to })}
                className="h-7 rounded-full bg-card px-2.5 text-[12px] text-ink-2 shadow-[inset_0_0_0_1px_var(--line)] hover:text-ink"
              >
                {p.label}
              </button>
            ))}
          </div>
        </div>
      </FilterPopover>

      <FilterPopover label="Batch" active={f.batch.length} summary={summary(f.batch)} onClear={() => update({ batch: [] })}>
        <OptionList
          searchable
          placeholder="Search batches…"
          options={u.batches.map((b) => ({ value: b, count: facets.batch.get(b) ?? 0 }))}
          selected={f.batch}
          onToggle={(v) => toggle("batch", v)}
        />
      </FilterPopover>

      <FilterPopover
        label="Industry"
        active={f.industry.length + f.sub.length}
        summary={summary([...f.industry, ...f.sub])}
        width={320}
        onClear={() => update({ industry: [], sub: [] })}
      >
        <OptionList
          searchable
          placeholder="Search industries…"
          options={industryOptions}
          selected={[...f.industry.map((i) => `i:${i}`), ...f.sub.map((s) => `s:${s}`)]}
          onToggle={(v) => (v.startsWith("i:") ? toggle("industry", v.slice(2)) : toggle("sub", v.slice(2)))}
          maxHeight={360}
        />
      </FilterPopover>

      <FilterPopover
        label="Location"
        active={f.region.length + f.country.length}
        summary={summary([...f.region, ...f.country])}
        onClear={() => update({ region: [], country: [] })}
      >
        <OptionList
          heading="Regions"
          options={[...u.regions].sort(byCount(facets.region)).map((r) => ({ value: r, count: facets.region.get(r) ?? 0 }))}
          selected={f.region}
          onToggle={(v) => toggle("region", v)}
          maxHeight={400}
        />
        <div className="border-t border-line">
          <OptionList
            searchable
            placeholder="Search countries…"
            options={[...u.countries].sort(byCount(facets.country)).map((c) => ({ value: c, count: facets.country.get(c) ?? 0 }))}
            selected={f.country}
            onToggle={(v) => toggle("country", v)}
            maxHeight={220}
          />
        </div>
      </FilterPopover>

      <FilterPopover label="Status" active={f.status.length} summary={summary(f.status)} width={260} onClear={() => update({ status: [] })}>
        <OptionList
          options={STATUSES.map((s) => ({ value: s, count: facets.status.get(s) ?? 0, color: STATUS_COLOR[s], hint: STATUS_HINT[s] }))}
          selected={f.status}
          onToggle={(v) => toggle("status", v)}
        />
      </FilterPopover>

      <FilterPopover
        label="Team size"
        active={f.size.length}
        summary={summary(f.size.map((s) => TEAM_SIZES.find((b) => b.id === s)?.label ?? s))}
        width={240}
        onClear={() => update({ size: [] })}
      >
        <OptionList
          options={TEAM_SIZES.map((b) => ({ value: b.id, label: `${b.label} people`, count: facets.size.get(b.id) ?? 0 }))}
          selected={f.size}
          onToggle={(v) => toggle("size", v)}
        />
      </FilterPopover>

      <FilterPopover label="Tags" active={f.tag.length} summary={summary(f.tag)} onClear={() => update({ tag: [] })}>
        <OptionList
          searchable
          placeholder="Search 300+ tags…"
          options={[...u.tags].sort(byCount(facets.tag)).map((t) => ({ value: t, count: facets.tag.get(t) ?? 0 }))}
          selected={f.tag}
          onToggle={(v) => toggle("tag", v)}
        />
      </FilterPopover>

      <FilterPopover
        label="More"
        active={moreActive}
        summary={moreActive ? String(moreActive) : undefined}
        width={280}
        onClear={() => update({ stage: [], partner: [], remote: false, nonprofit: false })}
      >
        <div className="flex flex-wrap gap-2 border-b border-line p-3">
          <TogglePill on={f.remote} onChange={(v) => update({ remote: v })} count={facets.remote}>
            Remote-friendly
          </TogglePill>
          <TogglePill on={f.nonprofit} onChange={(v) => update({ nonprofit: v })} count={facets.nonprofit}>
            Nonprofit
          </TogglePill>
        </div>
        <OptionList
          heading="Stage"
          options={["Early", "Growth"].map((s) => ({ value: s, count: facets.stage.get(s) ?? 0 }))}
          selected={f.stage}
          onToggle={(v) => toggle("stage", v)}
        />
        <div className="border-t border-line">
          <OptionList
            heading="YC partner"
            searchable
            placeholder="Search partners…"
            options={[...u.partners].sort(byCount(facets.partner)).map((p) => ({ value: p, count: facets.partner.get(p) ?? 0 }))}
            selected={f.partner}
            onToggle={(v) => toggle("partner", v)}
            maxHeight={200}
          />
        </div>
      </FilterPopover>
    </>
  );
}

function ActiveChips({
  f,
  update,
  toggle,
}: {
  f: Filters;
  update: (p: Partial<Filters>) => void;
  toggle: (k: ListFacet, v: string) => void;
}) {
  const chips: { key: string; label: string; remove: () => void }[] = [];
  if (f.from || f.to) {
    const label = f.from === f.to ? `${f.from}` : `${f.from ?? "…"}–${f.to ?? "now"}`;
    chips.push({ key: "year", label: `Years: ${label}`, remove: () => update({ from: null, to: null }) });
  }
  const names: Record<ListFacet, string> = {
    batch: "Batch",
    industry: "Industry",
    sub: "Industry",
    country: "Country",
    region: "Region",
    status: "Status",
    stage: "Stage",
    size: "Team",
    tag: "Tag",
    partner: "Partner",
  };
  for (const k of Object.keys(names) as ListFacet[]) {
    for (const v of f[k]) {
      const label = k === "size" ? (TEAM_SIZES.find((b) => b.id === v)?.label ?? v) : v;
      chips.push({ key: `${k}:${v}`, label: `${names[k]}: ${label}`, remove: () => toggle(k, v) });
    }
  }
  if (f.hiring) chips.push({ key: "hiring", label: "Hiring now", remove: () => update({ hiring: false }) });
  if (f.top) chips.push({ key: "top", label: "Top companies", remove: () => update({ top: false }) });
  if (f.remote) chips.push({ key: "remote", label: "Remote-friendly", remove: () => update({ remote: false }) });
  if (f.nonprofit) chips.push({ key: "nonprofit", label: "Nonprofit", remove: () => update({ nonprofit: false }) });
  if (f.new) chips.push({ key: "new", label: "Just added", remove: () => update({ new: false }) });
  return (
    <>
      {chips.map((c) => (
        <ActiveChip key={c.key} label={c.label} onRemove={c.remove} />
      ))}
    </>
  );
}
