import { Sparkline } from "@/components/charts/sparkline";
import { cn } from "@/lib/format";

export function StatTile({
  label,
  value,
  unit,
  footer,
  trend,
  trendColor,
  className,
}: {
  label: string;
  value: string;
  /** muted trailing part of the value, e.g. "/ 69%" */
  unit?: string;
  footer?: React.ReactNode;
  trend?: number[];
  trendColor?: string;
  className?: string;
}) {
  return (
    <div className={cn("flex items-end justify-between gap-3 rounded-2xl bg-card p-5", className)}>
      <div className="min-w-0">
        <div className="text-[13px] font-medium text-ink-2">{label}</div>
        <div className="mt-2 text-[26px] leading-none font-semibold tracking-[-0.02em] text-ink">
          {value}
          {unit && <span className="ml-1 text-[18px] font-medium text-muted">{unit}</span>}
        </div>
        {footer && <div className="mt-2.5 min-h-[18px]">{footer}</div>}
      </div>
      {trend && (
        <div className="hidden shrink-0 sm:block">
          <Sparkline values={trend} color={trendColor} width={104} height={46} />
        </div>
      )}
    </div>
  );
}
