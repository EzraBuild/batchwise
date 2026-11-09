"use client";

import { Popover } from "radix-ui";
import { Check, ChevronDown, Search, X } from "lucide-react";
import { useMemo, useState } from "react";
import { cn, num } from "@/lib/format";

export function FilterPopover({
  label,
  active,
  summary,
  children,
  width = 300,
  onClear,
}: {
  label: string;
  active: number;
  summary?: string;
  children: React.ReactNode;
  width?: number;
  onClear?: () => void;
}) {
  return (
    <Popover.Root>
      <Popover.Trigger
        className={cn(
          "inline-flex h-8 shrink-0 items-center gap-1.5 rounded-lg px-3 text-[12.5px] font-medium whitespace-nowrap transition-colors data-[state=open]:shadow-[inset_0_0_0_1px_var(--line-strong)]",
          active
            ? "bg-brand-soft text-brand-strong"
            : "bg-raised text-ink-2 shadow-[inset_0_0_0_1px_var(--line)] hover:text-ink",
        )}
      >
        {label}
        {active > 0 && summary && <span className="max-w-[120px] truncate font-normal opacity-80">· {summary}</span>}
        <ChevronDown className="size-3.5 opacity-60" />
      </Popover.Trigger>
      <Popover.Portal>
        <Popover.Content
          align="start"
          sideOffset={6}
          collisionPadding={12}
          style={{ width }}
          className="animate-pop z-50 max-w-[calc(100vw-24px)] overflow-hidden rounded-xl border border-line bg-raised shadow-pop"
        >
          {children}
          {onClear && active > 0 && (
            <div className="flex justify-end border-t border-line px-3 py-2">
              <button type="button" onClick={onClear} className="text-[12px] font-medium text-muted hover:text-ink">
                Clear {label.toLowerCase()}
              </button>
            </div>
          )}
        </Popover.Content>
      </Popover.Portal>
    </Popover.Root>
  );
}

export interface Option {
  value: string;
  label?: string;
  count: number;
  indent?: boolean;
  color?: string;
  hint?: string;
}

export function OptionList({
  options,
  selected,
  onToggle,
  searchable,
  placeholder = "Search…",
  maxHeight = 320,
  heading,
}: {
  options: Option[];
  selected: string[];
  onToggle: (value: string) => void;
  searchable?: boolean;
  placeholder?: string;
  maxHeight?: number;
  heading?: string;
}) {
  const [q, setQ] = useState("");
  const sel = useMemo(() => new Set(selected), [selected]);
  const shown = useMemo(() => {
    const s = q.trim().toLowerCase();
    return s ? options.filter((o) => (o.label ?? o.value).toLowerCase().includes(s)) : options;
  }, [options, q]);

  return (
    <div>
      {searchable && (
        <div className="flex items-center gap-2 border-b border-line px-3">
          <Search className="size-3.5 text-muted" />
          <input
            autoFocus
            value={q}
            onChange={(e) => setQ(e.target.value)}
            placeholder={placeholder}
            className="h-10 flex-1 bg-transparent text-[13px] text-ink outline-none placeholder:text-muted"
          />
        </div>
      )}
      {heading && <div className="px-3 pt-2.5 pb-1 text-[11px] font-medium tracking-wide text-muted uppercase">{heading}</div>}
      <ul className="scroll-thin overflow-y-auto p-1.5" style={{ maxHeight }} role="listbox" aria-multiselectable>
        {shown.length === 0 && <li className="px-3 py-6 text-center text-[12.5px] text-muted">No matches</li>}
        {shown.map((o) => {
          const on = sel.has(o.value);
          return (
            <li key={o.value} role="option" aria-selected={on}>
              <button
                type="button"
                onClick={() => onToggle(o.value)}
                title={o.hint}
                className={cn(
                  "flex w-full items-center gap-2.5 rounded-md px-2 py-1.5 text-left text-[13px] transition-colors hover:bg-card",
                  o.indent && "pl-7",
                  !on && o.count === 0 && "opacity-45",
                )}
              >
                <span
                  aria-hidden
                  className={cn(
                    "flex size-4 shrink-0 items-center justify-center rounded-[5px] transition-colors",
                    on ? "bg-brand text-white" : "shadow-[inset_0_0_0_1.5px_var(--line-strong)]",
                  )}
                >
                  {on && <Check className="size-3" strokeWidth={3} />}
                </span>
                {o.color && <span aria-hidden className="size-2 shrink-0 rounded-full" style={{ background: o.color }} />}
                <span className={cn("min-w-0 flex-1 truncate", on ? "font-medium text-ink" : "text-ink-2")}>{o.label ?? o.value}</span>
                <span className="tabular shrink-0 text-[11.5px] text-muted">{num(o.count)}</span>
              </button>
            </li>
          );
        })}
      </ul>
    </div>
  );
}

export function TogglePill({
  on,
  onChange,
  children,
  count,
}: {
  on: boolean;
  onChange: (v: boolean) => void;
  children: React.ReactNode;
  count?: number;
}) {
  return (
    <button
      type="button"
      aria-pressed={on}
      onClick={() => onChange(!on)}
      className={cn(
        "inline-flex h-8 shrink-0 items-center gap-1.5 rounded-lg px-3 text-[12.5px] font-medium whitespace-nowrap transition-colors",
        on ? "bg-brand-soft text-brand-strong" : "bg-raised text-ink-2 shadow-[inset_0_0_0_1px_var(--line)] hover:text-ink",
      )}
    >
      {on && <Check className="size-3.5" strokeWidth={2.5} />}
      {children}
      {count != null && <span className="tabular text-[11px] font-normal opacity-70">{num(count)}</span>}
    </button>
  );
}

export function ActiveChip({ label, onRemove }: { label: string; onRemove: () => void }) {
  return (
    <span className="inline-flex h-7 items-center gap-1 rounded-full bg-raised pr-1 pl-3 text-[12px] text-ink-2 shadow-[inset_0_0_0_1px_var(--line)]">
      {label}
      <button
        type="button"
        onClick={onRemove}
        aria-label={`Remove ${label}`}
        className="flex size-5 items-center justify-center rounded-full text-muted hover:bg-card hover:text-ink"
      >
        <X className="size-3" />
      </button>
    </span>
  );
}
