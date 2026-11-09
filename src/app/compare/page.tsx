import type { Metadata } from "next";
import { Suspense } from "react";
import { CompareView } from "@/components/lists/compare-view";
import { Page } from "@/components/ui/primitives";

export const metadata: Metadata = {
  title: "Compare companies",
  description: "Compare up to four Y Combinator companies side by side: batch, status, team size, industry, location and tags.",
};

export default function ComparePage() {
  return (
    <Page>
      <Suspense fallback={<div className="animate-shimmer h-[420px] rounded-2xl bg-card" />}>
        <CompareView />
      </Suspense>
    </Page>
  );
}
