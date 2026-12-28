import { Suspense } from "react";
import { runQuery } from "@/components/explorer/engine";
import { Explorer, ExplorerFallback } from "@/components/explorer/explorer";
import { getBatches, getCompanies, getDataset, toLite } from "@/lib/data";
import { EMPTY_FILTERS } from "@/lib/filters";
import { formatDate, num } from "@/lib/format";

export default function HomePage() {
  const all = getCompanies();
  const batches = getBatches();
  const { updatedAt } = getDataset();
  // The newest batch that has actually started (the directory lists a few early admits for future ones).
  const latestBatch = (batches.find((b) => b.count >= 50) ?? batches[0]).batch;
  // First page of cards, server-rendered so the grid shows before the full index loads.
  const initial = runQuery(all.map(toLite), EMPTY_FILTERS).results.slice(0, 48);
  // AI search needs a server, and this site is static (GitHub Pages), so it stays off.
  const props = { initial, total: all.length, latestBatch, aiEnabled: false };

  return (
    <div className="relative">
      <div
        aria-hidden
        className="pointer-events-none absolute inset-x-0 top-0 h-[420px] bg-[radial-gradient(55%_60%_at_50%_0%,rgb(18_153_106/0.13),transparent_72%)]"
      />
      <div className="relative mx-auto w-full max-w-[1280px] px-4 pb-16 sm:px-6 lg:px-8">
        <section className="mx-auto max-w-[760px] pt-14 pb-9 text-center sm:pt-20">
          <span className="inline-flex items-center gap-2 rounded-full bg-raised px-3 py-1 text-[12.5px] font-medium text-ink-2 shadow-[inset_0_0_0_1px_var(--line)]">
            <span className="size-1.5 rounded-full bg-brand" />
            {num(all.length)} startups · synced {formatDate(updatedAt)}
          </span>
          <h1 className="mt-5 text-[38px] leading-[1.05] font-semibold tracking-[-0.035em] text-ink sm:text-[56px]">
            Every YC startup,
            <br className="hidden sm:block" /> in one place
          </h1>
          <p className="mx-auto mt-4 max-w-[560px] text-[15.5px] leading-relaxed text-ink-2 sm:text-[17px]">
            Search {num(all.length)} companies from {batches.length} batches since 2005. Filter by batch, industry, country, team size and
            more.
          </p>
        </section>

        <Suspense fallback={<ExplorerFallback {...props} />}>
          <Explorer {...props} />
        </Suspense>
      </div>
    </div>
  );
}
