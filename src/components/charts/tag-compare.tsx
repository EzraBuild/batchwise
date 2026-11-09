"use client";

import { Plus, X } from "lucide-react";
import { useMemo, useState } from "react";
import { FilterPopover, OptionList } from "@/components/explorer/filter-controls";
import { LinesChart } from "./series-charts";

const SLOTS = ["var(--series-1)", "var(--series-2)", "var(--series-3)", "var(--series-4)"];

export interface TagSeries {
  tag: string;
  total: number;
  shares: number[];
}

/**
 * Compare up to four tags' share of each cohort. A tag keeps its color for as
 * long as it is selected; removing one never repaints the others.
 */
export function TagCompare({ years, tags, initial }: { years: number[]; tags: TagSeries[]; initial: string[] }) {
  const [picked, setPicked] = useState<{ tag: string; slot: number }[]>(() => initial.slice(0, 4).map((tag, slot) => ({ tag, slot })));
  const byTag = useMemo(() => new Map(tags.map((t) => [t.tag, t])), [tags]);

  const toggle = (tag: string) => {
    setPicked((p) => {
      if (p.some((x) => x.tag === tag)) return p.filter((x) => x.tag !== tag);
      if (p.length >= 4) return p;
      const used = new Set(p.map((x) => x.slot));
      const slot = [0, 1, 2, 3].find((s) => !used.has(s))!;
      return [...p, { tag, slot }];
    });
  };

  const data = years.map((year, i) => {
    const row: Record<string, number> = { year };
    for (const { tag } of picked) row[tag] = byTag.get(tag)?.shares[i] ?? 0;
    return row;
  });

  return (
    <div>
      <div className="mb-4 flex flex-wrap items-center gap-2">
        {picked.map(({ tag, slot }) => (
          <span key={tag} className="inline-flex h-8 items-center gap-2 rounded-lg bg-raised pr-1 pl-3 text-[12.5px] font-medium text-ink shadow-[inset_0_0_0_1px_var(--line)]">
            <span aria-hidden className="h-[2px] w-3.5 rounded-full" style={{ background: SLOTS[slot] }} />
            {tag}
            <button
              type="button"
              aria-label={`Remove ${tag}`}
              onClick={() => toggle(tag)}
              className="flex size-6 items-center justify-center rounded-md text-muted hover:bg-card hover:text-ink"
            >
              <X className="size-3.5" />
            </button>
          </span>
        ))}
        {picked.length < 4 ? (
          <FilterPopover label="Add tag" active={0}>
            <OptionList
              searchable
              placeholder="Search tags…"
              options={tags.map((t) => ({ value: t.tag, count: t.total }))}
              selected={picked.map((p) => p.tag)}
              onToggle={toggle}
            />
          </FilterPopover>
        ) : (
          <span className="text-[12px] text-muted">Up to 4 tags — remove one to add another</span>
        )}
        {picked.length === 0 && (
          <span className="inline-flex items-center gap-1 text-[12.5px] text-muted">
            <Plus className="size-3.5" /> Pick a tag to start
          </span>
        )}
      </div>
      <LinesChart data={data} series={picked.map(({ tag, slot }) => ({ key: tag, label: tag, color: SLOTS[slot] }))} />
    </div>
  );
}
