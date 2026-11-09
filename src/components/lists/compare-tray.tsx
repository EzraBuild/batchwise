"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { GitCompareArrows, X } from "lucide-react";
import { useMemo } from "react";
import { CompanyLogo } from "@/components/ui/company-logo";
import { compareStore, useList } from "@/lib/lists";
import { useCompanies } from "@/lib/use-companies";

/** Floating pill that appears once at least one company is picked for comparison. */
export function CompareTray() {
  const pathname = usePathname();
  const list = useList(compareStore);
  const { data } = useCompanies(list.length > 0);
  const picked = useMemo(() => {
    if (!data) return [];
    const bySlug = new Map(data.map((c) => [c.slug, c]));
    return list.map((s) => bySlug.get(s)).filter((c) => !!c);
  }, [data, list]);

  if (list.length === 0 || pathname === "/compare") return null;

  return (
    <div className="animate-pop fixed inset-x-0 bottom-5 z-40 flex justify-center px-4">
      <div className="flex items-center gap-3 rounded-full bg-ink py-2 pr-2 pl-3 text-white shadow-pop">
        <div className="flex -space-x-2">
          {picked.map((c) => (
            <span key={c.slug} title={c.name} className="rounded-lg ring-2 ring-ink">
              <CompanyLogo src={c.logo} name={c.name} size="sm" />
            </span>
          ))}
        </div>
        <span className="hidden text-[13px] text-white/80 sm:inline">
          {list.length} of {compareStore.max} picked
        </span>
        <Link
          href={`/compare?c=${list.map(encodeURIComponent).join(",")}`}
          className="inline-flex h-9 items-center gap-1.5 rounded-full bg-white px-4 text-[13px] font-semibold text-ink hover:bg-white/90"
        >
          <GitCompareArrows className="size-4" />
          Compare
        </Link>
        <button
          type="button"
          aria-label="Clear comparison"
          onClick={() => compareStore.clear()}
          className="flex size-8 items-center justify-center rounded-full text-white/70 hover:bg-white/10 hover:text-white"
        >
          <X className="size-4" />
        </button>
      </div>
    </div>
  );
}
