"use client";

import { useSyncExternalStore } from "react";

/**
 * The current time, re-read every `step` ms while anything is listening.
 * Returns null during server render and hydration, so time-dependent UI never
 * causes a hydration mismatch: render a neutral fallback for null.
 */
function createClock(step: number) {
  let now = 0;
  let timer: ReturnType<typeof setInterval> | undefined;
  const listeners = new Set<() => void>();
  return {
    subscribe(listener: () => void) {
      listeners.add(listener);
      if (!timer) {
        now = Date.now();
        timer = setInterval(() => {
          now = Date.now();
          listeners.forEach((l) => l());
        }, step);
      }
      return () => {
        listeners.delete(listener);
        if (!listeners.size && timer) {
          clearInterval(timer);
          timer = undefined;
        }
      };
    },
    get: () => now || (now = Date.now()),
  };
}

const clocks = new Map<number, ReturnType<typeof createClock>>();
const serverNow = () => null;

export function useNow(step = 60_000): number | null {
  let clock = clocks.get(step);
  if (!clock) clocks.set(step, (clock = createClock(step)));
  return useSyncExternalStore(clock.subscribe, clock.get, serverNow);
}
