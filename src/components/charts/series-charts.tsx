"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";
import {
  Area,
  Bar,
  BarChart,
  CartesianGrid,
  Cell,
  ComposedChart,
  Line,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
  type TooltipContentProps,
  type TooltipValueType,
} from "recharts";
import { Legend } from "@/components/ui/primitives";
import { cn, compactNum, num } from "@/lib/format";

/* ---------------------------------------------------------------- shared --- */

type TP = TooltipContentProps<TooltipValueType, string | number>;

const tick = { fontSize: 11.5, fill: "var(--muted)" };
const fmtCount = (v: number) => compactNum(v);
const fmtPct = (v: number) => `${Math.round(v * 100)}%`;

export function TooltipBox({
  title,
  rows,
  footer,
}: {
  title: React.ReactNode;
  rows: { label: string; value: string; color: string; shape?: "line" | "box" }[];
  footer?: React.ReactNode;
}) {
  return (
    <div className="min-w-[150px] rounded-xl border border-line bg-raised px-3 py-2.5 shadow-pop">
      <div className="mb-1.5 text-[11.5px] font-medium text-muted">{title}</div>
      <ul className="flex flex-col gap-1">
        {rows.map((r) => (
          <li key={r.label} className="flex items-center gap-2 text-[12.5px]">
            <span
              aria-hidden
              className={r.shape === "box" ? "size-2.5 rounded-[3px]" : "h-[2px] w-3 rounded-full"}
              style={{ background: r.color }}
            />
            <span className="tabular font-semibold text-ink">{r.value}</span>
            <span className="text-ink-2">{r.label}</span>
          </li>
        ))}
      </ul>
      {footer && <div className="mt-1.5 border-t border-line pt-1.5 text-[11.5px] text-muted">{footer}</div>}
    </div>
  );
}

export function Segmented<T extends string>({
  value,
  onChange,
  options,
  label,
}: {
  value: T;
  onChange: (v: T) => void;
  options: { id: T; label: string }[];
  label: string;
}) {
  return (
    <div role="radiogroup" aria-label={label} className="flex h-8 items-center rounded-lg bg-raised p-0.5 shadow-[inset_0_0_0_1px_var(--line)]">
      {options.map((o) => (
        <button
          key={o.id}
          type="button"
          role="radio"
          aria-checked={value === o.id}
          onClick={() => onChange(o.id)}
          className={cn(
            "h-7 rounded-md px-2.5 text-[12px] font-medium text-muted transition-colors hover:text-ink",
            value === o.id && "bg-card text-ink shadow-[inset_0_0_0_1px_var(--line)]",
          )}
        >
          {o.label}
        </button>
      ))}
    </div>
  );
}

/**
 * Which series get a direct end label. Labels closer than 8% of the y-range
 * would collide, so those series rely on the legend and tooltip instead.
 */
function endLabelKeys(data: Record<string, number>[], series: SeriesDef[]) {
  const labeled = new Set<string>();
  const last = data.length - 1;
  if (last < 0) return labeled;
  const ends = series.map((s) => ({ key: s.key, v: Number(data[last]?.[s.key] ?? 0) })).sort((a, b) => b.v - a.v);
  const max = Math.max(1e-9, ...data.flatMap((row) => series.map((s) => Number(row[s.key] ?? 0))));
  let prev = Infinity;
  for (const e of ends) {
    if (prev - e.v >= max * 0.08) {
      labeled.add(e.key);
      prev = e.v;
    }
  }
  return labeled;
}

/* --------------------------------------------------------- series chart --- */

export interface SeriesDef {
  key: string;
  label: string;
  color: string;
  type?: "area" | "line";
}

/**
 * Area/line chart over years with a crosshair tooltip listing every series.
 * Series share one y-axis — callers must only combine like-for-like measures.
 */
export function SeriesChart({
  data,
  series,
  x = "year",
  height = 260,
  format = "count",
  endLabels = true,
  showLegend = true,
}: {
  data: Record<string, number>[];
  series: SeriesDef[];
  x?: string;
  height?: number;
  format?: "count" | "percent";
  endLabels?: boolean;
  showLegend?: boolean;
}) {
  const fmt = format === "percent" ? fmtPct : fmtCount;
  const fmtFull = format === "percent" ? (v: number) => `${(v * 100).toFixed(1)}%` : (v: number) => num(v);
  const last = data.length - 1;
  const gid = series.map((s) => s.key).join("-").replace(/[^a-z0-9-]/gi, "");
  const labeled = endLabelKeys(data, series);

  return (
    <div>
      {showLegend && series.length > 1 && (
        <Legend className="mb-3" items={series.map((s) => ({ label: s.label, color: s.color, shape: s.type === "line" ? "line" : "dot" }))} />
      )}
      <div style={{ height }}>
        <ResponsiveContainer width="100%" height="100%" initialDimension={{ width: 560, height }}>
          <ComposedChart data={data} margin={{ top: 8, right: endLabels ? 40 : 8, bottom: 0, left: -12 }}>
            <defs>
              {series.map((s) => (
                <linearGradient key={s.key} id={`g-${gid}-${s.key}`} x1="0" y1="0" x2="0" y2="1">
                  <stop offset="0%" stopColor={s.color} stopOpacity={s.type === "line" ? 0.12 : 0.3} />
                  <stop offset="100%" stopColor={s.color} stopOpacity={0} />
                </linearGradient>
              ))}
            </defs>
            <CartesianGrid vertical={false} stroke="var(--grid)" />
            <XAxis
              dataKey={x}
              tick={tick}
              tickLine={false}
              axisLine={{ stroke: "var(--axis)" }}
              minTickGap={18}
              tickMargin={8}
            />
            <YAxis tick={tick} tickLine={false} axisLine={false} tickFormatter={fmt} width={48} />
            <Tooltip
              cursor={{ stroke: "var(--line-strong)", strokeWidth: 1 }}
              isAnimationActive={false}
              content={(p: TP) =>
                p.active && p.payload?.length ? (
                  <TooltipBox
                    title={p.label}
                    rows={series.map((s) => ({
                      label: s.label,
                      color: s.color,
                      value: fmtFull(Number(p.payload?.[0]?.payload?.[s.key] ?? 0)),
                    }))}
                  />
                ) : null
              }
            />
            {series.map((s) => {
              const dot = (props: { cx?: number; cy?: number; index?: number; value?: number | number[] }) => {
                if (!endLabels || props.index !== last || props.cx == null || props.cy == null) return <g key={`d${props.index}`} />;
                const v = Array.isArray(props.value) ? props.value[1] : props.value;
                return (
                  <g key={`d${props.index}`}>
                    <circle cx={props.cx} cy={props.cy} r={4} fill={s.color} stroke="var(--card)" strokeWidth={2} />
                    {labeled.has(s.key) && (
                      <text x={props.cx + 8} y={props.cy + 4} fontSize={11.5} fontWeight={600} fill="var(--ink)">
                        {fmt(Number(v ?? 0))}
                      </text>
                    )}
                  </g>
                );
              };
              // "line" series still get a faint wash (set in the gradient above)
              return (
                <Area
                  key={s.key}
                  type="monotone"
                  dataKey={s.key}
                  name={s.label}
                  stroke={s.color}
                  strokeWidth={2}
                  fill={`url(#g-${gid}-${s.key})`}
                  dot={dot}
                  activeDot={{ r: 4, stroke: "var(--card)", strokeWidth: 2, fill: s.color }}
                  isAnimationActive={false}
                />
              );
            })}
          </ComposedChart>
        </ResponsiveContainer>
      </div>
    </div>
  );
}

/** Multi-line share chart (no fills) — for comparing several tags over time. */
export function LinesChart({
  data,
  series,
  height = 300,
}: {
  data: Record<string, number>[];
  series: SeriesDef[];
  height?: number;
}) {
  const last = data.length - 1;
  const labeled = endLabelKeys(data, series);
  return (
    <div style={{ height }}>
      <ResponsiveContainer width="100%" height="100%" initialDimension={{ width: 560, height }}>
        <ComposedChart data={data} margin={{ top: 8, right: 44, bottom: 0, left: -12 }}>
          <CartesianGrid vertical={false} stroke="var(--grid)" />
          <XAxis dataKey="year" tick={tick} tickLine={false} axisLine={{ stroke: "var(--axis)" }} minTickGap={18} tickMargin={8} />
          <YAxis tick={tick} tickLine={false} axisLine={false} tickFormatter={fmtPct} width={48} />
          <Tooltip
            cursor={{ stroke: "var(--line-strong)", strokeWidth: 1 }}
            isAnimationActive={false}
            content={(p: TP) =>
              p.active && p.payload?.length ? (
                <TooltipBox
                  title={p.label}
                  rows={[...series]
                    .map((s) => ({ s, v: Number(p.payload?.[0]?.payload?.[s.key] ?? 0) }))
                    .sort((a, b) => b.v - a.v)
                    .map(({ s, v }) => ({ label: s.label, color: s.color, value: `${(v * 100).toFixed(1)}%` }))}
                />
              ) : null
            }
          />
          {series.map((s) => (
            <Line
              key={s.key}
              type="monotone"
              dataKey={s.key}
              name={s.label}
              stroke={s.color}
              strokeWidth={2}
              strokeLinecap="round"
              dot={(props: { cx?: number; cy?: number; index?: number; value?: number }) =>
                props.index === last && props.cx != null && props.cy != null ? (
                  <g key={`d${props.index}`}>
                    <circle cx={props.cx} cy={props.cy} r={4} fill={s.color} stroke="var(--card)" strokeWidth={2} />
                    {labeled.has(s.key) && (
                      <text x={props.cx + 8} y={props.cy + 4} fontSize={11.5} fontWeight={600} fill="var(--ink)">
                        {fmtPct(Number(props.value ?? 0))}
                      </text>
                    )}
                  </g>
                ) : (
                  <g key={`d${props.index}`} />
                )
              }
              activeDot={{ r: 4, stroke: "var(--card)", strokeWidth: 2, fill: s.color }}
              isAnimationActive={false}
            />
          ))}
        </ComposedChart>
      </ResponsiveContainer>
    </div>
  );
}

/* ------------------------------------------------------- stacked by year --- */

export interface StackDef {
  key: string;
  label: string;
  color: string;
}

/** Stacked columns per year with a Count / Share toggle. Bottom of stack first. */
export function StackedColumns({
  data,
  stacks,
  height = 260,
  x = "year",
  defaultMode = "count",
  hrefTemplate,
}: {
  data: Record<string, number | string>[];
  stacks: StackDef[];
  height?: number;
  x?: string;
  defaultMode?: "count" | "share";
  /** e.g. "/?from={year}" — `{key}` is replaced with the clicked row's value */
  hrefTemplate?: string;
}) {
  const [mode, setMode] = useState<"count" | "share">(defaultMode);
  const router = useRouter();
  const topKey = stacks[stacks.length - 1].key;
  const hrefFor = hrefTemplate
    ? (row: Record<string, number | string>) => hrefTemplate.replace(/\{(\w+)\}/g, (_, k: string) => encodeURIComponent(String(row[k] ?? "")))
    : undefined;

  return (
    <div>
      <div className="mb-3 flex flex-wrap items-center justify-between gap-3">
        <Legend items={stacks.map((s) => ({ label: s.label, color: s.color }))} />
        <Segmented
          label="Scale"
          value={mode}
          onChange={setMode}
          options={[
            { id: "count", label: "Count" },
            { id: "share", label: "Share" },
          ]}
        />
      </div>
      <div style={{ height }}>
        <ResponsiveContainer width="100%" height="100%" initialDimension={{ width: 560, height }}>
          <BarChart
            data={data}
            stackOffset={mode === "share" ? "expand" : "none"}
            margin={{ top: 8, right: 8, bottom: 0, left: -12 }}
            onClick={(e) => {
              const i = typeof e?.activeTooltipIndex === "number" ? e.activeTooltipIndex : Number(e?.activeTooltipIndex);
              if (hrefFor && Number.isFinite(i) && data[i]) router.push(hrefFor(data[i]));
            }}
            style={{ cursor: hrefFor ? "pointer" : undefined }}
          >
            <CartesianGrid vertical={false} stroke="var(--grid)" />
            <XAxis dataKey={x} tick={tick} tickLine={false} axisLine={{ stroke: "var(--axis)" }} minTickGap={12} tickMargin={8} />
            <YAxis
              tick={tick}
              tickLine={false}
              axisLine={false}
              tickFormatter={mode === "share" ? fmtPct : fmtCount}
              width={48}
            />
            <Tooltip
              cursor={{ fill: "var(--card-hover)" }}
              isAnimationActive={false}
              content={(p: TP) => {
                if (!p.active || !p.payload?.length) return null;
                const row = p.payload[0].payload as Record<string, number>;
                const total = stacks.reduce((s, st) => s + Number(row[st.key] ?? 0), 0);
                return (
                  <TooltipBox
                    title={p.label}
                    rows={[...stacks].reverse().map((s) => {
                      const v = Number(row[s.key] ?? 0);
                      return {
                        label: s.label,
                        color: s.color,
                        shape: "box" as const,
                        value: mode === "share" ? `${total ? ((v / total) * 100).toFixed(0) : 0}%` : num(v),
                      };
                    })}
                    footer={`${num(total)} companies${hrefFor ? " · click to explore" : ""}`}
                  />
                );
              }}
            />
            {stacks.map((s) => (
              <Bar
                key={s.key}
                dataKey={s.key}
                name={s.label}
                stackId="a"
                fill={s.color}
                stroke="var(--card)"
                strokeWidth={1.5}
                maxBarSize={24}
                radius={s.key === topKey ? [4, 4, 0, 0] : 0}
                isAnimationActive={false}
              />
            ))}
          </BarChart>
        </ResponsiveContainer>
      </div>
    </div>
  );
}

/* ------------------------------------------------------- single columns --- */

export function ColumnChart({
  data,
  color = "var(--series-1)",
  height = 220,
  format = "count",
  highlight,
  unit = "companies",
}: {
  data: { label: string; value: number; href?: string }[];
  color?: string;
  height?: number;
  format?: "count" | "percent";
  highlight?: string;
  unit?: string;
}) {
  const router = useRouter();
  const fmt = format === "percent" ? fmtPct : fmtCount;
  return (
    <div style={{ height }}>
      <ResponsiveContainer width="100%" height="100%" initialDimension={{ width: 560, height }}>
        <BarChart
          data={data}
          margin={{ top: 8, right: 8, bottom: 0, left: -12 }}
          onClick={(e) => {
            const i = Number(e?.activeTooltipIndex);
            const href = Number.isFinite(i) ? data[i]?.href : undefined;
            if (href) router.push(href);
          }}
          style={{ cursor: data.some((d) => d.href) ? "pointer" : undefined }}
        >
          <CartesianGrid vertical={false} stroke="var(--grid)" />
          <XAxis dataKey="label" tick={tick} tickLine={false} axisLine={{ stroke: "var(--axis)" }} minTickGap={8} tickMargin={8} />
          <YAxis tick={tick} tickLine={false} axisLine={false} tickFormatter={fmt} width={48} />
          <Tooltip
            cursor={{ fill: "var(--card-hover)" }}
            isAnimationActive={false}
            content={(p: TP) =>
              p.active && p.payload?.length ? (
                <TooltipBox
                  title={p.label}
                  rows={[
                    {
                      label: unit,
                      color,
                      shape: "box",
                      value: format === "percent" ? `${(Number(p.payload[0].value) * 100).toFixed(1)}%` : num(Number(p.payload[0].value)),
                    },
                  ]}
                />
              ) : null
            }
          />
          <Bar dataKey="value" fill={color} maxBarSize={24} radius={[4, 4, 0, 0]} isAnimationActive={false}>
            {highlight &&
              data.map((d) => (
                <Cell key={d.label} fill={color} fillOpacity={d.label === highlight ? 1 : 0.35} />
              ))}
          </Bar>
        </BarChart>
      </ResponsiveContainer>
    </div>
  );
}
