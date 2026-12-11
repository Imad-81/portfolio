"use client";

import { useEffect, useRef } from "react";

/**
 * Lusion-grade kinetic pointer cursor (desktop fine pointer only).
 * Zero React state updates per frame; pulls [data-magnetic] controls softly toward the pointer
 * and fires a shockwave pulse ring on click synced with the WebGL fluid impulse.
 */
export function MagneticCursor({
  polarity = "dark",
}: {
  polarity?: "dark" | "paper";
}) {
  const dotRef = useRef<HTMLDivElement | null>(null);
  const ringRef = useRef<HTMLDivElement | null>(null);
  const pulseRef = useRef<HTMLDivElement | null>(null);
  const isPaper = polarity === "paper";

  useEffect(() => {
    const fine = window.matchMedia("(pointer: fine)").matches;
    const reduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    if (!fine || reduced) return;

    const dot = dotRef.current;
    const ring = ringRef.current;
    const pulse = pulseRef.current;
    if (!dot || !ring || !pulse) return;

    let tx = window.innerWidth * 0.5;
    let ty = window.innerHeight * 0.5;
    let rx = tx;
    let ry = ty;
    let visible = false;
    let ringScale = 1;
    let targetRingScale = 1;
    let activeEl: HTMLElement | null = null;
    let activeRect: DOMRect | null = null;
    let pulseAlpha = 0;
    let pulseScale = 0.5;
    let raf = 0;
    let prev = performance.now();

    const loop = (now: number) => {
      const dt = Math.min((now - prev) / 1000, 0.05);
      prev = now;

      const follow = 1 - Math.exp(-14 * dt);
      rx += (tx - rx) * follow;
      ry += (ty - ry) * follow;
      ringScale += (targetRingScale - ringScale) * (1 - Math.exp(-12 * dt));

      dot.style.transform = `translate3d(${tx}px, ${ty}px, 0) translate(-50%, -50%)`;
      ring.style.transform = `translate3d(${rx}px, ${ry}px, 0) translate(-50%, -50%) scale(${ringScale.toFixed(3)})`;

      if (pulseAlpha > 0.01) {
        pulseScale += dt * 4.2;
        pulseAlpha *= Math.exp(-7.5 * dt);
        pulse.style.opacity = pulseAlpha.toFixed(3);
        pulse.style.transform = `translate3d(${tx}px, ${ty}px, 0) translate(-50%, -50%) scale(${pulseScale.toFixed(3)})`;
      } else if (pulse.style.opacity !== "0") {
        pulse.style.opacity = "0";
      }

      const settled =
        Math.abs(tx - rx) < 0.08 &&
        Math.abs(ty - ry) < 0.08 &&
        Math.abs(targetRingScale - ringScale) < 0.002 &&
        pulseAlpha <= 0.01;

      if (settled) {
        raf = 0;
      } else {
        raf = requestAnimationFrame(loop);
      }
    };

    const wake = () => {
      if (raf === 0) {
        prev = performance.now();
        raf = requestAnimationFrame(loop);
      }
    };

    const onMove = (e: PointerEvent) => {
      tx = e.clientX;
      ty = e.clientY;
      if (!visible) {
        visible = true;
        rx = tx;
        ry = ty;
        dot.style.opacity = "1";
        ring.style.opacity = "1";
      }

      const target = (e.target as HTMLElement | null)?.closest<HTMLElement>("[data-magnetic]") ?? null;
      if (activeEl !== target) {
        if (activeEl) activeEl.style.transform = "";
        activeEl = target;
        activeRect = activeEl ? activeEl.getBoundingClientRect() : null;
      }

      if (activeEl && activeRect) {
        const cx = activeRect.left + activeRect.width * 0.5;
        const cy = activeRect.top + activeRect.height * 0.5;
        const dx = Math.max(-10, Math.min(10, (tx - cx) * 0.24));
        const dy = Math.max(-10, Math.min(10, (ty - cy) * 0.24));
        activeEl.style.transform = `translate3d(${dx.toFixed(1)}px, ${dy.toFixed(1)}px, 0)`;
        targetRingScale = 1.55;
      } else {
        targetRingScale = 1;
      }

      wake();
    };

    const onDown = (e: PointerEvent) => {
      tx = e.clientX;
      ty = e.clientY;
      pulseAlpha = 0.9;
      pulseScale = 0.45;
      targetRingScale = 0.82;
      wake();
    };

    const onUp = () => {
      targetRingScale = activeEl ? 1.55 : 1;
      wake();
    };

    const onLeave = () => {
      visible = false;
      dot.style.opacity = "0";
      ring.style.opacity = "0";
      if (activeEl) {
        activeEl.style.transform = "";
        activeEl = null;
        activeRect = null;
      }
      if (raf !== 0) {
        cancelAnimationFrame(raf);
        raf = 0;
      }
    };

    window.addEventListener("pointermove", onMove, { passive: true });
    window.addEventListener("pointerdown", onDown, { passive: true });
    window.addEventListener("pointerup", onUp, { passive: true });
    document.addEventListener("mouseleave", onLeave);

    return () => {
      if (raf !== 0) cancelAnimationFrame(raf);
      window.removeEventListener("pointermove", onMove);
      window.removeEventListener("pointerdown", onDown);
      window.removeEventListener("pointerup", onUp);
      document.removeEventListener("mouseleave", onLeave);
      if (activeEl) activeEl.style.transform = "";
    };
  }, []);

  return (
    <div aria-hidden="true" className="pointer-events-none fixed inset-0 z-[95] hidden md:block">
      <div
        ref={dotRef}
        className={`fixed left-0 top-0 h-2 w-2 rounded-full opacity-0 transition-[opacity,background-color] duration-300 will-change-transform ${
          isPaper ? "bg-[#0A0A0A]" : "bg-[#FFFFFF]"
        }`}
      />
      <div
        ref={ringRef}
        className={`fixed left-0 top-0 h-9 w-9 rounded-full border opacity-0 transition-[opacity,border-color] duration-300 will-change-transform ${
          isPaper ? "border-[#0A0B0B]/35" : "border-[#F5F5F7]/45"
        }`}
      />
      <div
        ref={pulseRef}
        className={`fixed left-0 top-0 h-14 w-14 rounded-full border opacity-0 transition-colors duration-300 will-change-transform ${
          isPaper ? "border-[#0A0A0A]" : "border-[#FFFFFF]"
        }`}
      />
    </div>
  );
}
