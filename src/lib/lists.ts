"use client";

import { useSyncExternalStore } from "react";

/**
 * Tiny persisted list of company slugs (saved companies, compare selection).
 * Lives in localStorage, syncs across tabs, and renders as empty on the server
 * so there is never a hydration mismatch.
 */
export interface ListStore {
  max: number;
  subscribe: (listener: () => void) => () => void;
  get: () => string[];
  getServer: () => string[];
  has: (slug: string) => boolean;
  /** Returns false when the list is full and the slug wasn't added. */
  toggle: (slug: string) => boolean;
  set: (slugs: string[]) => void;
  clear: () => void;
}

const EMPTY: string[] = [];

function createListStore(key: string, max = Infinity): ListStore {
  let cache: string[] | null = null;
  const listeners = new Set<() => void>();
  const emit = () => listeners.forEach((l) => l());

  const read = (): string[] => {
    if (cache) return cache;
    if (typeof window === "undefined") return EMPTY;
    try {
      const parsed: unknown = JSON.parse(window.localStorage.getItem(key) ?? "[]");
      cache = Array.isArray(parsed) ? parsed.filter((x): x is string => typeof x === "string").slice(0, max) : [];
    } catch {
      cache = [];
    }
    return cache;
  };

  const write = (next: string[]) => {
    cache = next;
    try {
      window.localStorage.setItem(key, JSON.stringify(next));
    } catch {
      // storage can be full or blocked (private mode); the in-memory list still works
    }
    emit();
  };

  if (typeof window !== "undefined") {
    window.addEventListener("storage", (e) => {
      if (e.key === key) {
        cache = null;
        emit();
      }
    });
  }

  return {
    max,
    subscribe(listener) {
      listeners.add(listener);
      return () => listeners.delete(listener);
    },
    get: read,
    getServer: () => EMPTY,
    has: (slug) => read().includes(slug),
    toggle(slug) {
      const cur = read();
      if (cur.includes(slug)) {
        write(cur.filter((s) => s !== slug));
        return true;
      }
      if (cur.length >= max) return false;
      write([...cur, slug]);
      return true;
    },
    set: (slugs) => write([...new Set(slugs)].slice(0, max)),
    clear: () => write([]),
  };
}

export const savedStore = createListStore("batchwise:saved");
export const compareStore = createListStore("batchwise:compare", 4);
/** Checklist items ticked off on /apply. */
export const prepStore = createListStore("batchwise:apply-prep");

export function useList(store: ListStore) {
  return useSyncExternalStore(store.subscribe, store.get, store.getServer);
}
