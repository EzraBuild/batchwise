"use client";

import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { Bookmark, Check, Link2, Plus } from "lucide-react";
import { useMemo, useState } from "react";
import { CardGrid, CompanyCard, SkeletonCards } from "@/components/explorer/results";
import { num } from "@/lib/format";
import { savedStore, useList } from "@/lib/lists";
import { withBase } from "@/lib/site";
import { useCompanies } from "@/lib/use-companies";
import { ListTabs } from "./list-tabs";

export function SavedView() {
  const sp = useSearchParams();
  const shared = useMemo(() => {
    const ids = sp.get("ids");
    return ids ? [...new Set(ids.split(",").map((s) => s.trim()).filter(Boolean))].slice(0, 200) : null;
  }, [sp]);
  const saved = useList(savedStore);
  const { data } = useCompanies();
  const [copied, setCopied] = useState(false);

  // Most recently saved first
  const slugs = shared ?? [...saved].reverse();
  const companies = useMemo(() => {
    if (!data) return null;
    const bySlug = new Map(data.map((c) => [c.slug, c]));
    return slugs.map((s) => bySlug.get(s)).filter((c) => !!c);
  }, [data, slugs]);

  const share = async () => {
    const url = `${window.location.origin}${withBase("/saved")}?ids=${encodeURIComponent(saved.join(","))}`;
    try {
      await navigator.clipboard.writeText(url);
      setCopied(true);
      setTimeout(() => setCopied(false), 1800);
    } catch {
      window.prompt("Copy this link", url);
    }
  };

  const allSaved = shared ? shared.every((s) => saved.includes(s)) : true;

  return (
    <>
      {!shared && <ListTabs active="saved" />}
      <header className="mb-7 flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <h1 className="text-[26px] leading-tight font-semibold tracking-[-0.02em] sm:text-[30px]">
            {shared ? "Shared list" : "Saved companies"}
          </h1>
          <p className="mt-2 text-[14.5px] text-ink-2">
            {shared
              ? `Someone shared ${num(shared.length)} ${shared.length === 1 ? "company" : "companies"} with you.`
              : "Bookmark any company to keep it here. Your list stays in this browser."}
          </p>
        </div>
        <div className="flex gap-2">
          {shared ? (
            <>
              <button
                type="button"
                disabled={allSaved}
                onClick={() => savedStore.set([...saved, ...shared])}
                className="inline-flex h-9 items-center gap-1.5 rounded-lg bg-brand px-3.5 text-[13px] font-medium text-white hover:bg-brand-strong disabled:opacity-50"
              >
                {allSaved ? <Check className="size-4" /> : <Plus className="size-4" />}
                {allSaved ? "All saved" : "Save all to my list"}
              </button>
              <Link
                href="/saved"
                className="inline-flex h-9 items-center rounded-lg bg-raised px-3.5 text-[13px] font-medium shadow-[inset_0_0_0_1px_var(--line)]"
              >
                My saved
              </Link>
            </>
          ) : (
            saved.length > 0 && (
              <button
                type="button"
                onClick={share}
                className="inline-flex h-9 items-center gap-1.5 rounded-lg bg-raised px-3.5 text-[13px] font-medium shadow-[inset_0_0_0_1px_var(--line)] hover:shadow-[inset_0_0_0_1px_var(--line-strong)]"
              >
                {copied ? <Check className="size-4 text-brand" /> : <Link2 className="size-4" />}
                {copied ? "Link copied" : "Share this list"}
              </button>
            )
          )}
        </div>
      </header>

      {slugs.length === 0 ? (
        <div className="rounded-2xl bg-card px-6 py-16 text-center">
          <Bookmark className="mx-auto size-8 text-muted" strokeWidth={1.5} />
          <p className="mt-3 text-[15px] font-medium text-ink">Nothing saved yet</p>
          <p className="mt-1 text-[13px] text-muted">Hover a company card and tap the bookmark to save it.</p>
          <Link
            href="/"
            className="mt-5 inline-flex h-9 items-center rounded-lg bg-brand px-4 text-[13px] font-medium text-white hover:bg-brand-strong"
          >
            Browse companies
          </Link>
        </div>
      ) : !companies ? (
        <SkeletonCards n={Math.min(8, slugs.length)} />
      ) : (
        <CardGrid>
          {companies.map((c) => (
            <CompanyCard key={c.slug} c={c} />
          ))}
        </CardGrid>
      )}
    </>
  );
}
