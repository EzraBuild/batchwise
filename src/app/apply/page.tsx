import type { Metadata } from "next";
import { ArrowDown, ArrowUpRight, BellRing } from "lucide-react";
import { ApplyCountdown, ApplyPhaseLabel, CycleStateBadge, LocalDeadline } from "@/components/apply/apply-status";
import { PrepChecklist } from "@/components/apply/prep-checklist";
import { BarList } from "@/components/charts/bar-list";
import { Card, CardHeader, Chip, Page } from "@/components/ui/primitives";
import {
  APPLY_URL,
  REMINDER_URL,
  YC_APPLY_PAGE,
  batchRange,
  currentCycle,
  deadlineDay,
  deadlineTime,
  formatDay,
  getCycles,
  roughDeadline,
  type Cycle,
  type Season,
} from "@/lib/apply";
import { AI_TAGS } from "@/lib/constants";
import { getBatches, getCompanies } from "@/lib/data";
import { exploreHref } from "@/lib/filters";
import { batchShort, cn, num, pct } from "@/lib/format";
import { countBy, top } from "@/lib/stats";

export const metadata: Metadata = {
  title: "Apply to YC",
  description:
    "Every Y Combinator application deadline, when the next one opens, what the application asks for, and a checklist to get ready.",
};

const SOURCE_LABEL: Record<Cycle["source"], string> = { yc: "YC", reported: "Reported", estimate: "Estimate" };

function KeyDate({ label, children }: { label: string; children: React.ReactNode }) {
  return (
    <div className="flex flex-col gap-0.5 border-t border-line py-3 first:border-t-0 sm:flex-row sm:gap-4">
      <dt className="w-32 shrink-0 text-[13px] text-muted">{label}</dt>
      <dd className="min-w-0 text-[14px] text-ink">{children}</dd>
    </div>
  );
}

function SeasonPattern({ cycles }: { cycles: Cycle[] }) {
  const seasons: Season[] = ["Winter", "Spring", "Summer", "Fall"];
  return (
    <div className="grid grid-cols-2 gap-2 sm:gap-3 lg:grid-cols-4">
      {seasons.map((s) => {
        const latest = cycles.find((c) => c.season === s && c.source !== "estimate");
        return (
          <div key={s} className="rounded-xl bg-raised p-4 shadow-[inset_0_0_0_1px_var(--line)]">
            <div className="text-[13px] font-semibold text-ink">{s} batch</div>
            <div className="mt-0.5 text-[12.5px] text-muted">{latest?.months}</div>
            <div className="mt-3 text-[12px] text-muted">Deadline usually</div>
            <div className="text-[15px] font-semibold tracking-[-0.01em] text-ink">
              {latest ? roughDeadline(latest).replace(/ \d{4}$/, "") : "—"}
            </div>
          </div>
        );
      })}
    </div>
  );
}

function CycleTable({ cycles, current }: { cycles: Cycle[]; current: string }) {
  return (
    <div className="-mx-5 overflow-x-auto px-5 sm:-mx-6 sm:px-6">
      <table className="w-full min-w-[640px] border-separate border-spacing-0 text-left text-[13.5px]">
        <thead>
          <tr className="text-[12px] text-muted">
            <th className="pb-2 font-medium">Batch</th>
            <th className="pb-2 font-medium">On-time deadline</th>
            <th className="pb-2 font-medium">Decisions by</th>
            <th className="pb-2 font-medium">Batch runs</th>
            <th className="pb-2 font-medium">Status</th>
            <th className="pb-2 text-right font-medium">Source</th>
          </tr>
        </thead>
        <tbody>
          {cycles.map((c) => {
            const est = c.source === "estimate";
            const isCurrent = c.batch === current;
            const td = cn("border-t border-line py-3 pr-4 align-middle", isCurrent && "bg-raised first:rounded-l-xl last:rounded-r-xl");
            return (
              <tr key={c.batch} className={cn(est && "text-ink-2")} aria-current={isCurrent ? "true" : undefined}>
                <td className={cn(td, isCurrent && "pl-3")}>
                  <span className="font-medium text-ink">{c.batch}</span>
                  <span className="ml-2 text-[12px] text-muted">{c.short}</span>
                </td>
                <td className={td}>
                  {est ? (
                    <span>~ {roughDeadline(c)}</span>
                  ) : (
                    <>
                      {deadlineDay(c)}
                      <span className="ml-1.5 text-[12px] text-muted">{deadlineTime(c)}</span>
                    </>
                  )}
                </td>
                <td className={td}>{c.decisionsBy ? formatDay(c.decisionsBy) : <span className="text-muted">—</span>}</td>
                <td className={td}>{c.months.replace(" – ", "–")}</td>
                <td className={td}>
                  <CycleStateBadge cycle={c} />
                </td>
                <td className={cn(td, "pr-3 text-right text-[12px] text-muted")}>
                  {c.sourceUrl ? (
                    <a href={c.sourceUrl} target="_blank" rel="noopener noreferrer" className="hover:text-ink hover:underline">
                      {SOURCE_LABEL[c.source]}
                    </a>
                  ) : (
                    SOURCE_LABEL[c.source]
                  )}
                </td>
              </tr>
            );
          })}
        </tbody>
      </table>
    </div>
  );
}

const STEPS = [
  {
    title: "Apply online",
    body: "One form for the whole team, plus a one-minute founder video. It's free, and you send one application per batch.",
  },
  {
    title: "Interview",
    body: "If the application looks promising, YC invites you to a 10-minute video call with two or three partners. Every founder joins.",
  },
  {
    title: "Decision",
    body: "Usually by email within a day of the interview. If the answer is no, YC tells you why.",
  },
  {
    title: "Funding and the batch",
    body: "YC invests as soon as you're accepted. Then three months in person in San Francisco, ending with Demo Day.",
  },
];

const FAQ = [
  {
    q: "Is it too early to apply with just an idea?",
    a: "No. YC says about 40% of the companies it funds each batch are just an idea, and most have no revenue. It recommends applying once you have a team and an idea you're excited about.",
  },
  {
    q: "Can a solo founder get in?",
    a: "Yes, YC regularly accepts solo founders, though it says you're more likely to succeed with a co-founder. YC Co-Founder Matching is free if you're looking for one.",
  },
  {
    q: "I applied before and didn't get in. Should I try again?",
    a: "Yes. YC says about half the companies in a typical batch applied more than once. Progress since your last application is a strong signal.",
  },
  {
    q: "We're not based in the US. Do we need to incorporate or get visas first?",
    a: "No. If you're accepted, YC helps with incorporation (it invests in US, Canadian, Cayman and Singapore companies) and connects you with immigration lawyers.",
  },
  {
    q: "I missed the deadline. Apply late or wait?",
    a: "If you're ready, apply now. YC funds many late applicants every batch. There's no promised reply date, but most hear back within a month.",
  },
  {
    q: "I'm a student. Can I apply now for a later batch?",
    a: "Yes, through Early Decision: pick a later batch on the application. If you're accepted, YC funds you right away and holds your spot until you graduate.",
  },
  {
    q: "Do I need to know someone at YC?",
    a: "No. YC considers every application on its own and doesn't rely on introductions.",
  },
];

function FundingNow() {
  const batches = getBatches()
    .filter((b) => b.count >= 50)
    .slice(0, 4);
  const names = new Set(batches.map((b) => b.batch));
  const list = getCompanies().filter((c) => names.has(c.batch));
  const ai = list.filter((c) => c.tags.some((t) => AI_TAGS.has(t))).length;
  const abroad = list.filter((c) => c.country && c.country !== "United States").length;
  const industries = top(countBy(list, (c) => c.industry), 6, ["Unspecified"]).map((d) => ({
    ...d,
    note: pct(d.value, list.length),
    href: exploreHref({ batch: [...names], industry: [d.label] }),
  }));

  return (
    <Card>
      <CardHeader
        title="What YC is funding right now"
        subtitle={`The last ${batches.length} batches in this directory: ${batches.map((b) => batchShort(b.batch)).join(", ")}`}
      />
      <div className="grid gap-6 lg:grid-cols-[minmax(0,1fr)_minmax(0,1.4fr)]">
        <div className="grid grid-cols-3 gap-2 self-start sm:gap-3">
          {[
            { label: "Companies", value: num(list.length) },
            { label: "Building with AI", value: pct(ai, list.length) },
            { label: "Based outside the US", value: pct(abroad, list.length) },
          ].map((s) => (
            <div key={s.label} className="rounded-xl bg-raised p-3 shadow-[inset_0_0_0_1px_var(--line)] sm:p-4">
              <div className="text-[12px] leading-tight text-muted">{s.label}</div>
              <div className="mt-1.5 text-[22px] leading-none font-semibold tracking-[-0.02em] text-ink">{s.value}</div>
            </div>
          ))}
          <div className="col-span-3 mt-1 flex flex-wrap gap-1.5">
            {batches.map((b) => (
              <Chip key={b.batch} href={`/batches/${b.slug}`}>
                {b.batch} · {num(b.count)}
              </Chip>
            ))}
          </div>
        </div>
        <div>
          <div className="mb-2 text-[12.5px] text-muted">Top industries</div>
          <BarList items={industries} />
        </div>
      </div>
    </Card>
  );
}

export default function ApplyPage() {
  const cycles = getCycles();
  const cycle = currentCycle();

  return (
    <Page className="max-w-[1080px]">
      <section className="grid gap-6 pb-8 lg:grid-cols-[minmax(0,1fr)_minmax(0,1fr)] lg:items-start lg:gap-10">
        <div>
          <div className="text-[13px] font-medium">
            <ApplyPhaseLabel />
          </div>
          <h1 className="mt-3 text-[34px] leading-[1.08] font-semibold tracking-[-0.03em] text-ink sm:text-[44px]">Apply to YC</h1>
          <p className="mt-3 max-w-[520px] text-[15.5px] leading-relaxed text-ink-2">
            When applications open, when they close, and what YC asks for, with a checklist to get you ready. Dates come from
            YC&apos;s own site and are checked every day.
          </p>
          <div className="mt-6 flex flex-wrap gap-2">
            <a
              href={APPLY_URL}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex h-10 items-center gap-2 rounded-lg bg-brand px-4 text-[14px] font-medium text-white transition-colors hover:bg-brand-strong"
            >
              Apply on ycombinator.com <ArrowUpRight className="size-4" />
            </a>
            <a
              href="#checklist"
              className="inline-flex h-10 items-center gap-2 rounded-lg bg-raised px-4 text-[14px] font-medium text-ink shadow-[inset_0_0_0_1px_var(--line)] hover:shadow-[inset_0_0_0_1px_var(--line-strong)]"
            >
              Get ready <ArrowDown className="size-4" />
            </a>
            <a
              href={REMINDER_URL}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex h-10 items-center gap-2 rounded-lg px-3 text-[14px] font-medium text-ink-2 hover:bg-card hover:text-ink"
            >
              <BellRing className="size-4" /> Deadline reminders
            </a>
          </div>
        </div>

        <Card className="bg-brand-soft/60">
          <div className="mb-4 flex items-baseline justify-between gap-3">
            <h2 className="text-[17px] font-semibold tracking-[-0.01em] text-ink">{cycle.batch}</h2>
            <span className="text-[12.5px] text-ink-2">{batchRange(cycle)} · San Francisco</span>
          </div>
          <ApplyCountdown />
          <dl className="mt-4">
            <KeyDate label="On-time deadline">
              {deadlineDay(cycle)} · {deadlineTime(cycle)}
              <span className="mt-0.5 block text-[12.5px]">
                <LocalDeadline deadline={cycle.deadline} />
              </span>
            </KeyDate>
            {cycle.interviews && <KeyDate label="Interviews">{cycle.interviews}, by video call</KeyDate>}
            {cycle.decisionsBy && <KeyDate label="Decisions by">{formatDay(cycle.decisionsBy)}, for on-time applicants</KeyDate>}
            <KeyDate label="The batch">{batchRange(cycle)}, in person</KeyDate>
          </dl>
        </Card>
      </section>

      <div className="flex flex-col gap-4">
        <Card>
          <CardHeader
            title="When applications open"
            subtitle="YC runs four batches a year and accepts applications all year round. Each batch has an on-time deadline about two months before it starts; after that, YC still reads late applications."
          />
          <SeasonPattern cycles={cycles} />
          <div className="mt-6">
            <CycleTable cycles={cycles} current={cycle.batch} />
          </div>
          <p className="mt-4 text-[12.5px] leading-relaxed text-muted">
            Deadlines are 8pm Pacific. &ldquo;YC&rdquo; dates come from{" "}
            <a href={YC_APPLY_PAGE} target="_blank" rel="noopener noreferrer" className="font-medium text-brand hover:underline">
              ycombinator.com/apply
            </a>{" "}
            or YC&apos;s blog. &ldquo;Reported&rdquo; dates come from press and founder guides. Estimates follow the same season a year
            earlier and get replaced as soon as YC posts the real date.
          </p>
        </Card>

        <Card>
          <div id="checklist" className="scroll-mt-24" />
          <CardHeader
            title="What you'll need"
            subtitle="Everything the application asks for, in the order the form asks it. Tick things off as you go; your progress stays in this browser."
          />
          <PrepChecklist />
        </Card>

        <div className="grid gap-4 lg:grid-cols-[minmax(0,1.3fr)_minmax(0,1fr)]">
          <Card>
            <CardHeader title="How it works" subtitle="From application to Demo Day" />
            <ol className="grid gap-3 sm:grid-cols-2">
              {STEPS.map((s, i) => (
                <li key={s.title} className="rounded-xl bg-raised p-4 shadow-[inset_0_0_0_1px_var(--line)]">
                  <span className="flex size-6 items-center justify-center rounded-full bg-brand-soft text-[12px] font-semibold text-brand-strong">
                    {i + 1}
                  </span>
                  <div className="mt-3 text-[14px] font-semibold text-ink">{s.title}</div>
                  <p className="mt-1 text-[13px] leading-relaxed text-ink-2">{s.body}</p>
                </li>
              ))}
            </ol>
          </Card>

          <Card>
            <CardHeader title="The deal" subtitle="The same terms for every company YC accepts" />
            <div className="text-[40px] leading-none font-semibold tracking-[-0.03em] text-ink">$500K</div>
            <dl className="mt-5">
              <KeyDate label="$125K">For 7% of the company, on a post-money SAFE</KeyDate>
              <KeyDate label="$375K">On an uncapped MFN SAFE, which converts on the best terms you later give other SAFE investors</KeyDate>
              <KeyDate label="Fees">None</KeyDate>
              <KeyDate label="Perks">$12M+ in credits and deals from partners like OpenAI, Anthropic, AWS and Stripe</KeyDate>
            </dl>
            <a
              href="https://www.ycombinator.com/deal"
              target="_blank"
              rel="noopener noreferrer"
              className="mt-4 inline-flex items-center gap-1 text-[13px] font-medium text-brand hover:underline"
            >
              YC&apos;s standard deal <ArrowUpRight className="size-3.5" />
            </a>
          </Card>
        </div>

        <FundingNow />

        <Card>
          <CardHeader title="Good to know" subtitle="Short answers, based on YC's FAQ" />
          <div className="divide-y divide-line">
            {FAQ.map((f) => (
              <details key={f.q} className="group py-1">
                <summary className="flex cursor-pointer list-none items-center justify-between gap-4 rounded-lg py-3 text-[14px] font-medium text-ink [&::-webkit-details-marker]:hidden">
                  {f.q}
                  <span aria-hidden className="text-[18px] leading-none text-muted transition-transform group-open:rotate-45">
                    +
                  </span>
                </summary>
                <p className="pb-4 text-[14px] leading-relaxed text-ink-2">{f.a}</p>
              </details>
            ))}
          </div>
          <a
            href="https://www.ycombinator.com/faq"
            target="_blank"
            rel="noopener noreferrer"
            className="mt-3 inline-flex items-center gap-1 text-[13px] font-medium text-brand hover:underline"
          >
            YC&apos;s full FAQ <ArrowUpRight className="size-3.5" />
          </a>
        </Card>

        <p className="px-1 text-[12.5px] leading-relaxed text-muted">
          Batchwise isn&apos;t affiliated with Y Combinator. YC&apos;s{" "}
          <a href={YC_APPLY_PAGE} target="_blank" rel="noopener noreferrer" className="font-medium text-ink-2 hover:text-ink">
            apply page
          </a>{" "}
          is always the final word on dates and terms.
        </p>
      </div>
    </Page>
  );
}
