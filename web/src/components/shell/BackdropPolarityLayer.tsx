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
    let lastPaper: boolean | null = null;
    let lastD = "";

    const clamp = (v: number, min: number, max: number) =>
      v < min ? min : v > max ? max : v;

    const archForY = (yPx: number, H: number, minEdge: number, maxEdge: number) => {
      const t = clamp((H - yPx) / (H * 1.05), 0, 1);
      const edgeY = clamp((yPx / H) * 1000, minEdge, maxEdge);
      const arch = Math.sin(t * Math.PI) * maxArch;
      return {
        sideY: edgeY + arch * 0.9,
        apexY: edgeY - arch * 0.25,
      };
    };

    const update = () => {
      const act1 = document.getElementById("act1-hero");
      const act3 = document.getElementById("act3-projects");
      const act6 = document.getElementById("act6-footer");
      const H = window.innerHeight || 900;

      const rect1 = act1?.getBoundingClientRect() ?? null;
      const rect3 = act3?.getBoundingClientRect() ?? null;
      const rect6 = act6?.getBoundingClientRect() ?? null;

      const inPaperBand0 = Boolean(rect1 && rect1.top > -H * 0.42 && rect1.bottom > H * 0.14);
      const inPaperBand1 = Boolean(rect3 && rect3.top < H * 0.14 && rect3.bottom > H * 0.14);
      const inPaperBand2 = Boolean(rect6 && rect6.top < H * 0.35);
      const nextPaper = inPaperBand0 || inPaperBand1 || inPaperBand2;

      if (nextPaper !== lastPaper) {
        lastPaper = nextPaper;
        onPolarityChangeRef.current(nextPaper ? "paper" : "dark");
      }

      const subpaths: string[] = [];

      // Band 1: White Act 3 Projects curving smoothly on BOTH top (from Act 2) and bottom (into Act 5)
      if (rect3 && rect3.top <= H * 1.12 && rect3.bottom >= -H * 0.12) {
        const top = archForY(rect3.top, H, -240, 1120);
        const bot = archForY(rect3.bottom, H, -240, 1250);
        subpaths.push(
          `M 0 ${top.sideY.toFixed(1)} Q 500 ${top.apexY.toFixed(1)} 1000 ${top.sideY.toFixed(1)} L 1000 ${bot.sideY.toFixed(1)} Q 500 ${bot.apexY.toFixed(1)} 0 ${bot.sideY.toFixed(1)} Z`
        );
      }

      // Band 2: White Act 6 Footer sweeping smoothly above top (-200)
      if (rect6 && rect6.top <= H * 1.12) {
        const p6 = clamp((H - rect6.top) / (H * 0.85), 0, 1);
        const edgeY = 1080 - p6 * 1280;
        const arch = Math.sin(p6 * Math.PI) * maxArch;
        const sideY = edgeY + arch * 0.9;
        const apexY = edgeY - arch * 0.25;
        subpaths.push(
          `M 0 ${sideY.toFixed(1)} Q 500 ${apexY.toFixed(1)} 1000 ${sideY.toFixed(1)} L 1000 1250 L 0 1250 Z`
        );
      }

      const nextD = subpaths.join(" ");
      if (nextD !== lastD) {
        lastD = nextD;
        pathEl.setAttribute("d", nextD);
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
        <path ref={pathRef} fill="#FFFFFF" d="" />
      </svg>
    </div>
  );
}
