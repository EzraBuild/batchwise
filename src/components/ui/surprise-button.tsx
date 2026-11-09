"use client";

import { Dices, Loader2 } from "lucide-react";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { cn } from "@/lib/format";
import { loadCompanies } from "@/lib/use-companies";

/** Opens a random company that has a logo and a description. */
export function useSurprise() {
  const router = useRouter();
  const [busy, setBusy] = useState(false);
  const go = async () => {
    setBusy(true);
    try {
      const all = await loadCompanies();
      const pool = all.filter((c) => c.logo && c.oneLiner);
      const pick = pool[Math.floor(Math.random() * pool.length)];
      if (pick) router.push(`/companies/${pick.slug}`);
    } finally {
      setBusy(false);
    }
  };
  return { go, busy };
}

export function SurpriseButton({ className }: { className?: string }) {
  const { go, busy } = useSurprise();
  return (
    <button
      type="button"
      onClick={go}
      disabled={busy}
      className={cn(
        "inline-flex h-9 items-center gap-1.5 rounded-full border border-dashed border-line-strong px-4 text-[13px] font-medium text-ink-2 transition-colors hover:border-brand hover:text-brand-strong disabled:opacity-60",
        className,
      )}
    >
      {busy ? <Loader2 className="size-3.5 animate-spin" /> : <Dices className="size-3.5" strokeWidth={2} />}
      Surprise me
    </button>
  );
}
