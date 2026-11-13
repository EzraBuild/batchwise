"use client";

import Link from "next/link";
import {
  currentCycle,
  cycleState,
  daysSince,
  deadlineDay,
  phaseAt,
  roughDeadline,
  splitDuration,
  timeLeft,
  type Cycle,
  type Phase,
} from "@/lib/apply";
import { cn } from "@/lib/format";
import { useNow } from "@/lib/use-now";

function Dot({ tone, pulse }: { tone: "brand" | "accent" | "muted"; pulse?: boolean }) {
  const color = tone === "brand" ? "bg-brand" : tone === "accent" ? "bg-accent" : "bg-muted";
  return (
    <span aria-hidden className="relative flex size-2 shrink-0">
      {pulse && <span className={cn("absolute inset-0 animate-ping rounded-full opacity-60 motion-reduce:hidden", color)} />}
      <span className={cn("relative size-2 rounded-full", color)} />
    </span>
  );
}

function phaseSummary(p: Phase) {
  if (p.kind === "open") return `${p.cycle.batch} applications open · ${timeLeft(p.msLeft).toLowerCase()}`;
  if (p.kind === "late") return `${p.cycle.batch} deadline passed · late applications still open`;
  return "Applications open for the next batch";
}

/** Top-bar entry to /apply, with a live status dot. */
export function ApplyNavPill() {
  const now = useNow(60_000);
  const phase = now === null ? null : phaseAt(now);
  const status = phase?.kind === "open" ? timeLeft(phase.msLeft) : phase?.kind === "late" ? "Late apps open" : null;
  return (
    <Link
      href="/apply"
      title={phase ? phaseSummary(phase) : "Apply to YC: dates and checklist"}
      className="flex h-8 items-center gap-2 rounded-full bg-brand-soft px-3 text-[12.5px] font-semibold text-brand-strong transition-colors hover:bg-[#c4e5d4]"
    >
      <Dot tone={phase?.kind === "late" ? "accent" : "brand"} pulse={phase?.kind === "open"} />
      <span className="sm:hidden">Apply</span>
      <span className="hidden sm:inline">Apply to YC</span>
      {status && <span className="hidden font-medium text-brand-strong/80 xl:inline">· {status}</span>}
    </Link>
  );
}

function Tile({ value, label }: { value: string; label: string }) {
  return (
    <div className="flex min-w-0 flex-col items-center rounded-xl bg-raised px-2 py-3 shadow-[inset_0_0_0_1px_var(--line)] sm:py-4">
      <span className="tabular text-[28px] leading-none font-semibold tracking-[-0.02em] text-ink sm:text-[38px]">{value}</span>
      <span className="mt-1.5 text-[11.5px] font-medium tracking-wide text-muted uppercase">{label}</span>
    </div>
  );
}

/** The big status block at the top of /apply. Ticks every second while open. */
export function ApplyCountdown() {
  const now = useNow(1000);
  const cycle = currentCycle();

  if (now === null) {
    return (
      <div aria-hidden className="grid grid-cols-4 gap-2 sm:gap-3">
        {["Days", "Hours", "Min", "Sec"].map((l) => (
          <Tile key={l} value="–" label={l} />
        ))}
      </div>
    );
  }

  const phase = phaseAt(now);
  if (phase.kind === "open") {
    const { days, hours, minutes, seconds } = splitDuration(phase.msLeft);
    const pad = (n: number) => String(n).padStart(2, "0");
    return (
      <div>
        <p className="sr-only">
          {timeLeft(phase.msLeft)} until the {cycle.batch} on-time deadline.
        </p>
        <div aria-hidden className="grid grid-cols-4 gap-2 sm:gap-3">
          <Tile value={String(days)} label={days === 1 ? "Day" : "Days"} />
          <Tile value={pad(hours)} label="Hours" />
          <Tile value={pad(minutes)} label="Min" />
          <Tile value={pad(seconds)} label="Sec" />
        </div>
      </div>
    );
  }

  const next = phase.next;
  const ago = daysSince(cycle.deadline, now);
  return (
    <div className="rounded-xl bg-raised p-4 text-[14px] leading-relaxed text-ink-2 shadow-[inset_0_0_0_1px_var(--line)] sm:p-5">
      {phase.kind === "late" ? (
        <p>
          The on-time deadline was <strong className="text-ink">{deadlineDay(cycle)}</strong>
          {ago > 0 && ` (${ago} day${ago === 1 ? "" : "s"} ago)`}. YC still reads late applications for {cycle.batch}, but can&apos;t
          promise a reply date. Most late applicants hear back within a month.
        </p>
      ) : (
        <p>
          {cycle.batch} has started. YC accepts applications all year, so you can apply now for the next batch.
        </p>
      )}
      {next && (
        <p className="mt-2">
          Next up: <strong className="text-ink">{next.batch}</strong>, deadline{" "}
          {next.source === "estimate" ? `around ${roughDeadline(next)} (estimated)` : deadlineDay(next)}.
        </p>
      )}
    </div>
  );
}

/** "Open now" / "Late apps open" / "Upcoming" / "Closed" for a row in the cycle table. */
export function CycleStateBadge({ cycle }: { cycle: Cycle }) {
  const now = useNow(60_000);
  const base = "inline-flex h-6 items-center gap-1.5 rounded-full px-2.5 text-xs font-medium whitespace-nowrap";
  if (now === null) {
    return cycle.source === "estimate" ? (
      <span className={cn(base, "bg-raised text-muted shadow-[inset_0_0_0_1px_var(--line)]")}>Estimated</span>
    ) : (
      <span className={cn(base, "invisible")}>Closed</span>
    );
  }
  const state = cycleState(cycle, now);
  if (state === "open")
    return (
      <span className={cn(base, "bg-brand-soft text-brand-strong")}>
        <Dot tone="brand" pulse /> Open now
      </span>
    );
  if (state === "late")
    return (
      <span className={cn(base, "bg-accent-soft text-ink")}>
        <Dot tone="accent" /> Late apps open
      </span>
    );
  if (state === "upcoming")
    return (
      <span className={cn(base, "bg-raised text-ink-2 shadow-[inset_0_0_0_1px_var(--line)]")}>
        {cycle.source === "estimate" ? "Estimated" : "Upcoming"}
      </span>
    );
  return <span className={cn(base, "text-muted")}>Closed</span>;
}

/** The status line above the hero title on /apply. */
export function ApplyPhaseLabel() {
  const now = useNow(60_000);
  const cycle = currentCycle();
  if (now === null) return <span className="text-ink-2">{cycle.batch} applications</span>;
  const phase = phaseAt(now);
  if (phase.kind === "open")
    return (
      <span className="flex items-center gap-2 text-brand-strong">
        <Dot tone="brand" pulse /> Applications open · {timeLeft(phase.msLeft).toLowerCase()}
      </span>
    );
  if (phase.kind === "late")
    return (
      <span className="flex items-center gap-2 text-ink">
        <Dot tone="accent" /> Deadline passed · late applications open
      </span>
    );
  return (
    <span className="flex items-center gap-2 text-brand-strong">
      <Dot tone="brand" /> Applications open for the next batch
    </span>
  );
}

/** The deadline converted to the visitor's own time zone (client only). */
export function LocalDeadline({ deadline }: { deadline: string }) {
  const now = useNow(60_000);
  if (now === null) return null;
  const zone = Intl.DateTimeFormat().resolvedOptions().timeZone;
  if (zone === "America/Los_Angeles") return null;
  const local = new Date(deadline).toLocaleString("en-US", {
    weekday: "short",
    month: "short",
    day: "numeric",
    hour: "numeric",
    minute: "2-digit",
    timeZoneName: "short",
  });
  return <span className="text-muted">That&apos;s {local} where you are.</span>;
}
