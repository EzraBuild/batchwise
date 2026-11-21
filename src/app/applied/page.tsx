import type { Metadata } from "next";
import { AppliedView } from "@/components/lists/applied-view";
import { Page } from "@/components/ui/primitives";

export const metadata: Metadata = {
  title: "Applied",
  description: "The YC companies you've applied to, with the date you applied. Stored in this browser.",
  robots: { index: false },
};

export default function AppliedPage() {
  return (
    <Page>
      <AppliedView />
    </Page>
  );
}
