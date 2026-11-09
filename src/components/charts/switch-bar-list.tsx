"use client";

import { ChevronDown } from "lucide-react";
import { useState } from "react";
import { cn } from "@/lib/format";
import { BarList, type BarItem } from "./bar-list";

export function PillSelect<T extends string>({
  value,
  onChange,
  options,
  label,
  className,
}: {
  value: T;
  onChange: (v: T) => void;
  options: { id: T; label: string }[];
  label: string;
  className?: string;
}) {
  return (
    <label className={cn("relative inline-flex", className)}>
      <span className="sr-only">{label}</span>
      <select
        value={value}
        onChange={(e) => onChange(e.target.value as T)}
        className="h-8 cursor-pointer appearance-none rounded-lg bg-raised pr-8 pl-3 text-[12px] font-medium text-ink-2 shadow-[inset_0_0_0_1px_var(--line)] outline-none hover:text-ink focus-visible:outline-2 focus-visible:outline-brand"
      >
        {options.map((o) => (
          <option key={o.id} value={o.id}>
            {o.label}
          </option>
        ))}
      </select>
      <ChevronDown className="pointer-events-none absolute top-1/2 right-2.5 size-3.5 -translate-y-1/2 text-muted" />
    </label>
  );
}

export interface BarListOption {
  id: string;
  label: string;
  items: BarItem[];
  total?: { label: string; value: string };
}

/** A card body with a pill selector that swaps between precomputed rankings. */
export function SwitchBarList({
  title,
  subtitle,
  options,
  color,
  labelWidth,
}: {
  title: string;
  subtitle?: string;
  options: BarListOption[];
  color?: string;
  labelWidth?: string;
}) {
  const [id, setId] = useState(options[0].id);
  const current = options.find((o) => o.id === id) ?? options[0];
  return (
    <section className="flex flex-col rounded-2xl bg-card p-5 sm:p-6">
      <div className="mb-5 flex items-start justify-between gap-3">
        <div className="min-w-0">
          <h2 className="text-[15px] font-semibold tracking-[-0.01em] text-ink">{title}</h2>
          {subtitle && <p className="mt-0.5 text-[12.5px] text-muted">{subtitle}</p>}
        </div>
        {options.length > 1 && (
          <PillSelect label={`${title} period`} value={id} onChange={setId} options={options.map((o) => ({ id: o.id, label: o.label }))} />
        )}
      </div>
      <BarList items={current.items} color={color} labelWidth={labelWidth} />
      {current.total && (
        <div className="mt-auto pt-5">
          <div className="flex items-center justify-between border-t border-line pt-4 text-[13px] font-medium">
            <span className="text-ink">{current.total.label}</span>
            <span className="tabular text-ink">{current.total.value}</span>
          </div>
        </div>
      )}
    </section>
  );
}
