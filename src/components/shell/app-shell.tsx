"use client";

import Link from "next/link";
import { Dialog } from "radix-ui";
import { Bookmark, CircleCheckBig, GitCompareArrows, Menu, Rocket, Search, X } from "lucide-react";
import { Suspense, useState } from "react";
import { ApplyNavPill } from "@/components/apply/apply-status";
import { CompareTray } from "@/components/lists/compare-tray";
import { savedStore, useList } from "@/lib/lists";
import { CommandMenuProvider, useCommandMenu } from "./command-menu";
import { ActiveNavLinks, NavLinks, SHORTCUTS } from "./nav";

export function LogoMark({ className = "size-8" }: { className?: string }) {
  return (
    <svg viewBox="0 0 32 32" className={className} aria-hidden>
      <rect width="32" height="32" rx="8" fill="var(--brand)" />
      <rect x="8" y="17" width="4" height="7" rx="1.5" fill="#fff" opacity="0.7" />
      <rect x="14" y="12" width="4" height="12" rx="1.5" fill="#fff" opacity="0.85" />
      <rect x="20" y="7" width="4" height="17" rx="1.5" fill="#fff" />
    </svg>
  );
}

function SearchButton() {
  const { open } = useCommandMenu();
  return (
    <button
      type="button"
      onClick={open}
      aria-label="Search"
      className="flex h-9 items-center gap-2 rounded-lg bg-raised px-3 text-[13px] text-muted shadow-[inset_0_0_0_1px_var(--line)] transition-colors hover:text-ink-2"
    >
      <Search className="size-4" strokeWidth={1.8} />
      <span className="hidden md:inline">Search</span>
      <kbd className="hidden rounded border border-line px-1.5 text-[10.5px] font-medium md:inline">Ctrl K</kbd>
    </button>
  );
}

function SavedLink() {
  const count = useList(savedStore).length;
  return (
    <Link
      href="/saved"
      aria-label={`Saved companies${count ? ` (${count})` : ""}`}
      title="Saved"
      className="relative flex h-9 items-center gap-1.5 rounded-lg px-2.5 text-[13.5px] font-medium text-ink-2 hover:bg-card hover:text-ink"
    >
      <Bookmark className="size-[17px]" strokeWidth={1.8} />
      <span className="hidden lg:inline">Saved</span>
      {count > 0 && (
        <span className="tabular rounded-full bg-brand px-1.5 text-[10.5px] leading-[18px] font-semibold text-white">{count}</span>
      )}
    </Link>
  );
}

function MobileMenu() {
  const [open, setOpen] = useState(false);
  return (
    <Dialog.Root open={open} onOpenChange={setOpen}>
      <Dialog.Trigger
        aria-label="Open menu"
        className="flex size-9 items-center justify-center rounded-lg text-ink-2 hover:bg-card md:hidden"
      >
        <Menu className="size-[18px]" />
      </Dialog.Trigger>
      <Dialog.Portal>
        <Dialog.Overlay className="fixed inset-0 z-50 bg-[rgb(10_20_15/0.25)]" />
        <Dialog.Content
          aria-describedby={undefined}
          className="animate-pop fixed inset-x-3 top-3 z-50 rounded-2xl border border-line bg-raised p-3 shadow-pop"
        >
          <div className="mb-2 flex items-center justify-between px-2 py-1">
            <Dialog.Title className="flex items-center gap-2.5 font-semibold">
              <LogoMark className="size-7" /> Batchwise
            </Dialog.Title>
            <Dialog.Close aria-label="Close menu" className="flex size-9 items-center justify-center rounded-lg text-muted hover:bg-card">
              <X className="size-4" />
            </Dialog.Close>
          </div>
          <Suspense fallback={<NavLinks pathname={null} vertical />}>
            <ActiveNavLinks vertical onNavigate={() => setOpen(false)} />
          </Suspense>
          <div className="mt-2 border-t border-line pt-2">
            {[
              { href: "/apply", label: "Apply to YC", icon: Rocket },
              ...SHORTCUTS,
              { href: "/saved", label: "Saved companies", icon: Bookmark },
              { href: "/applied", label: "Applied", icon: CircleCheckBig },
              { href: "/compare", label: "Compare", icon: GitCompareArrows },
            ].map(({ href, label, icon: Icon }) => (
              <Link
                key={href}
                href={href}
                onClick={() => setOpen(false)}
                className="flex h-11 items-center gap-2 rounded-lg px-3 text-[15px] font-medium text-ink-2 hover:bg-card hover:text-ink"
              >
                <Icon className="size-[18px] text-muted" strokeWidth={1.8} />
                {label}
              </Link>
            ))}
          </div>
        </Dialog.Content>
      </Dialog.Portal>
    </Dialog.Root>
  );
}

export function AppShell({
  children,
  total,
  updatedAt,
}: {
  children: React.ReactNode;
  total: string;
  updatedAt: string;
}) {
  return (
    <CommandMenuProvider>
      <header className="sticky top-0 z-40 border-b border-line/70 bg-page/85 backdrop-blur-md">
        <div className="mx-auto flex h-16 w-full max-w-[1280px] items-center gap-3 px-4 sm:px-6 lg:px-8">
          <Link href="/" className="mr-3 flex items-center gap-2.5 text-[15px] font-semibold tracking-[-0.01em]">
            <LogoMark />
            Batchwise
          </Link>
          <div className="hidden md:block">
            <Suspense fallback={<NavLinks pathname={null} />}>
              <ActiveNavLinks />
            </Suspense>
          </div>
          <div className="ml-auto flex items-center gap-1.5">
            <ApplyNavPill />
            <SavedLink />
            <SearchButton />
            <MobileMenu />
          </div>
        </div>
      </header>

      <main className="min-h-[calc(100dvh-64px)]">{children}</main>
      <Suspense fallback={null}>
        <CompareTray />
      </Suspense>

      <footer className="border-t border-line/70">
        <div className="mx-auto flex w-full max-w-[1280px] flex-col gap-2 px-4 py-8 text-[12.5px] text-muted sm:flex-row sm:items-center sm:justify-between sm:px-6 lg:px-8">
          <span>
            {total} companies · synced {updatedAt} · not affiliated with Y Combinator
          </span>
          <span className="flex gap-4">
            <Link href="/about" className="hover:text-ink">
              About the data
            </Link>
            <a href="https://github.com/yc-oss/api" target="_blank" rel="noopener noreferrer" className="hover:text-ink">
              Source
            </a>
          </span>
        </div>
      </footer>
    </CommandMenuProvider>
  );
}
