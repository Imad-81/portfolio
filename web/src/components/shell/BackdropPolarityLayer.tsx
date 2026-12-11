"use client";

import { useEffect, useRef } from "react";

interface BandBounds {
  top: number;
  bottom: number;
}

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
    let H = window.innerHeight || 900;

    let band1: BandBounds | null = null;
    let band3: BandBounds | null = null;
    let band6: BandBounds | null = null;

    const clamp = (v: number, min: number, max: number) =>
      v < min ? min : v > max ? max : v;

    const measureBands = () => {
      H = window.innerHeight || 900;
      const sy = window.scrollY || 0;
      const read = (id: string): BandBounds | null => {
        const el = document.getElementById(id);
        if (!el) return null;
        const r = el.getBoundingClientRect();
        return { top: r.top + sy, bottom: r.bottom + sy };
      };
      band1 = read("act1-hero");
      band3 = read("act3-projects");
      band6 = read("act6-footer");
    };

    const archForY = (yPx: number, viewH: number, minEdge: number, maxEdge: number) => {
      const t = clamp((viewH - yPx) / (viewH * 1.05), 0, 1);
      const edgeY = clamp((yPx / viewH) * 1000, minEdge, maxEdge);
      const arch = Math.sin(t * Math.PI) * maxArch;
      return {
        sideY: edgeY + arch * 0.9,
        apexY: edgeY - arch * 0.25,
      };
    };

    const renderFrame = () => {
      raf = 0;
      const sy = window.scrollY || 0;

      const r1Top = band1 ? band1.top - sy : 0;
      const r1Bot = band1 ? band1.bottom - sy : 0;
      const r3Top = band3 ? band3.top - sy : 0;
      const r3Bot = band3 ? band3.bottom - sy : 0;
      const r6Top = band6 ? band6.top - sy : 0;

      const inPaperBand0 = Boolean(band1 && r1Top > -H * 0.42 && r1Bot > H * 0.14);
      const inPaperBand1 = Boolean(band3 && r3Top < H * 0.14 && r3Bot > H * 0.14);
      const inPaperBand2 = Boolean(band6 && r6Top < H * 0.35);
      const nextPaper = inPaperBand0 || inPaperBand1 || inPaperBand2;

      if (nextPaper !== lastPaper) {
        lastPaper = nextPaper;
        onPolarityChangeRef.current(nextPaper ? "paper" : "dark");
      }

      const subpaths: string[] = [];

      if (band3 && r3Top <= H * 1.12 && r3Bot >= -H * 0.12) {
        const top = archForY(r3Top, H, -240, 1120);
        const bot = archForY(r3Bot, H, -240, 1250);
        subpaths.push(
          `M 0 ${top.sideY.toFixed(1)} Q 500 ${top.apexY.toFixed(1)} 1000 ${top.sideY.toFixed(1)} L 1000 ${bot.sideY.toFixed(1)} Q 500 ${bot.apexY.toFixed(1)} 0 ${bot.sideY.toFixed(1)} Z`
        );
      }

      if (band6 && r6Top <= H * 1.12) {
        const p6 = clamp((H - r6Top) / (H * 0.85), 0, 1);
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
    };

    const scheduleRender = () => {
      if (raf === 0) {
        raf = requestAnimationFrame(renderFrame);
      }
    };

    const onResizeOrLayout = () => {
      measureBands();
      scheduleRender();
    };

    measureBands();
    renderFrame();

    const ro = new ResizeObserver(onResizeOrLayout);
    ro.observe(document.body);
    window.addEventListener("scroll", scheduleRender, { passive: true });
    window.addEventListener("resize", onResizeOrLayout, { passive: true });
    const t250 = window.setTimeout(onResizeOrLayout, 250);
    document.fonts?.ready.then(onResizeOrLayout).catch(() => {});

    return () => {
      if (raf !== 0) cancelAnimationFrame(raf);
      window.clearTimeout(t250);
      ro.disconnect();
      window.removeEventListener("scroll", scheduleRender);
      window.removeEventListener("resize", onResizeOrLayout);
    };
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
