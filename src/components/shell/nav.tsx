"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import {
  BriefcaseBusiness,
  Building2,
  Layers,
  LayoutGrid,
  Shapes,
  Sparkles,
  TrendingUp,
  Trophy,
  type LucideIcon,
} from "lucide-react";
import { cn } from "@/lib/format";

export interface NavItem {
  href: string;
  label: string;
  icon: LucideIcon;
  match?: (p: string) => boolean;
}

/** Top-level pages, shown in the top bar. Home ("/") is the company grid. */
export const NAV: NavItem[] = [
  { href: "/overview", label: "Overview", icon: LayoutGrid, match: (p) => p.startsWith("/overview") },
  { href: "/batches", label: "Batches", icon: Layers, match: (p) => p.startsWith("/batches") },
  { href: "/industries", label: "Industries", icon: Shapes, match: (p) => p.startsWith("/industries") },
  { href: "/trends", label: "Trends", icon: TrendingUp, match: (p) => p.startsWith("/trends") },
];

/** Quick filters for the company grid (also listed in the command palette). */
export const SHORTCUTS: NavItem[] = [
  { href: "/", label: "All companies", icon: Building2 },
  { href: "/?hiring=1", label: "Hiring now", icon: BriefcaseBusiness },
  { href: "/?top=1&sort=team", label: "Top companies", icon: Trophy },
  { href: "/?tag=AI&tag=Generative+AI", label: "The AI wave", icon: Sparkles },
];

export function NavLinks({
  pathname,
  onNavigate,
  vertical,
}: {
  pathname: string | null;
  onNavigate?: () => void;
  vertical?: boolean;
}) {
  return (
    <nav aria-label="Main" className={cn("flex", vertical ? "flex-col gap-0.5" : "items-center gap-1")}>
      {NAV.map(({ href, label, icon: Icon, match }) => {
        const active = pathname ? match?.(pathname) : false;
        return (
          <Link
            key={href}
            href={href}
            onClick={onNavigate}
            aria-current={active ? "page" : undefined}
            className={cn(
              "flex items-center gap-2 rounded-lg font-medium transition-colors",
              vertical ? "h-11 px-3 text-[15px]" : "h-9 px-3 text-[13.5px]",
              active ? "bg-card text-ink" : "text-ink-2 hover:bg-card/70 hover:text-ink",
            )}
          >
            {vertical && <Icon className={cn("size-[18px]", active ? "text-brand" : "text-muted")} strokeWidth={1.8} />}
            {label}
          </Link>
        );
      })}
    </nav>
  );
}

/** Reads the pathname for the active state. Wrap in <Suspense> (see app-shell). */
export function ActiveNavLinks(props: { onNavigate?: () => void; vertical?: boolean }) {
  const pathname = usePathname();
  return <NavLinks pathname={pathname} {...props} />;
}
