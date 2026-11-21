"use client";

import Link from "next/link";
import { useApplied } from "@/lib/applied";
import { cn } from "@/lib/format";
import { savedStore, useList } from "@/lib/lists";

/** Switches between the two personal lists: Saved and Applied. */
export function ListTabs({ active }: { active: "saved" | "applied" }) {
  const saved = useList(savedStore).length;
  const applied = useApplied().length;
  const tabs = [
    { id: "saved", href: "/saved", label: "Saved", count: saved },
    { id: "applied", href: "/applied", label: "Applied", count: applied },
  ] as const;
  return (
    <nav aria-label="Your lists" className="mb-6 inline-flex rounded-xl bg-card p-1">
      {tabs.map((t) => (
        <Link
          key={t.id}
          href={t.href}
          aria-current={t.id === active ? "page" : undefined}
          className={cn(
            "flex h-8 items-center gap-1.5 rounded-lg px-3.5 text-[13px] font-medium transition-colors",
            t.id === active ? "bg-raised text-ink shadow-[0_1px_2px_rgb(15_26_20/0.08)]" : "text-ink-2 hover:text-ink",
          )}
        >
          {t.label}
          {t.count > 0 && <span className="tabular text-[12px] text-muted">{t.count}</span>}
        </Link>
      ))}
    </nav>
  );
}
