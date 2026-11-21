"use client";

import { useSyncExternalStore } from "react";

/**
 * Companies the visitor has applied to, with the date they marked it.
 * Lives in localStorage like the saved list, syncs across tabs, and renders
 * as empty on the server so there is never a hydration mismatch.
 */
export interface Applied {
  slug: string;
  /** ISO timestamp of when it was marked. */
  at: string;
}

const KEY = "batchwise:applied";
const EMPTY: Applied[] = [];
let cache: Applied[] | null = null;
const listeners = new Set<() => void>();
const emit = () => listeners.forEach((l) => l());

function isApplied(x: unknown): x is Applied {
  return !!x && typeof (x as Applied).slug === "string" && typeof (x as Applied).at === "string";
}

function read(): Applied[] {
  if (cache) return cache;
  if (typeof window === "undefined") return EMPTY;
  try {
    const parsed: unknown = JSON.parse(window.localStorage.getItem(KEY) ?? "[]");
    cache = Array.isArray(parsed) ? parsed.filter(isApplied) : [];
  } catch {
    cache = [];
  }
  return cache;
}

function write(next: Applied[]) {
  cache = next;
  try {
    window.localStorage.setItem(KEY, JSON.stringify(next));
  } catch {
    // storage can be full or blocked (private mode); the in-memory list still works
  }
  emit();
}

if (typeof window !== "undefined") {
  window.addEventListener("storage", (e) => {
    if (e.key === KEY) {
      cache = null;
      emit();
    }
  });
}

export const appliedStore = {
  subscribe(listener: () => void) {
    listeners.add(listener);
    return () => listeners.delete(listener);
  },
  get: read,
  getServer: () => EMPTY,
  has: (slug: string) => read().some((a) => a.slug === slug),
  toggle(slug: string) {
    const cur = read();
    write(cur.some((a) => a.slug === slug) ? cur.filter((a) => a.slug !== slug) : [...cur, { slug, at: new Date().toISOString() }]);
  },
  remove: (slug: string) => write(read().filter((a) => a.slug !== slug)),
};

export function useApplied() {
  return useSyncExternalStore(appliedStore.subscribe, appliedStore.get, appliedStore.getServer);
}
