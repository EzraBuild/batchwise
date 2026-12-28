"use client";

import { useEffect, useState } from "react";
import { decodeIndex, type LiteIndex } from "./lite";
import { withBase } from "./site";
import type { CompanyLite } from "./types";

let cache: CompanyLite[] | null = null;
let inflight: Promise<CompanyLite[]> | null = null;

export function loadCompanies(): Promise<CompanyLite[]> {
  if (cache) return Promise.resolve(cache);
  if (!inflight) {
    inflight = fetch(withBase("/api/companies.json"))
      .then((r) => {
        if (!r.ok) throw new Error(`Failed to load companies (${r.status})`);
        return r.json() as Promise<LiteIndex>;
      })
      .then((ix) => (cache = decodeIndex(ix)))
      .catch((err) => {
        inflight = null;
        throw err;
      });
  }
  return inflight;
}

/** Loads the shared company index once per page session. */
export function useCompanies(enabled = true) {
  const [data, setData] = useState<CompanyLite[] | null>(cache);
  const [error, setError] = useState<Error | null>(null);

  useEffect(() => {
    if (!enabled || data) return;
    let alive = true;
    loadCompanies()
      .then((d) => alive && setData(d))
      .catch((e: Error) => alive && setError(e));
    return () => {
      alive = false;
    };
  }, [enabled, data]);

  return { data, error, loading: !data && !error };
}
