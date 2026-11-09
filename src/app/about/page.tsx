import type { Metadata } from "next";
import { Card, CardHeader, Page, PageHeader } from "@/components/ui/primitives";
import { AI_TAGS } from "@/lib/constants";
import { getDataset } from "@/lib/data";
import { formatDate, num } from "@/lib/format";
import { trendEndYear } from "@/lib/stats";

export const metadata: Metadata = {
  title: "About the data",
  description: "Where Batchwise's data comes from and how the numbers are calculated.",
};

function Section({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <Card>
      <CardHeader title={title} />
      <div className="space-y-3 text-[14px] leading-[1.7] text-ink-2 [&_a]:font-medium [&_a]:text-brand [&_a:hover]:underline [&_code]:rounded [&_code]:bg-raised [&_code]:px-1 [&_code]:py-0.5 [&_code]:text-[12.5px]">
        {children}
      </div>
    </Card>
  );
}

export default function AboutPage() {
  const { updatedAt, companies, source } = getDataset();
  const end = trendEndYear(companies);
  return (
    <Page className="max-w-[880px]">
      <PageHeader
        title="About the data"
        description="Batchwise is an independent explorer for Y Combinator's public company directory. It is not affiliated with or endorsed by Y Combinator."
      />
      <div className="flex flex-col gap-4">
        <Section title="Source">
          <p>
            Company data comes from YC&apos;s public directory at{" "}
            <a href="https://www.ycombinator.com/companies" target="_blank" rel="noopener noreferrer">
              ycombinator.com/companies
            </a>
            , via the open-source mirror{" "}
            <a href="https://github.com/yc-oss/api" target="_blank" rel="noopener noreferrer">
              yc-oss/api
            </a>{" "}
            (<code>{source.replace("https://", "")}</code>), which refreshes daily.
          </p>
          <p>
            This snapshot has <strong className="text-ink">{num(companies.length)} companies</strong> and was synced on{" "}
            <strong className="text-ink">{formatDate(updatedAt)}</strong>. Run <code>pnpm sync</code> to pull a fresh copy.
          </p>
        </Section>
        <Section title="How the numbers work">
          <p>
            <strong className="text-ink">Status</strong> is what YC reports today: Active, Acquired, Public, or Inactive (shut down).
            &ldquo;Exited&rdquo; means Acquired or Public. Older cohorts have had more time to exit or to fail, so compare outcomes
            between cohorts of similar age.
          </p>
          <p>
            <strong className="text-ink">Team size</strong> is the current headcount the company reports, not its size at Demo Day.
          </p>
          <p>
            <strong className="text-ink">Building with AI</strong> means the company carries at least one of these tags:{" "}
            {[...AI_TAGS].join(", ")}. Tags are chosen by the companies themselves, and older companies tend to have fewer of them.
          </p>
          <p>
            <strong className="text-ink">Country and city</strong> come from the first headquarters location listed. When no location is
            listed, the country falls back to YC&apos;s region tags.
          </p>
          <p>
            <strong className="text-ink">Trend charts stop at {end}</strong>. The directory already lists a few companies from batches
            that haven&apos;t started yet, and plotting them would look like a sudden collapse at the end of every line.
          </p>
        </Section>
        <Section title="Corrections">
          <p>
            Company details are maintained by YC and the founders. If something looks wrong, the YC profile linked on each company page
            is the source of truth.
          </p>
        </Section>
      </div>
    </Page>
  );
}
