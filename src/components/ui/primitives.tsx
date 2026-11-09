import Link from "next/link";
import { ArrowDownRight, ArrowUpRight, ChevronRight } from "lucide-react";
import { STATUS_COLOR, STATUS_HINT } from "@/lib/constants";
import { cn } from "@/lib/format";
import type { Status } from "@/lib/types";

export function Page({ children, className }: { children: React.ReactNode; className?: string }) {
  return <div className={cn("mx-auto w-full max-w-[1280px] px-4 py-8 sm:px-6 lg:px-8 lg:py-12", className)}>{children}</div>;
}

export function PageHeader({
  title,
  description,
  eyebrow,
  actions,
  children,
}: {
  title: React.ReactNode;
  description?: React.ReactNode;
  eyebrow?: React.ReactNode;
  actions?: React.ReactNode;
  children?: React.ReactNode;
}) {
  return (
    <header className="mb-7 flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
      <div className="min-w-0">
        {eyebrow && <div className="mb-2 text-[13px] text-muted">{eyebrow}</div>}
        <h1 className="text-[26px] leading-tight font-semibold tracking-[-0.02em] text-ink sm:text-[30px]">{title}</h1>
        {description && <p className="mt-2 max-w-2xl text-[14.5px] leading-relaxed text-ink-2">{description}</p>}
        {children}
      </div>
      {actions && <div className="flex shrink-0 items-center gap-2">{actions}</div>}
    </header>
  );
}

export function Breadcrumbs({ items }: { items: { label: string; href?: string }[] }) {
  return (
    <nav aria-label="Breadcrumb" className="flex flex-wrap items-center gap-1 text-[13px] text-muted">
      {items.map((it, i) => (
        <span key={i} className="flex items-center gap-1">
          {i > 0 && <ChevronRight className="size-3.5 opacity-60" />}
          {it.href ? (
            <Link href={it.href} className="hover:text-ink">
              {it.label}
            </Link>
          ) : (
            <span className="text-ink-2">{it.label}</span>
          )}
        </span>
      ))}
    </nav>
  );
}

export function Card({
  children,
  className,
  as: As = "section",
}: {
  children: React.ReactNode;
  className?: string;
  as?: "section" | "div" | "article";
}) {
  return <As className={cn("rounded-2xl bg-card p-5 sm:p-6", className)}>{children}</As>;
}

export function CardHeader({
  title,
  subtitle,
  action,
  className,
}: {
  title: React.ReactNode;
  subtitle?: React.ReactNode;
  action?: React.ReactNode;
  className?: string;
}) {
  return (
    <div className={cn("mb-5 flex items-start justify-between gap-3", className)}>
      <div className="min-w-0">
        <h2 className="text-[15px] font-semibold tracking-[-0.01em] text-ink">{title}</h2>
        {subtitle && <p className="mt-0.5 text-[12.5px] text-muted">{subtitle}</p>}
      </div>
      {action && <div className="shrink-0">{action}</div>}
    </div>
  );
}

export function CardFooterLink({ href, children }: { href: string; children: React.ReactNode }) {
  return (
    <Link
      href={href}
      className="mt-5 flex items-center justify-between border-t border-line pt-4 text-[13px] font-medium text-ink-2 transition-colors hover:text-ink"
    >
      {children}
      <ChevronRight className="size-4 text-muted" />
    </Link>
  );
}

export function StatusDot({ status, className }: { status: Status; className?: string }) {
  return (
    <span
      aria-hidden
      className={cn("inline-block size-2 shrink-0 rounded-full", className)}
      style={{ background: STATUS_COLOR[status] }}
    />
  );
}

export function StatusBadge({ status }: { status: Status }) {
  return (
    <span
      title={STATUS_HINT[status]}
      className="inline-flex h-6 items-center gap-1.5 rounded-full bg-raised px-2.5 text-xs font-medium text-ink-2 shadow-[inset_0_0_0_1px_var(--line)]"
    >
      <StatusDot status={status} />
      {status}
    </span>
  );
}

export function Chip({
  children,
  href,
  tone = "default",
  className,
}: {
  children: React.ReactNode;
  href?: string;
  tone?: "default" | "brand" | "accent";
  className?: string;
}) {
  const cls = cn(
    "inline-flex h-6 items-center gap-1 rounded-full px-2.5 text-xs font-medium whitespace-nowrap transition-colors",
    tone === "default" && "bg-raised text-ink-2 shadow-[inset_0_0_0_1px_var(--line)]",
    tone === "brand" && "bg-brand-soft text-brand-strong",
    tone === "accent" && "bg-accent-soft text-accent",
    href && tone === "default" && "hover:text-ink hover:shadow-[inset_0_0_0_1px_var(--line-strong)]",
    className,
  );
  return href ? (
    <Link href={href} className={cls}>
      {children}
    </Link>
  ) : (
    <span className={cls}>{children}</span>
  );
}

export function Delta({ value, suffix, goodWhenUp = true }: { value: number; suffix?: string; goodWhenUp?: boolean }) {
  const up = value >= 0;
  const good = up === goodWhenUp;
  const Icon = up ? ArrowUpRight : ArrowDownRight;
  return (
    <span className="inline-flex items-center gap-1 text-[12.5px] text-muted">
      <span className={cn("inline-flex items-center gap-0.5 font-medium", good ? "text-up" : "text-down")}>
        <Icon className="size-3.5" strokeWidth={2.2} />
        {up ? "+" : ""}
        {(value * 100).toFixed(0)}%
      </span>
      {suffix}
    </span>
  );
}

export function ButtonLink({
  href,
  children,
  variant = "secondary",
  external,
}: {
  href: string;
  children: React.ReactNode;
  variant?: "primary" | "secondary";
  external?: boolean;
}) {
  const cls = cn(
    "inline-flex h-9 items-center gap-2 rounded-lg px-3.5 text-[13px] font-medium transition-colors",
    variant === "primary"
      ? "bg-brand text-white hover:bg-brand-strong"
      : "bg-raised text-ink shadow-[inset_0_0_0_1px_var(--line)] hover:shadow-[inset_0_0_0_1px_var(--line-strong)]",
  );
  if (external) {
    return (
      <a href={href} target="_blank" rel="noopener noreferrer" className={cls}>
        {children}
      </a>
    );
  }
  return (
    <Link href={href} className={cls}>
      {children}
    </Link>
  );
}

/** Thin segmented bar: one whole split into parts (e.g. a batch's outcomes). */
export function SegmentBar({
  parts,
  className,
  label,
}: {
  parts: { label: string; value: number; color: string }[];
  className?: string;
  label: string;
}) {
  const total = parts.reduce((s, p) => s + p.value, 0) || 1;
  const desc = parts.map((p) => `${p.label} ${p.value} (${Math.round((p.value / total) * 100)}%)`).join(", ");
  return (
    <div role="img" aria-label={`${label}: ${desc}`} title={desc} className={cn("flex h-2 w-full gap-[2px]", className)}>
      {parts
        .filter((p) => p.value > 0)
        .map((p) => (
          <span
            key={p.label}
            className="h-full rounded-full first:rounded-l-full last:rounded-r-full"
            style={{ width: `${(p.value / total) * 100}%`, background: p.color, minWidth: 3 }}
          />
        ))}
    </div>
  );
}

export function Legend({ items, className }: { items: { label: string; color: string; shape?: "dot" | "line" }[]; className?: string }) {
  return (
    <ul className={cn("flex flex-wrap items-center gap-x-4 gap-y-1.5 text-[12px] text-ink-2", className)}>
      {items.map((it) => (
        <li key={it.label} className="flex items-center gap-1.5">
          {it.shape === "line" ? (
            <span aria-hidden className="h-[2px] w-3.5 rounded-full" style={{ background: it.color }} />
          ) : (
            <span aria-hidden className="size-2.5 rounded-[3px]" style={{ background: it.color }} />
          )}
          {it.label}
        </li>
      ))}
    </ul>
  );
}
