"use client";

import { useSyncExternalStore } from "react";

export type PerfTier = "high" | "mid" | "low";

export type PerfState = {
  tier: PerfTier;
  ready: boolean;
  webgl: boolean;
  reducedMotion: boolean;
  dpr: number;
};

const DPR_BY_TIER: Record<PerfTier, number> = { high: 2, mid: 1.5, low: 1 };
const STORAGE_KEY = "ssp-perf-tier-v2";

const SERVER_STATE: PerfState = {
  tier: "mid",
  ready: false,
  webgl: false,
  reducedMotion: false,
  dpr: 1,
};

let state: PerfState = SERVER_STATE;
const listeners = new Set<() => void>();

function set(next: PerfState) {
  state = next;
  listeners.forEach((l) => l());
}

function hasWebGL(): boolean {
  try {
    const canvas = document.createElement("canvas");
    return !!(canvas.getContext("webgl2") ?? canvas.getContext("webgl"));
  } catch {
    return false;
  }
}

let started = false;
function detect() {
  if (started || typeof window === "undefined") return;
  started = true;

  const reducedMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  const webgl = hasWebGL();
  const finish = (tier: PerfTier) => {
    const forced: PerfTier = reducedMotion || !webgl ? "low" : tier;
    set({
      tier: forced,
      ready: true,
      webgl,
      reducedMotion,
      dpr: Math.min(window.devicePixelRatio || 1, DPR_BY_TIER[forced]),
    });
  };

  const forcedParam = new URLSearchParams(window.location.search).get("tier");
  if (forcedParam === "high" || forcedParam === "mid" || forcedParam === "low") {
    const tier = forcedParam as PerfTier;
    set({
      tier,
      ready: true,
      webgl,
      reducedMotion,
      dpr: Math.min(window.devicePixelRatio || 1, DPR_BY_TIER[tier]),
    });
    return;
  }

  try {
    const cached = sessionStorage.getItem(STORAGE_KEY) as PerfTier | null;
    if (cached === "high" || cached === "mid" || cached === "low") {
      finish(cached);
      return;
    }
  } catch {
    /* ignore */
  }

  const nav = navigator as Navigator & { deviceMemory?: number };
  const cores = nav.hardwareConcurrency ?? 8;
  const mem = nav.deviceMemory ?? 8;
  const isCoarseOrNarrow =
    window.matchMedia("(pointer: coarse)").matches || window.innerWidth < 768;

  let tier: PerfTier = "high";
  if (cores <= 2 && mem <= 2) {
    tier = "low";
  } else if (isCoarseOrNarrow || cores <= 4) {
    tier = "mid";
  }

  try {
    sessionStorage.setItem(STORAGE_KEY, tier);
  } catch {
    /* ignore */
  }
  finish(tier);
}

function subscribe(listener: () => void) {
  listeners.add(listener);
  detect();
  return () => listeners.delete(listener);
}

export function whenPerfReady(): Promise<PerfState> {
  if (state.ready) return Promise.resolve(state);
  return new Promise((res) => {
    const unsub = subscribe(() => {
      if (state.ready) {
        unsub();
        res(state);
      }
    });
  });
}

export function usePerfTier(): PerfState {
  return useSyncExternalStore(subscribe, () => state, () => SERVER_STATE);
}
