"use client";

import { Command } from "cmdk";
import { Dialog } from "radix-ui";
import { ArrowRight, Bookmark, Building2, CircleCheckBig, CornerDownLeft, Dices, GitCompareArrows, Layers, Rocket, Search, Shapes, Tag } from "lucide-react";
import { useRouter } from "next/navigation";
import { createContext, useCallback, useContext, useDeferredValue, useEffect, useMemo, useState } from "react";
import { CompanyLogo } from "@/components/ui/company-logo";
import { useSurprise } from "@/components/ui/surprise-button";
import { batchSlug, cn, slugify } from "@/lib/format";
import { useCompanies } from "@/lib/use-companies";
import { NAV, SHORTCUTS } from "./nav";

const Ctx = createContext<{ open: () => void }>({ open: () => {} });
export const useCommandMenu = () => useContext(Ctx);

export function CommandMenuProvider({ children }: { children: React.ReactNode }) {
  const [open, setOpen] = useState(false);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      const target = e.target as HTMLElement | null;
      const typing = target?.closest("input, textarea, [contenteditable=true]");
      if ((e.key === "k" && (e.metaKey || e.ctrlKey)) || (e.key === "/" && !typing)) {
        e.preventDefault();
        setOpen((o) => !o);
      }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, []);

  const ctx = useMemo(() => ({ open: () => setOpen(true) }), []);

  return (
    <Ctx.Provider value={ctx}>
      {children}
      <Dialog.Root open={open} onOpenChange={setOpen}>
        <Dialog.Portal>
          <Dialog.Overlay className="fixed inset-0 z-50 bg-[rgb(10_20_15/0.32)] backdrop-blur-[2px]" />
          <Dialog.Content
            aria-describedby={undefined}
            className="animate-pop fixed top-[12vh] left-1/2 z-50 w-[calc(100vw-32px)] max-w-[620px] -translate-x-1/2 overflow-hidden rounded-2xl border border-line bg-raised shadow-pop"
          >
            <Dialog.Title className="sr-only">Search Batchwise</Dialog.Title>
            {open && <Palette onDone={() => setOpen(false)} />}
          </Dialog.Content>
        </Dialog.Portal>
      </Dialog.Root>
    </Ctx.Provider>
  );
}

function Palette({ onDone }: { onDone: () => void }) {
  const router = useRouter();
  const { data } = useCompanies();
  const [query, setQuery] = useState("");
  const q = useDeferredValue(query.trim().toLowerCase());

  const go = useCallback(
    (href: string) => {
      onDone();
      router.push(href);
    },
    [onDone, router],
  );

  const facets = useMemo(() => {
    if (!data) return { batches: [], industries: [], tags: [] };
    const batches = new Map<string, number>();
    const industries = new Set<string>();
    const tags = new Map<string, number>();
    for (const c of data) {
      if (c.year) batches.set(c.batch, c.batchOrder);
      if (c.industry !== "Unspecified") industries.add(c.industry);
      for (const t of c.tags) tags.set(t, (tags.get(t) ?? 0) + 1);
    }
    return {
      batches: [...batches.entries()].sort((a, b) => b[1] - a[1]).map(([b]) => b),
      industries: [...industries].sort(),
      tags: [...tags.entries()].sort((a, b) => b[1] - a[1]).map(([t]) => t),
    };
  }, [data]);

  const companies = useMemo(() => {
    if (!data || !q) return [];
    const scored: { c: (typeof data)[number]; s: number }[] = [];
    for (const c of data) {
      const name = c.name.toLowerCase();
      let s = 0;
      if (name === q) s = 100;
      else if (name.startsWith(q)) s = 60;
      else if (name.includes(q)) s = 40;
      else if (c.formerNames.some((f) => f.toLowerCase().includes(q))) s = 30;
      else if (c.oneLiner.toLowerCase().includes(q)) s = 10;
      if (!s) continue;
      if (c.topCompany) s += 8;
      s += Math.min(6, Math.log10((c.teamSize ?? 1) + 1) * 2);
      scored.push({ c, s });
    }
    return scored
      .sort((a, b) => b.s - a.s)
      .slice(0, 8)
      .map((x) => x.c);
  }, [data, q]);

  const match = (s: string) => !q || s.toLowerCase().includes(q);
  const batches = facets.batches.filter(match).slice(0, q ? 4 : 0);
  const industries = facets.industries.filter(match).slice(0, q ? 4 : 0);
  const tags = facets.tags.filter(match).slice(0, q ? 4 : 0);
  const pages = [
    ...NAV,
    { href: "/apply", label: "Apply to YC: deadlines and checklist", icon: Rocket },
    ...SHORTCUTS,
    { href: "/saved", label: "Saved companies", icon: Bookmark },
    { href: "/applied", label: "Applied: companies I applied to", icon: CircleCheckBig },
    { href: "/compare", label: "Compare companies", icon: GitCompareArrows },
  ].filter((p) => match(p.label));
  const surprise = useSurprise();
  const showSurprise = match("Surprise me random");

  // Keep the top result selected as results change, so Enter always does something.
  const first = companies[0]
    ? `co-${companies[0].slug}`
    : batches[0]
      ? `b-${batches[0]}`
      : industries[0]
        ? `i-${industries[0]}`
        : tags[0]
          ? `t-${tags[0]}`
          : pages[0]
            ? `p-${pages[0].href}`
            : "";
  const [selected, setSelected] = useState(first);
  const [selectedFor, setSelectedFor] = useState(first);
  if (first !== selectedFor) {
    setSelectedFor(first);
    setSelected(first);
  }

  const itemCls =
    "flex h-11 cursor-pointer items-center gap-3 rounded-lg px-3 text-sm text-ink-2 data-[selected=true]:bg-card-hover data-[selected=true]:text-ink";
  const groupCls =
    "px-2 pb-1 [&_[cmdk-group-heading]]:px-3 [&_[cmdk-group-heading]]:pt-3 [&_[cmdk-group-heading]]:pb-1.5 [&_[cmdk-group-heading]]:text-[11px] [&_[cmdk-group-heading]]:font-medium [&_[cmdk-group-heading]]:tracking-wide [&_[cmdk-group-heading]]:text-muted [&_[cmdk-group-heading]]:uppercase";

  return (
    <Command shouldFilter={false} loop label="Search Batchwise" value={selected} onValueChange={setSelected}>
      <div className="flex items-center gap-3 border-b border-line px-4">
        <Search className="size-4 text-muted" />
        <Command.Input
          autoFocus
          value={query}
          onValueChange={setQuery}
          placeholder="Search companies, batches, industries, tags…"
          className="h-14 flex-1 bg-transparent text-[15px] text-ink outline-none placeholder:text-muted"
        />
        <kbd className="rounded-md border border-line px-1.5 py-0.5 text-[11px] text-muted">Esc</kbd>
      </div>
      <Command.List className="scroll-thin max-h-[min(60vh,460px)] overflow-y-auto pb-2">
        <Command.Empty className="px-4 py-10 text-center text-sm text-muted">
          {data ? `Nothing matches “${query}”.` : "Loading the directory…"}
        </Command.Empty>

        {companies.length > 0 && (
          <Command.Group heading="Companies" className={groupCls}>
            {companies.map((c) => (
              <Command.Item key={c.slug} value={`co-${c.slug}`} onSelect={() => go(`/companies/${c.slug}`)} className={itemCls}>
                <CompanyLogo src={c.logo} name={c.name} size="sm" />
                <span className="min-w-0 flex-1 truncate">
                  <span className="font-medium text-ink">{c.name}</span>
                  <span className="ml-2 text-muted">{c.oneLiner}</span>
                </span>
                <span className="shrink-0 text-xs text-muted">{c.batch}</span>
              </Command.Item>
            ))}
            <Command.Item
              value="search-all"
              onSelect={() => go(`/?q=${encodeURIComponent(query.trim())}`)}
              className={itemCls}
            >
              <ArrowRight className="size-4 text-muted" />
              See all results for “{query.trim()}”
            </Command.Item>
          </Command.Group>
        )}

        {batches.length > 0 && (
          <Command.Group heading="Batches" className={groupCls}>
            {batches.map((b) => (
              <Command.Item key={b} value={`b-${b}`} onSelect={() => go(`/batches/${batchSlug(b)}`)} className={itemCls}>
                <Layers className="size-4 text-muted" /> {b}
              </Command.Item>
            ))}
          </Command.Group>
        )}

        {industries.length > 0 && (
          <Command.Group heading="Industries" className={groupCls}>
            {industries.map((i) => (
              <Command.Item key={i} value={`i-${i}`} onSelect={() => go(`/industries/${slugify(i)}`)} className={itemCls}>
                <Shapes className="size-4 text-muted" /> {i}
              </Command.Item>
            ))}
          </Command.Group>
        )}

        {tags.length > 0 && (
          <Command.Group heading="Tags" className={groupCls}>
            {tags.map((t) => (
              <Command.Item
                key={t}
                value={`t-${t}`}
                onSelect={() => go(`/?tag=${encodeURIComponent(t)}`)}
                className={itemCls}
              >
                <Tag className="size-4 text-muted" /> {t}
              </Command.Item>
            ))}
          </Command.Group>
        )}

        {showSurprise && (
          <Command.Group heading="Discover" className={groupCls}>
            <Command.Item
              value="surprise"
              onSelect={async () => {
                await surprise.go();
                onDone();
              }}
              className={itemCls}
            >
              <Dices className="size-4 text-muted" /> Surprise me with a random company
            </Command.Item>
          </Command.Group>
        )}

        {pages.length > 0 && (
          <Command.Group heading="Go to" className={groupCls}>
            {pages.map((p) => (
              <Command.Item key={p.href} value={`p-${p.href}`} onSelect={() => go(p.href)} className={itemCls}>
                <p.icon className="size-4 text-muted" strokeWidth={1.8} /> {p.label}
              </Command.Item>
            ))}
          </Command.Group>
        )}
      </Command.List>
      <div className="flex items-center gap-4 border-t border-line px-4 py-2.5 text-[11px] text-muted">
        <span className="flex items-center gap-1.5">
          <CornerDownLeft className="size-3" /> open
        </span>
        <span>↑↓ navigate</span>
        <span className={cn("ml-auto flex items-center gap-1.5")}>
          <Building2 className="size-3" /> {data ? `${data.length.toLocaleString()} companies` : "loading…"}
        </span>
      </div>
    </Command>
  );
}
