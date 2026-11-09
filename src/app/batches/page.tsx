import type { Metadata } from "next";
import Link from "next/link";
import { ColumnChart } from "@/components/charts/series-charts";
import { Card, CardHeader, Legend, Page, PageHeader, SegmentBar } from "@/components/ui/primitives";
import { STATUS_COLOR, STATUSES } from "@/lib/constants";
import { getBatches } from "@/lib/data";
import { batchShort, num, pct } from "@/lib/format";

export const metadata: Metadata = {
  title: "Batches",
  description: "Every Y Combinator batch since Summer 2005: size, industry mix, and how its companies turned out.",
};

export default function BatchesPage() {
  const batches = getBatches();
  const chrono = [...batches].reverse();
  const byYear = new Map<number, typeof batches>();
  for (const b of batches) {
    const list = byYear.get(b.year!) ?? [];
    list.push(b);
    byYear.set(b.year!, list);
  }
  const biggest = [...batches].sort((a, b) => b.count - a.count)[0];

  return (
    <Page>
      <PageHeader
        title="Batches"
        description={`${batches.length} batches since ${chrono[0].batch}. The biggest was ${biggest.batch} with ${num(biggest.count)} companies. YC moved to four batches a year in 2024.`}
      />

      <Card>
        <CardHeader title="Companies per batch" subtitle="Click a bar to open that batch" />
        <ColumnChart
          height={240}
          data={chrono.map((b) => ({ label: batchShort(b.batch), value: b.count, href: `/batches/${b.slug}` }))}
        />
      </Card>

      <div className="mt-6 flex items-center justify-between gap-4">
        <h2 className="text-[15px] font-semibold">All batches</h2>
        <Legend items={STATUSES.map((s) => ({ label: s, color: STATUS_COLOR[s] }))} />
      </div>

      <div className="mt-3 flex flex-col gap-6">
        {[...byYear.entries()].map(([year, list]) => (
          <section key={year} aria-label={String(year)}>
            <h3 className="mb-2 text-[12.5px] font-medium text-muted">{year}</h3>
            <ul className="grid grid-cols-1 gap-3 sm:grid-cols-2 xl:grid-cols-4">
              {list.map((b) => {
                const exits = b.statuses.Acquired + b.statuses.Public;
                return (
                  <li key={b.slug}>
                    <Link href={`/batches/${b.slug}`} className="block rounded-2xl bg-card p-4 transition-colors hover:bg-card-hover">
                      <div className="flex items-baseline justify-between gap-2">
                        <span className="text-[14.5px] font-semibold text-ink">{b.batch}</span>
                        <span className="tabular text-[12.5px] text-muted">{num(b.count)} cos</span>
                      </div>
                      <SegmentBar
                        className="mt-3"
                        label={`${b.batch} outcomes`}
                        parts={STATUSES.map((s) => ({ label: s, value: b.statuses[s], color: STATUS_COLOR[s] }))}
                      />
                      <div className="mt-3 grid grid-cols-3 gap-2 text-[11.5px]">
                        <div>
                          <div className="text-muted">Active</div>
                          <div className="font-semibold text-ink">{pct(b.statuses.Active, b.count)}</div>
                        </div>
                        <div>
                          <div className="text-muted">Exited</div>
                          <div className="font-semibold text-ink">{pct(exits, b.count)}</div>
                        </div>
                        <div>
                          <div className="text-muted">AI</div>
                          <div className="font-semibold text-ink">{pct(b.ai, b.count)}</div>
                        </div>
                      </div>
                      <div className="mt-3 truncate border-t border-line pt-2.5 text-[11.5px] text-muted">
                        Mostly {b.topIndustries.map((d) => d.label).join(", ")}
                      </div>
                    </Link>
                  </li>
                );
              })}
            </ul>
          </section>
        ))}
      </div>
    </Page>
  );
}
