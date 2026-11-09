import type { Metadata } from "next";
import { Suspense } from "react";
import { SavedView } from "@/components/lists/saved-view";
import { Page } from "@/components/ui/primitives";

export const metadata: Metadata = {
  title: "Saved companies",
  description: "Your bookmarked YC companies, stored in this browser and shareable as a link.",
};

export default function SavedPage() {
  return (
    <Page>
      <Suspense fallback={<div className="animate-shimmer h-40 rounded-2xl bg-card" />}>
        <SavedView />
      </Suspense>
    </Page>
  );
}
