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
  const b3TopRef = useRef<SVGSVGElement | null>(null);
  const b3BodyRef = useRef<HTMLDivElement | null>(null);
  const b3BotRef = useRef<SVGSVGElement | null>(null);
  const b6TopRef = useRef<SVGSVGElement | null>(null);
  const b6BodyRef = useRef<HTMLDivElement | null>(null);
  const onPolarityChangeRef = useRef(onPolarityChange);

  useEffect(() => {
    onPolarityChangeRef.current = onPolarityChange;
  }, [onPolarityChange]);

  useEffect(() => {
    const b3Top = b3TopRef.current;
    const b3Body = b3BodyRef.current;
    const b3Bot = b3BotRef.current;
    const b6Top = b6TopRef.current;
    const b6Body = b6BodyRef.current;
    if (!b3Top || !b3Body || !b3Bot || !b6Top || !b6Body) return;

    const reduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    const maxArch = reduced ? 0 : 185;

    let raf = 0;
    let lastPaper: boolean | null = null;
    let b3Shown = false;
    let b6Shown = false;
    let H = window.innerHeight || 900;
    let lastMeasuredBodyH = document.body.scrollHeight;
    let lastMeasuredW = window.innerWidth;

    let band1: BandBounds | null = null;
    let band3: BandBounds | null = null;
    let band6: BandBounds | null = null;

    const clamp = (v: number, min: number, max: number) =>
      v < min ? min : v > max ? max : v;

    const measureBands = () => {
      H = window.innerHeight || 900;
      lastMeasuredBodyH = document.body.scrollHeight;
      lastMeasuredW = window.innerWidth;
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

    const setGroupVisible = (els: Element[], show: boolean, prev: boolean) => {
      if (show === prev) return prev;
      const val = show ? "visible" : "hidden";
      for (let i = 0; i < els.length; i++) {
        (els[i] as HTMLElement | SVGElement).style.visibility = val;
      }
      return show;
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

      // GPU-only transforms on static caps + solid slabs (zero SVG path re-tessellation on mobile).
      const showB3 = Boolean(band3 && r3Top <= H * 1.12 && r3Bot >= -H * 0.12);
      b3Shown = setGroupVisible([b3Top, b3Body, b3Bot], showB3, b3Shown);
      if (showB3) {
        const top = archForY(r3Top, H, -240, 1120);
        const bot = archForY(r3Bot, H, -240, 1250);

        const topSidePx = (top.sideY / 1000) * H;
        const topApexPx = (top.apexY / 1000) * H;
        const topArchPx = Math.max(0, topSidePx - topApexPx);

        const botSidePx = (bot.sideY / 1000) * H;
        const botApexPx = (bot.apexY / 1000) * H;
        const botArchPx = Math.max(0, botSidePx - botApexPx);

        const bodyHeightPx = Math.max(0, botApexPx - topSidePx + 2);
        const bodyScaleY = bodyHeightPx / Math.max(H, 1);

        b3Top.style.transform = `translate3d(0, ${(topSidePx - 100).toFixed(1)}px, 0) scale3d(1, ${(topArchPx / 100).toFixed(4)}, 1)`;
        b3Body.style.transform = `translate3d(0, ${(topSidePx - 1).toFixed(1)}px, 0) scale3d(1, ${bodyScaleY.toFixed(5)}, 1)`;
        b3Bot.style.transform = `translate3d(0, ${(botApexPx - 1).toFixed(1)}px, 0) scale3d(1, ${(botArchPx / 100).toFixed(4)}, 1)`;
      }

      const showB6 = Boolean(band6 && r6Top <= H * 1.12);
      b6Shown = setGroupVisible([b6Top, b6Body], showB6, b6Shown);
      if (showB6) {
        const p6 = clamp((H - r6Top) / (H * 0.85), 0, 1);
        const edgeY = 1080 - p6 * 1280;
        const arch = Math.sin(p6 * Math.PI) * maxArch;
        const sideY = edgeY + arch * 0.9;
        const apexY = edgeY - arch * 0.25;

        const sidePx = (sideY / 1000) * H;
        const apexPx = (apexY / 1000) * H;
        const archPx = Math.max(0, sidePx - apexPx);

        b6Top.style.transform = `translate3d(0, ${(sidePx - 100).toFixed(1)}px, 0) scale3d(1, ${(archPx / 100).toFixed(4)}, 1)`;
        b6Body.style.transform = `translate3d(0, ${(sidePx - 1).toFixed(1)}px, 0)`;
      }
    };

    const scheduleRender = () => {
      if (raf === 0) {
        raf = requestAnimationFrame(renderFrame);
      }
    };

    const onResizeOrLayout = () => {
      const nextBodyH = document.body.scrollHeight;
      const nextW = window.innerWidth;
      // Ignore mobile URL bar height changes unless width or document layout actually shifted.
      if (
        Math.abs(nextBodyH - lastMeasuredBodyH) < 4 &&
        Math.abs(nextW - lastMeasuredW) < 2 &&
        band3 !== null
      ) {
        scheduleRender();
        return;
      }
      measureBands();
      scheduleRender();
    };

    measureBands();
    renderFrame();

    const ro = new ResizeObserver(onResizeOrLayout);
    ro.observe(document.body);
    window.addEventListener("scroll", scheduleRender, { passive: true });
    window.addEventListener("resize", onResizeOrLayout, { passive: true });
    const t250 = window.setTimeout(() => {
      measureBands();
      scheduleRender();
    }, 250);
    document.fonts?.ready.then(() => {
      measureBands();
      scheduleRender();
    }).catch(() => {});

    return () => {
      if (raf !== 0) cancelAnimationFrame(raf);
      window.clearTimeout(t250);
      ro.disconnect();
      window.removeEventListener("scroll", scheduleRender);
      window.removeEventListener("resize", onResizeOrLayout);
    };
  }, []);

  return (
    <div
      aria-hidden="true"
      className="pointer-events-none fixed inset-0 z-[2] overflow-hidden"
    >
      {/* Band 3: Selected Projects White Paper Layer */}
      <svg
        ref={b3TopRef}
        viewBox="0 0 1000 100"
        preserveAspectRatio="none"
        style={{ visibility: "hidden", transformOrigin: "50% 100%" }}
        className="fixed inset-x-0 top-0 h-[100px] w-full will-change-transform"
      >
        <path fill="#FFFFFF" d="M 0 100 Q 500 -100 1000 100 L 1000 102 L 0 102 Z" />
      </svg>
      <div
        ref={b3BodyRef}
        style={{ visibility: "hidden", transformOrigin: "50% 0%" }}
        className="fixed inset-x-0 top-0 h-[100vh] w-full bg-[#FFFFFF] will-change-transform"
      />
      <svg
        ref={b3BotRef}
        viewBox="0 0 1000 100"
        preserveAspectRatio="none"
        style={{ visibility: "hidden", transformOrigin: "50% 0%" }}
        className="fixed inset-x-0 top-0 h-[100px] w-full will-change-transform"
      >
        <path fill="#FFFFFF" d="M 0 -2 L 1000 -2 L 1000 100 Q 500 -100 0 100 Z" />
      </svg>

      {/* Band 6: Contact Footer White Paper Layer */}
      <svg
        ref={b6TopRef}
        viewBox="0 0 1000 100"
        preserveAspectRatio="none"
        style={{ visibility: "hidden", transformOrigin: "50% 100%" }}
        className="fixed inset-x-0 top-0 h-[100px] w-full will-change-transform"
      >
        <path fill="#FFFFFF" d="M 0 100 Q 500 -100 1000 100 L 1000 102 L 0 102 Z" />
      </svg>
      <div
        ref={b6BodyRef}
        style={{ visibility: "hidden" }}
        className="fixed inset-x-0 top-0 h-[140dvh] w-full bg-[#FFFFFF] will-change-transform"
      />
    </div>
  );
}
