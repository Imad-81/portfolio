"use client";

import { useEffect, useRef } from "react";

export function BackdropPolarityLayer({
  onPolarityChange,
}: {
  onPolarityChange: (polarity: "dark" | "paper") => void;
}) {
  const pathRef = useRef<SVGPathElement | null>(null);
  const onPolarityChangeRef = useRef(onPolarityChange);

  useEffect(() => {
    onPolarityChangeRef.current = onPolarityChange;
  }, [onPolarityChange]);

  useEffect(() => {
    const pathEl = pathRef.current;
    if (!pathEl) return;

    const reduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    const maxArch = reduced ? 0 : 185;

    let raf = 0;
    let lastPaper = false;
    let lastKey = "";
    let lastSideY = Number.NaN;
    let lastApexY = Number.NaN;
    let lastBottomY = Number.NaN;

    const clamp = (v: number, min: number, max: number) =>
      v < min ? min : v > max ? max : v;

    const update = () => {
      const target = document.getElementById("act3-projects");
      const H = window.innerHeight || 900;

      if (!target) {
        if (lastKey !== "empty") {
          lastKey = "empty";
          pathEl.setAttribute("d", "");
        }
        if (lastPaper) {
          lastPaper = false;
          onPolarityChangeRef.current("dark");
        }
        raf = requestAnimationFrame(update);
        return;
      }

      const rect = target.getBoundingClientRect();
      const act4 = document.getElementById("act4-depth");
      const rect4 = act4?.getBoundingClientRect() ?? null;
      const act6 = document.getElementById("act6-footer");
      const rect6 = act6?.getBoundingClientRect() ?? null;

      let inPaperBand1 = rect.top < H * 0.14 && rect.bottom > H * 0.14;
      if (rect4) {
        const scrollable4 = Math.max(rect4.height - H, 1);
        const pin4 = clamp(-rect4.top / scrollable4, 0, 1);
        inPaperBand1 = rect.top < H * 0.14 && pin4 < 0.11 && rect4.bottom > H * 0.14;
      }
      const inPaperBand2 = Boolean(rect6 && rect6.top < H * 0.14);
      const nextPaper = inPaperBand1 || inPaperBand2;

      if (nextPaper !== lastPaper) {
        lastPaper = nextPaper;
        onPolarityChangeRef.current(nextPaper ? "paper" : "dark");
      }

      const band2Active = Boolean(rect6 && rect6.top <= H * 1.12);
      const spanBottom = rect4 ? rect4.top + H * 2.4 : rect.bottom;
      const band1Active = rect.top <= H * 1.12 && spanBottom >= -H * 0.12;

      if (!band1Active && !band2Active) {
        if (lastKey !== "empty") {
          lastKey = "empty";
          lastSideY = Number.NaN;
          lastApexY = Number.NaN;
          lastBottomY = Number.NaN;
          pathEl.setAttribute("d", "");
        }
        raf = requestAnimationFrame(update);
        return;
      }

      let edgeY: number;
      let arch: number;
      let bottomY: number;

      if (band2Active && rect6) {
        const t6 = clamp((H - rect6.top) / (H * 1.05), 0, 1);
        edgeY = clamp((rect6.top / H) * 1000, -240, 1120);
        arch = Math.sin(t6 * Math.PI) * maxArch;
        bottomY = 1250;
      } else {
        const t = clamp((H - rect.top) / (H * 1.05), 0, 1);
        edgeY = clamp((rect.top / H) * 1000, -240, 1120);
        arch = Math.sin(t * Math.PI) * maxArch;
        bottomY = rect4
          ? clamp((spanBottom / H) * 1000, -50, 1250)
          : Math.min(1250, Math.max(1050, (rect.bottom / H) * 1000 + 200));
      }

      const sideY = edgeY + arch * 0.90;
      const apexY = edgeY - arch * 0.25;

      if (
        Number.isNaN(lastSideY) ||
        Math.abs(sideY - lastSideY) > 0.3 ||
        Math.abs(apexY - lastApexY) > 0.3 ||
        Math.abs(bottomY - lastBottomY) > 0.3
      ) {
        lastSideY = sideY;
        lastApexY = apexY;
        lastBottomY = bottomY;
        lastKey = "active";
        pathEl.setAttribute(
          "d",
          `M 0 ${sideY.toFixed(1)} Q 500 ${apexY.toFixed(1)} 1000 ${sideY.toFixed(1)} L 1000 ${bottomY.toFixed(1)} L 0 ${bottomY.toFixed(1)} Z`
        );
      }

      raf = requestAnimationFrame(update);
    };

    raf = requestAnimationFrame(update);
    return () => cancelAnimationFrame(raf);
  }, []);

  return (
    <div aria-hidden="true" className="pointer-events-none fixed inset-0 z-[2]">
      <svg
        viewBox="0 0 1000 1000"
        preserveAspectRatio="none"
        className="h-full w-full"
      >
        <path ref={pathRef} fill="#F3F4F3" d="" />
      </svg>
    </div>
  );
}
