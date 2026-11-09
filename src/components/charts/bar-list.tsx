import Link from "next/link";
import { cn, num } from "@/lib/format";

export interface BarItem {
  label: string;
  value: number;
  href?: string;
  /** secondary text shown after the value, e.g. "34%" */
  note?: string;
}

/**
 * Horizontal ranked bars, pure HTML so it renders on the server. Every value
 * is printed at the bar tip, so nothing hides behind a hover.
 */
export function BarList({
  items,
  color = "var(--series-1)",
  labelWidth = "w-[38%] sm:w-[150px]",
  max: maxProp,
  className,
}: {
  items: BarItem[];
  color?: string;
  labelWidth?: string;
  max?: number;
  className?: string;
}) {
  const max = maxProp ?? Math.max(1, ...items.map((i) => i.value));
  return (
    <ul className={cn("flex flex-col gap-1", className)}>
      {items.map((it) => {
        const w = Math.max(1.5, (it.value / max) * 100);
        const row = (
          <>
            <span className={cn("shrink-0 truncate pr-3 text-right text-[12.5px] text-ink-2", labelWidth)} title={it.label}>
              {it.label}
            </span>
            <span className="relative flex h-[22px] min-w-0 flex-1 items-center">
              <span
                className="h-full rounded-r-[4px] transition-[filter] group-hover:brightness-110"
                style={{ width: `calc(${w}% * 0.78)`, background: color }}
              />
              <span className="tabular pl-2 text-[12px] font-medium whitespace-nowrap text-ink">
                {num(it.value)}
                {it.note && <span className="ml-1 font-normal text-muted">{it.note}</span>}
              </span>
            </span>
          </>
        );
        return (
          <li key={it.label}>
            {it.href ? (
              <Link
                href={it.href}
                className="group -mx-2 flex items-center rounded-lg px-2 py-[3px] transition-colors hover:bg-card-hover"
              >
                {row}
              </Link>
            ) : (
              <div className="group -mx-2 flex items-center px-2 py-[3px]">{row}</div>
            )}
          </li>
        );
      })}
    </ul>
  );
}
