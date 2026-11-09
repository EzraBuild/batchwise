"use client";

import Link from "next/link";
import { STATUS_COLOR } from "@/lib/constants";
import type { Status } from "@/lib/types";
import { CompanyLogo } from "./company-logo";

export type GridItem = [slug: string, name: string, logo: string | null, oneLiner: string, status: Status];

/**
 * Long company lists (a whole batch can be 400 companies) are sent as compact
 * tuples and rendered here, instead of serializing every row's markup twice
 * (once as HTML, once in the RSC payload).
 */
export function CompanyGrid({ items }: { items: GridItem[] }) {
  return (
    <ul className="grid grid-cols-1 gap-x-6 sm:grid-cols-2 lg:grid-cols-3">
      {items.map(([slug, name, logo, oneLiner, status]) => (
        <li key={slug}>
          <Link href={`/companies/${slug}`} className="-mx-2 flex items-center gap-3 rounded-lg px-2 py-2 transition-colors hover:bg-card-hover">
            <CompanyLogo src={logo} name={name} size="sm" />
            <span className="min-w-0 flex-1">
              <span className="block truncate text-[13px] font-medium">{name}</span>
              <span className="block truncate text-[11.5px] text-muted">{oneLiner}</span>
            </span>
            <span aria-hidden className="size-2 shrink-0 rounded-full" style={{ background: STATUS_COLOR[status] }} />
            <span className="sr-only">{status}</span>
          </Link>
        </li>
      ))}
    </ul>
  );
}
