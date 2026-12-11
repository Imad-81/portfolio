"use client";

import { useSyncExternalStore } from "react";

export type PerfTier = "high" | "mid" | "low";

export type PerfState = {
  tier: PerfTier;
  ready: boolean;
  webgl: boolean;
  reducedMotion: boolean;
  isMobile: boolean;
  dpr: number;
};

const DPR_BY_TIER: Record<PerfTier, number> = { high: 1.75, mid: 1.25, low: 1 };
const STORAGE_KEY = "ssp-perf-tier-v3";

const SERVER_STATE: PerfState = {
  tier: "mid",
  ready: false,
  webgl: false,
  reducedMotion: false,
  isMobile: false,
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
  const isMobile =
    window.matchMedia("(pointer: coarse)").matches || window.innerWidth < 768;
  const webgl = hasWebGL();
  const finish = (tier: PerfTier) => {
    const forced: PerfTier = reducedMotion || !webgl ? "low" : tier;
    const maxDpr = isMobile ? Math.min(DPR_BY_TIER[forced], 1.25) : DPR_BY_TIER[forced];
    set({
      tier: forced,
      ready: true,
      webgl,
      reducedMotion,
      isMobile,
      dpr: Math.min(window.devicePixelRatio || 1, maxDpr),
    });
  };

  const forcedParam = new URLSearchParams(window.location.search).get("tier");
  if (forcedParam === "high" || forcedParam === "mid" || forcedParam === "low") {
    const tier = forcedParam as PerfTier;
    const maxDpr = isMobile ? Math.min(DPR_BY_TIER[tier], 1.25) : DPR_BY_TIER[tier];
    set({
      tier,
      ready: true,
      webgl,
      reducedMotion,
      isMobile,
      dpr: Math.min(window.devicePixelRatio || 1, maxDpr),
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

  let tier: PerfTier = "high";
  if (cores <= 2 && mem <= 2) {
    tier = "low";
  } else if (isMobile || cores <= 4) {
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
