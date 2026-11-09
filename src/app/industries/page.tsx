import type { Metadata } from "next";
import Link from "next/link";
import { StackedColumns } from "@/components/charts/series-charts";
import { Sparkline } from "@/components/charts/sparkline";
import { Card, CardHeader, Page, PageHeader } from "@/components/ui/primitives";
import { getCompanies, getIndustries } from "@/lib/data";
import { num, pct } from "@/lib/format";
import { trendEndYear } from "@/lib/stats";

export const metadata: Metadata = {
  title: "Industries",
  description: "What Y Combinator startups build, and how the mix has shifted from consumer apps to B2B, fintech, healthcare and AI.",
};

// Fixed hue order (validated); the long tail folds into a neutral "Other".
const MIX_COLORS = ["var(--series-1)", "var(--series-2)", "var(--series-3)", "var(--series-4)", "var(--series-5)"];

export default function IndustriesPage() {
  const all = getCompanies();
  const industries = getIndustries();
  const end = trendEndYear(all);
  const start = 2010;
  const main = industries.slice(0, 5).map((i) => i.name);

  const rows: Record<string, number>[] = [];
  for (let y = start; y <= end; y++) {
    const row: Record<string, number> = { year: y, Other: 0 };
    for (const m of main) row[m] = 0;
    rows.push(row);
  }
  const perIndustryYear = new Map<string, Map<number, number>>();
  const perYear = new Map<number, number>();
  for (const c of all) {
    if (!c.year || c.year > end) continue;
    perYear.set(c.year, (perYear.get(c.year) ?? 0) + 1);
    let m = perIndustryYear.get(c.industry);
    if (!m) perIndustryYear.set(c.industry, (m = new Map()));
    m.set(c.year, (m.get(c.year) ?? 0) + 1);
    if (c.year < start) continue;
    const row = rows[c.year - start];
    row[main.includes(c.industry) ? c.industry : "Other"]++;
  }

  return (
    <Page>
      <PageHeader
        title="Industries"
        description="YC tags each company with one industry and, usually, a narrower subindustry. Here is how the mix has moved over time."
      />

      <Card>
        <CardHeader title="Industry mix by year" subtitle={`Share of each cohort, ${start}–${end} · click a year to explore it`} />
        <StackedColumns
          data={rows}
          defaultMode="share"
          stacks={[
            ...main.map((m, i) => ({ key: m, label: m, color: MIX_COLORS[i] })),
            { key: "Other", label: "Other", color: "var(--status-inactive)" },
          ]}
          hrefTemplate="/?from={year}&to={year}"
        />
      </Card>

      <ul className="mt-4 grid grid-cols-1 gap-4 md:grid-cols-2 xl:grid-cols-3">
        {industries.map((ind) => {
          const m = perIndustryYear.get(ind.name) ?? new Map<number, number>();
          const series: number[] = [];
          for (let y = start; y <= end; y++) series.push((m.get(y) ?? 0) / Math.max(1, perYear.get(y) ?? 0));
          const now = series[series.length - 1];
          const then = series[series.length - 6] ?? series[0];
          const delta = now - then;
          return (
            <li key={ind.slug}>
              <Link href={`/industries/${ind.slug}`} className="flex h-full flex-col rounded-2xl bg-card p-5 transition-colors hover:bg-card-hover">
                <div className="flex items-start justify-between gap-3">
                  <div className="min-w-0">
                    <h2 className="text-[15px] font-semibold text-ink">{ind.name}</h2>
                    <p className="mt-0.5 text-[12.5px] text-muted">
                      {num(ind.count)} companies · {pct(ind.count, all.length)} of all
                    </p>
                  </div>
                  <Sparkline values={series} width={96} height={38} label={`${ind.name} share of each cohort since ${start}`} />
                </div>
                <div className="mt-4 flex items-baseline gap-2">
                  <span className="text-[22px] font-semibold tracking-[-0.02em]">{(now * 100).toFixed(0)}%</span>
                  <span className="text-[12.5px] text-muted">of the {end} cohort</span>
                  <span className={`ml-auto text-[12.5px] font-medium ${delta >= 0 ? "text-up" : "text-down"}`}>
                    {delta >= 0 ? "+" : ""}
                    {(delta * 100).toFixed(1)}pt vs {end - 5}
                  </span>
                </div>
                {ind.subindustries.length > 0 && (
                  <ul className="mt-4 space-y-1 border-t border-line pt-3 text-[12.5px]">
                    {ind.subindustries.slice(0, 4).map((s) => (
                      <li key={s.slug} className="flex justify-between gap-2">
                        <span className="truncate text-ink-2">{s.name}</span>
                        <span className="tabular text-muted">{num(s.count)}</span>
                      </li>
                    ))}
                  </ul>
                )}
              </Link>
            </li>
          );
        })}
      </ul>
    </Page>
  );
}
