"use client";

import { useEffect, useRef } from "react";

/**
 * Coordinates HUD polarity via a single IntersectionObserver strip and softly flexes
 * the attached curved white<->black transition arches via GPU scale3d (0 fixed-backdrop lag).
 */
export function BackdropPolarityLayer({
  onPolarityChange,
}: {
  onPolarityChange: (polarity: "dark" | "paper") => void;
}) {
  const onPolarityChangeRef = useRef(onPolarityChange);

  useEffect(() => {
    onPolarityChangeRef.current = onPolarityChange;
  }, [onPolarityChange]);

  useEffect(() => {
    const hero = document.getElementById("act1-hero");
    const projects = document.getElementById("act3-projects");
    const footer = document.getElementById("act6-footer");
    const targets = [hero, projects, footer].filter(
      (el): el is HTMLElement => el !== null
    );
    if (targets.length === 0) return;

    const visibleMap = new Map<Element, boolean>();
    let lastPaper: boolean | null = null;

    const polarityObs = new IntersectionObserver(
      (entries) => {
        for (let i = 0; i < entries.length; i++) {
          visibleMap.set(entries[i].target, entries[i].isIntersecting);
        }
        let anyPaper = false;
        visibleMap.forEach((v) => {
          if (v) anyPaper = true;
        });
        if (anyPaper !== lastPaper) {
          lastPaper = anyPaper;
          onPolarityChangeRef.current(anyPaper ? "paper" : "dark");
        }
      },
      {
        rootMargin: "-4% 0px -88% 0px",
        threshold: 0,
      }
    );

    for (let i = 0; i < targets.length; i++) {
      polarityObs.observe(targets[i]);
    }

    // Flex the attached edge arches organically via GPU scale3d as boundaries cross the viewport.
    const b3Top = document.querySelector<HTMLElement>('[data-arch="b3-top"]');
    const b3Bot = document.querySelector<HTMLElement>('[data-arch="b3-bot"]');
    const b6Top = document.querySelector<HTMLElement>('[data-arch="b6-top"]');
    const reduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches;

    let H = window.innerHeight || 900;
    let p3TopY = -1;
    let p3BotY = -1;
    let f6TopY = -1;
    let raf = 0;
    let activeCount = 0;
    let lastScaledW = window.innerWidth;
    let lastBodyH = document.body.scrollHeight;

    const measure = () => {
      H = window.innerHeight || 900;
      lastScaledW = window.innerWidth;
      lastBodyH = document.body.scrollHeight;
      const sy = window.scrollY || 0;
      if (projects) {
        const r = projects.getBoundingClientRect();
        p3TopY = r.top + sy;
        p3BotY = r.bottom + sy;
      }
      if (footer) {
        f6TopY = footer.getBoundingClientRect().top + sy;
      }
    };
    measure();

    const clamp = (v: number, min: number, max: number) =>
      v < min ? min : v > max ? max : v;

    const updateArches = () => {
      raf = 0;
      if (reduced) return;
      const sy = window.scrollY || 0;

      if (b3Top && p3TopY >= 0) {
        const viewY = p3TopY - sy;
        const t = clamp((H - viewY) / (H * 1.05), 0, 1);
        const s = 0.12 + Math.sin(t * Math.PI) * 0.88;
        b3Top.style.transform = `scale3d(1, ${s.toFixed(4)}, 1)`;
      }
      if (b3Bot && p3BotY >= 0) {
        const viewY = p3BotY - sy;
        const t = clamp((H - viewY) / (H * 1.05), 0, 1);
        const s = 0.12 + Math.sin(t * Math.PI) * 0.88;
        b3Bot.style.transform = `scale3d(1, ${s.toFixed(4)}, 1)`;
      }
      if (b6Top && f6TopY >= 0) {
        const viewY = f6TopY - sy;
        const t = clamp((H - viewY) / (H * 1.05), 0, 1);
        const s = 0.12 + Math.sin(t * Math.PI) * 0.88;
        b6Top.style.transform = `scale3d(1, ${s.toFixed(4)}, 1)`;
      }
    };

    const schedule = () => {
      if (activeCount > 0 && raf === 0) {
        raf = requestAnimationFrame(updateArches);
      }
    };

    const archNodes = [b3Top, b3Bot, b6Top].filter(
      (n): n is HTMLElement => n !== null
    );
    const activeSet = new Set<Element>();
    const archObs = new IntersectionObserver(
      (entries) => {
        for (let i = 0; i < entries.length; i++) {
          if (entries[i].isIntersecting) {
            activeSet.add(entries[i].target);
          } else {
            activeSet.delete(entries[i].target);
          }
        }
        activeCount = activeSet.size;
        if (activeCount > 0) schedule();
      },
      { rootMargin: "20% 0px" }
    );
    for (let i = 0; i < archNodes.length; i++) {
      archObs.observe(archNodes[i]);
    }

    const onResizeOrLayout = () => {
      if (
        Math.abs(window.innerWidth - lastScaledW) < 2 &&
        Math.abs(document.body.scrollHeight - lastBodyH) < 4
      ) {
        return;
      }
      measure();
      schedule();
    };

    const ro = new ResizeObserver(onResizeOrLayout);
    ro.observe(document.body);
    window.addEventListener("scroll", schedule, { passive: true });
    window.addEventListener("resize", onResizeOrLayout, { passive: true });

    const t250 = window.setTimeout(() => {
      measure();
      updateArches();
    }, 250);

    return () => {
      if (raf !== 0) cancelAnimationFrame(raf);
      window.clearTimeout(t250);
      polarityObs.disconnect();
      archObs.disconnect();
      ro.disconnect();
      window.removeEventListener("scroll", schedule);
      window.removeEventListener("resize", onResizeOrLayout);
    };
  }, []);

  return null;
}
