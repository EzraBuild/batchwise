import { connection } from "next/server";
import { ArrowUpRight, Send } from "lucide-react";
import { Card, CardHeader } from "@/components/ui/primitives";
import { doorknockLink } from "@/lib/doorknock";
import { cn, jobsUrl } from "@/lib/format";
import { getCompanyJobs, type YcJob } from "@/lib/jobs";
import type { Company } from "@/lib/types";

function Pill({ children, tone = "default" }: { children: React.ReactNode; tone?: "default" | "brand" }) {
  return (
    <span
      className={cn(
        "inline-flex h-6 items-center rounded-full px-2.5 text-[12px] font-medium whitespace-nowrap",
        tone === "brand" ? "bg-brand-soft text-brand-strong" : "bg-raised text-ink-2 shadow-[inset_0_0_0_1px_var(--line)]",
      )}
    >
      {children}
    </span>
  );
}

function Role({ job, sendHref }: { job: YcJob; sendHref: string }) {
  const remote = !!job.location && /remote/i.test(job.location);
  const sponsors = !!job.visa && /sponsor/i.test(job.visa) && !/not|no /i.test(job.visa);
  return (
    <li className="flex flex-col gap-3 py-4 first:pt-0 last:pb-0 sm:flex-row sm:items-start sm:justify-between sm:gap-6">
      <div className="min-w-0">
        <a
          href={job.url}
          target="_blank"
          rel="noopener noreferrer"
          className="text-[15px] font-semibold text-ink hover:underline"
        >
          {job.title}
        </a>
        <p className="mt-0.5 text-[13px] text-ink-2">{[job.location, job.type, job.role].filter(Boolean).join(" · ")}</p>
        <div className="mt-2 flex flex-wrap gap-1.5">
          {remote && <Pill tone="brand">Remote</Pill>}
          {job.salary && <Pill>{job.salary}</Pill>}
          {job.equity && <Pill>{job.equity} equity</Pill>}
          {job.experience && <Pill>{job.experience}</Pill>}
          {job.visa && <Pill tone={sponsors ? "brand" : "default"}>{job.visa}</Pill>}
        </div>
        {job.skills.length > 0 && <p className="mt-2 text-[12.5px] text-muted">{job.skills.slice(0, 8).join(" · ")}</p>}
        {job.postedAgo && (
          <p className="mt-1 text-[12px] text-muted">
            Posted {job.postedAgo} ago{job.activeAgo && ` · last active ${job.activeAgo} ago`}
          </p>
        )}
      </div>
      <div className="flex shrink-0 flex-wrap gap-2">
        <a
          href={job.url}
          target="_blank"
          rel="noopener noreferrer"
          className="inline-flex h-9 items-center gap-1.5 rounded-lg bg-raised px-3 text-[13px] font-medium text-ink shadow-[inset_0_0_0_1px_var(--line)] hover:shadow-[inset_0_0_0_1px_var(--line-strong)]"
        >
          Apply on YC <ArrowUpRight className="size-3.5" />
        </a>
        <a
          href={sendHref}
          target="_blank"
          rel="noopener noreferrer"
          title="Opens Doorknock's Add a post page with this role filled in"
          className="inline-flex h-9 items-center gap-1.5 rounded-lg bg-ink px-3 text-[13px] font-medium text-white hover:bg-ink-2"
        >
          <Send className="size-3.5" /> Send to Doorknock
        </a>
      </div>
    </li>
  );
}

/** Read at request time (never during the build), then cached for a few hours. */
export async function OpenRoles({ c }: { c: Company }) {
  await connection();
  const data = await getCompanyJobs(c.slug);
  const board = jobsUrl(c.slug);
  const allLink = (
    <a href={board} target="_blank" rel="noopener noreferrer" className="inline-flex items-center gap-1 text-[13px] font-medium text-brand hover:underline">
      All on YC <ArrowUpRight className="size-3.5" />
    </a>
  );

  if (!data || data.jobs.length === 0) {
    return (
      <Card>
        <CardHeader title="Open roles" action={allLink} />
        <p className="text-[14px] text-ink-2">
          {data ? `${c.name} has no roles on YC's job board right now.` : "YC's job board couldn't be reached just now. The roles are still there on YC."}
        </p>
      </Card>
    );
  }

  const extra = { founders: data.founders, website: data.website ?? c.website };
  return (
    <Card>
      <CardHeader
        title={`Open roles · ${data.total}`}
        subtitle="From YC's job board. Apply there, or send a role to Doorknock to score it against your CV and draft outreach."
        action={allLink}
      />
      <ul className="divide-y divide-line">
        {data.jobs.map((job) => (
          <Role key={job.id} job={job} sendHref={doorknockLink(job, c, extra)} />
        ))}
      </ul>
      {data.total > data.jobs.length && (
        <p className="mt-4 text-[13px] text-ink-2">
          {data.total - data.jobs.length} more on{" "}
          <a href={board} target="_blank" rel="noopener noreferrer" className="font-medium text-brand hover:underline">
            YC&apos;s job board
          </a>
          .
        </p>
      )}
      <p className="mt-4 border-t border-line pt-3 text-[12px] text-muted">
        Send to Doorknock opens its Add a post page with the role filled in. Nothing is added until you press Add and draft.
      </p>
    </Card>
  );
}

export function OpenRolesSkeleton() {
  return (
    <Card>
      <div className="animate-shimmer h-4 w-32 rounded bg-card-hover" />
      <div className="mt-5 flex flex-col gap-4">
        {[0, 1].map((i) => (
          <div key={i} className="flex flex-col gap-2">
            <div className="animate-shimmer h-4 w-56 rounded bg-card-hover" />
            <div className="animate-shimmer h-3 w-72 rounded bg-card-hover" />
            <div className="animate-shimmer h-6 w-64 rounded-full bg-card-hover" />
          </div>
        ))}
      </div>
    </Card>
  );
}
