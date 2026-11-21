"use client";

import { Bookmark, Check, CircleCheckBig, GitCompareArrows } from "lucide-react";
import { useState } from "react";
import { cn } from "@/lib/format";
import { appliedStore, useApplied } from "@/lib/applied";
import { compareStore, savedStore, useList } from "@/lib/lists";

/**
 * Icon variant sits on cards (revealed on hover, always shown when active or
 * on touch screens). Labeled variant is for the company page header.
 */
export function SaveButton({ slug, name, labeled, className }: { slug: string; name: string; labeled?: boolean; className?: string }) {
  const saved = useList(savedStore).includes(slug);
  const label = saved ? `Remove ${name} from saved` : `Save ${name}`;
  return (
    <button
      type="button"
      aria-pressed={saved}
      aria-label={labeled ? undefined : label}
      title={labeled ? undefined : saved ? "Saved" : "Save"}
      onClick={() => savedStore.toggle(slug)}
      className={cn(
        "relative z-10 inline-flex items-center justify-center gap-1.5 transition-all",
        labeled
          ? "h-9 rounded-lg bg-raised px-3.5 text-[13px] font-medium text-ink shadow-[inset_0_0_0_1px_var(--line)] hover:shadow-[inset_0_0_0_1px_var(--line-strong)]"
          : cn(
              "size-8 rounded-lg text-muted hover:bg-raised hover:text-ink",
              saved ? "text-brand-strong" : "opacity-0 group-hover:opacity-100 focus-visible:opacity-100 pointer-coarse:opacity-100",
            ),
        className,
      )}
    >
      <Bookmark className={cn("size-4", saved && "fill-current text-brand")} strokeWidth={2} />
      {labeled && (saved ? "Saved" : "Save")}
    </button>
  );
}

export function CompareToggle({ slug, name, labeled, className }: { slug: string; name: string; labeled?: boolean; className?: string }) {
  const list = useList(compareStore);
  const on = list.includes(slug);
  const full = !on && list.length >= compareStore.max;
  const [nudge, setNudge] = useState(false);
  const label = on ? `Remove ${name} from compare` : full ? "Compare holds up to 4 companies" : `Add ${name} to compare`;
  return (
    <button
      type="button"
      aria-pressed={on}
      aria-label={labeled ? undefined : label}
      title={label}
      onClick={() => {
        if (!compareStore.toggle(slug)) {
          setNudge(true);
          setTimeout(() => setNudge(false), 1400);
        }
      }}
      className={cn(
        "relative z-10 inline-flex items-center justify-center gap-1.5 transition-all",
        labeled
          ? cn(
              "h-9 rounded-lg px-3.5 text-[13px] font-medium",
              on ? "bg-brand-soft text-brand-strong" : "bg-raised text-ink shadow-[inset_0_0_0_1px_var(--line)] hover:shadow-[inset_0_0_0_1px_var(--line-strong)]",
            )
          : cn(
              "h-7 rounded-md px-1.5 text-[11.5px] font-medium",
              on
                ? "bg-brand-soft text-brand-strong"
                : "text-muted opacity-0 group-hover:opacity-100 hover:bg-raised hover:text-ink focus-visible:opacity-100 pointer-coarse:opacity-100",
            ),
        nudge && "animate-pulse text-down",
        className,
      )}
    >
      {on ? <Check className="size-3.5" strokeWidth={2.5} /> : <GitCompareArrows className="size-3.5" strokeWidth={2} />}
      {nudge ? "Max 4" : labeled ? (on ? "Comparing" : "Compare") : on ? "Compare" : null}
    </button>
  );
}

/**
 * "I applied here." On cards it shows for hiring companies (on hover until it's
 * on, then always, so it works as a flag). The labeled variant is for profiles.
 */
export function AppliedToggle({ slug, name, labeled, className }: { slug: string; name: string; labeled?: boolean; className?: string }) {
  const on = useApplied().some((a) => a.slug === slug);
  const label = on ? `Unmark ${name} as applied` : `Mark ${name} as applied`;
  return (
    <button
      type="button"
      aria-pressed={on}
      aria-label={labeled ? undefined : label}
      title={label}
      onClick={() => appliedStore.toggle(slug)}
      className={cn(
        "relative z-10 inline-flex items-center justify-center gap-1.5 transition-all",
        labeled
          ? cn(
              "h-9 rounded-lg px-3.5 text-[13px] font-medium",
              on ? "bg-brand-soft text-brand-strong" : "bg-raised text-ink shadow-[inset_0_0_0_1px_var(--line)] hover:shadow-[inset_0_0_0_1px_var(--line-strong)]",
            )
          : cn(
              "h-7 rounded-md px-1.5 text-[11.5px] font-medium",
              on
                ? "bg-brand text-white"
                : "text-muted opacity-0 group-hover:opacity-100 hover:bg-raised hover:text-ink focus-visible:opacity-100 pointer-coarse:opacity-100",
            ),
        className,
      )}
    >
      {on ? <Check className="size-3.5" strokeWidth={2.5} /> : <CircleCheckBig className="size-3.5" strokeWidth={2} />}
      {labeled ? (on ? "Applied" : "Mark as applied") : on ? "Applied" : null}
    </button>
  );
}

/** The card version: shown on hiring companies, and on any company already marked applied (it may have stopped hiring since). */
export function AppliedFlag({ slug, name, hiring }: { slug: string; name: string; hiring: boolean }) {
  const applied = useApplied().some((a) => a.slug === slug);
  if (!hiring && !applied) return null;
  return <AppliedToggle slug={slug} name={name} />;
}
