import { Page } from "./primitives";

/** Instant fallback for detail pages while their content streams in. */
export function DetailSkeleton({ logo = false }: { logo?: boolean }) {
  const block = "animate-shimmer rounded-2xl bg-card";
  return (
    <Page>
      <div className="animate-shimmer h-4 w-48 rounded bg-card" />
      <div className="mt-5 mb-7 flex items-center gap-5">
        {logo && <div className="animate-shimmer size-16 rounded-2xl bg-card" />}
        <div className="flex-1">
          <div className="animate-shimmer h-8 w-64 rounded-lg bg-card" />
          <div className="animate-shimmer mt-3 h-4 w-96 max-w-full rounded bg-card" />
        </div>
      </div>
      <div className="grid grid-cols-1 gap-4 lg:grid-cols-3">
        <div className={`${block} h-[320px] lg:col-span-2`} />
        <div className={`${block} h-[320px]`} />
        <div className={`${block} h-[260px] lg:col-span-2`} />
        <div className={`${block} h-[260px]`} />
      </div>
    </Page>
  );
}
