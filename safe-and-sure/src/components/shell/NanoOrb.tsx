"use client";

import { useEffect, useRef } from "react";
import { useShell } from "@/src/components/shell/ClientShell";

const PARTICLE_COUNT = 2000;
const ALPHA_TIERS = 3;
const COLOR_STOPS = 6;
const BATCH_COUNT = COLOR_STOPS * ALPHA_TIERS;

const DARK_PALETTE: ReadonlyArray<readonly [number, number, number]> = [
  [124, 240, 12],
  [91, 200, 5],
  [168, 250, 74],
  [215, 255, 168],
  [244, 250, 236],
  [54, 134, 4],
];

function clamp(v: number, min: number, max: number) {
  return Math.max(min, Math.min(max, v));
}

function smoothstep(edge0: number, edge1: number, x: number) {
  const t = clamp((x - edge0) / (edge1 - edge0), 0, 1);
  return t * t * (3 - 2 * t);
}

export function NanoOrb() {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const { lenisVelocityRef, lenisScrollRef, preloaderComplete } = useShell();

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext("2d");
    if (!ctx) return;

    const prefersReduced =
      typeof window !== "undefined" &&
      window.matchMedia?.("(prefers-reduced-motion: reduce)").matches;

    let W = window.innerWidth || 1440;
    let H = window.innerHeight || 900;
    let dpr = Math.min(window.devicePixelRatio || 1, 2.5);

    const resize = () => {
      W = window.innerWidth || 1440;
      H = window.innerHeight || 900;
      dpr = Math.min(window.devicePixelRatio || 1, 2.5);
      canvas.width = Math.round(W * dpr);
      canvas.height = Math.round(H * dpr);
      canvas.style.width = `${W}px`;
      canvas.style.height = `${H}px`;
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    };
    resize();

    // Deterministic seeded PRNG so grain distribution stays consistent across renders.
    let seed = 0x5a9e3b21;
    const rng = () => {
      seed = (seed * 1664525 + 1013904223) >>> 0;
      return seed / 4294967296;
    };

    // Normalized unit-disk coordinates + radial physics parameters per grain.
    const homeUx = new Float32Array(PARTICLE_COUNT);
    const homeUy = new Float32Array(PARTICLE_COUNT);
    const rNormArr = new Float32Array(PARTICLE_COUNT);
    const angleArr = new Float32Array(PARTICLE_COUNT);
    const phaseArr = new Float32Array(PARTICLE_COUNT);
    const sizeArr = new Float32Array(PARTICLE_COUNT);
    const springK = new Float32Array(PARTICLE_COUNT);
    const springD = new Float32Array(PARTICLE_COUNT);
    const dragArr = new Float32Array(PARTICLE_COUNT);
    const curlSign = new Float32Array(PARTICLE_COUNT);
    const colorIdx = new Uint8Array(PARTICLE_COUNT);
    const alphaTier = new Uint8Array(PARTICLE_COUNT);

    // Live per-particle physics state (screen-space px & px/s).
    const px = new Float32Array(PARTICLE_COUNT);
    const py = new Float32Array(PARTICLE_COUNT);
    const vx = new Float32Array(PARTICLE_COUNT);
    const vy = new Float32Array(PARTICLE_COUNT);

    // Zero-GC draw batch storage.
    const dotBatches: number[][] = Array.from({ length: BATCH_COUNT }, () => []);
    const streakBatches: number[][] = Array.from({ length: BATCH_COUNT }, () => []);
    const colorStrings: string[] = new Array(BATCH_COUNT).fill("");

    const GOLDEN_ANGLE = 2.399963229728653;

    for (let i = 0; i < PARTICLE_COUNT; i++) {
      // Slightly denser near center for a cohesive semi-solid core.
      const u = (i + 0.35 + rng() * 0.45) / PARTICLE_COUNT;
      const rNorm = Math.pow(u, 0.52) * 1.05;
      const theta = i * GOLDEN_ANGLE + (rng() - 0.5) * 0.14;

      homeUx[i] = Math.cos(theta) * rNorm;
      homeUy[i] = Math.sin(theta) * rNorm;
      rNormArr[i] = rNorm;
      angleArr[i] = theta;
      phaseArr[i] = rng() * Math.PI * 2;
      curlSign[i] = rng() > 0.5 ? 1 : -1;

      if (rNorm < 0.5) {
        // Core: very stiff, tightly coupled to sphere body.
        springK[i] = 175 + rng() * 65;
        springD[i] = 24 + rng() * 4;
        dragArr[i] = 0.08;
        sizeArr[i] = 0.78 + rng() * 0.57;
        colorIdx[i] = rng() < 0.55 ? 0 : rng() < 0.8 ? 1 : 3;
        alphaTier[i] = 2;
      } else if (rNorm < 0.82) {
        // Mid shell: moderate compliance, slight wake separation.
        const t = (rNorm - 0.5) / 0.32;
        springK[i] = 135 - t * 65 + (rng() - 0.5) * 14;
        springD[i] = 18 - t * 6 + (rng() - 0.5) * 2;
        dragArr[i] = 0.35 + t * 0.4;
        sizeArr[i] = 0.68 + rng() * 0.50;
        colorIdx[i] = Math.min(5, Math.floor(rng() * 5));
        alphaTier[i] = rng() < 0.6 ? 2 : 1;
      } else {
        // Outer corona: low stiffness, high scroll drag -> streaks cleanly behind.
        const t = clamp((rNorm - 0.82) / 0.23, 0, 1);
        springK[i] = 58 - t * 38 + (rng() - 0.5) * 10;
        springD[i] = 10.5 - t * 5.0 + (rng() - 0.5) * 1.5;
        dragArr[i] = 0.9 + t * 0.95;
        sizeArr[i] = 0.60 + rng() * 0.45;
        colorIdx[i] = rng() < 0.3 ? 2 : rng() < 0.65 ? 4 : 5;
        alphaTier[i] = rng() < 0.35 ? 1 : 0;
      }
    }

    // Center spring state anchored directly inside viewport center.
    let orbX = W * 0.5;
    let orbY = H * 0.5;
    let orbVx = 0;
    let orbVy = 0;
    let physicsInitialized = false;

    let pointerX = -9999;
    let pointerY = -9999;
    let pointerActive = false;
    let smoothScrollVel = 0;
    let lastSy = window.scrollY || 0;
    let currentVisibility = preloaderComplete ? 1 : 0;
    let swirlTime = 0;
    let frameId = 0;
    let lastTime = performance.now();

    const onPointerMove = (e: PointerEvent) => {
      pointerX = e.clientX;
      pointerY = e.clientY;
      pointerActive = true;
    };
    const onPointerLeave = () => {
      pointerActive = false;
    };

    window.addEventListener("resize", resize, { passive: true });
    window.addEventListener("pointermove", onPointerMove, { passive: true });
    window.addEventListener("pointerleave", onPointerLeave, { passive: true });

    const tick = (now: number) => {
      frameId = window.requestAnimationFrame(tick);

      const rawDt = Math.min(0.033, Math.max(0.001, (now - lastTime) / 1000));
      lastTime = now;

      const sy = lenisScrollRef.current ?? window.scrollY ?? 0;
      const frameScrollDelta = sy - lastSy;
      lastSy = sy;
      const rawVel =
        lenisVelocityRef.current !== undefined && Math.abs(lenisVelocityRef.current) > 0.01
          ? lenisVelocityRef.current
          : frameScrollDelta / Math.max(0.008, rawDt) / 60;
      smoothScrollVel += (rawVel - smoothScrollVel) * clamp(rawDt * 12, 0.05, 1);

      swirlTime += prefersReduced ? 0 : rawDt * (0.75 + Math.min(1.8, Math.abs(smoothScrollVel) * 0.045));

      // Section awareness: tighten weave inside Act 3 gallery, duck during Act 4 full-screen video.
      let projectsFactor = 0;
      const act3 = document.getElementById("act3-projects");
      if (act3) {
        const r3 = act3.getBoundingClientRect();
        const centerView = H * 0.5;
        if (r3.top < centerView && r3.bottom > centerView) {
          projectsFactor = 1;
        }
      }

      let videoDuck = 0;
      const act4 = document.getElementById("act4-depth");
      if (act4) {
        const r4 = act4.getBoundingClientRect();
        const maxPin = Math.max(1, r4.height - H);
        const pin4 = -r4.top / maxPin;
        if (pin4 > 0.08 && pin4 < 0.96) {
          const fadeIn = smoothstep(0.1, 0.19, pin4);
          const fadeOut = 1 - smoothstep(0.83, 0.94, pin4);
          videoDuck = fadeIn * fadeOut;
        }
      }

      const targetVis = (preloaderComplete ? 1 : 0) * (1 - videoDuck);
      currentVisibility += (targetVis - currentVisibility) * clamp(rawDt * 9, 0.05, 1);

      if (currentVisibility < 0.015) {
        ctx.clearRect(0, 0, W, H);
        return;
      }

      // Slightly larger compact semi-solid sphere radius (~56px at 1440x900).
      const R = Math.max(36, Math.min(62, Math.min(W, H) * 0.062));

      // Center-anchored dynamic weave inside viewport.
      const defaultWeave = Math.min(W * 0.14, 185);
      const narrowWeave = Math.min(W * 0.04, 52);
      const weaveAmp = defaultWeave + (narrowWeave - defaultWeave) * projectsFactor;

      const targetX =
        W * 0.5 + Math.sin(sy * 0.0022 + swirlTime * 0.55) * weaveAmp;
      const targetY =
        H * 0.5 +
        Math.sin(sy * 0.003 + swirlTime * 0.42) * Math.min(H * 0.11, 90) +
        clamp(smoothScrollVel * 1.35, -68, 68);

      if (!physicsInitialized) {
        orbX = targetX;
        orbY = targetY;
        const rot = swirlTime * 0.45;
        const cosR = Math.cos(rot);
        const sinR = Math.sin(rot);
        for (let i = 0; i < PARTICLE_COUNT; i++) {
          const hx = homeUx[i] * cosR - homeUy[i] * sinR;
          const hy = homeUx[i] * sinR + homeUy[i] * cosR;
          px[i] = orbX + hx * R;
          py[i] = orbY + hy * R;
          vx[i] = 0;
          vy[i] = 0;
        }
        physicsInitialized = true;
      }

      // Two sub-steps keep stiff core springs (k up to 240) rock-solid.
      const substeps = 2;
      const subDt = rawDt / substeps;
      const centerStiffness = 65;
      const centerDamping = 16;

      // Scroll-induced momentum pushes particles in opposite direction of scroll.
      const baseScrollForceY = prefersReduced
        ? 0
        : -clamp(smoothScrollVel * 32, -1450, 1450);
      const scrollIntensity = Math.abs(baseScrollForceY);

      const rotAngle = prefersReduced ? 0 : swirlTime * 0.52;
      const cosR = Math.cos(rotAngle);
      const sinR = Math.sin(rotAngle);

      const pointerRadius = 115;
      const pointerRadiusSq = pointerRadius * pointerRadius;

      for (let step = 0; step < substeps; step++) {
        // Critically-damped center spring.
        const axCenter = (targetX - orbX) * centerStiffness - orbVx * centerDamping;
        const ayCenter = (targetY - orbY) * centerStiffness - orbVy * centerDamping;
        orbVx += axCenter * subDt;
        orbVy += ayCenter * subDt;
        orbX += orbVx * subDt;
        orbY += orbVy * subDt;

        const isLastStep = step === substeps - 1;
        if (isLastStep) {
          for (let b = 0; b < BATCH_COUNT; b++) {
            dotBatches[b].length = 0;
            streakBatches[b].length = 0;
          }
        }

        for (let i = 0; i < PARTICLE_COUNT; i++) {
          const ux = homeUx[i];
          const uy = homeUy[i];

          // Subtle organic micro-breathing around rotated spherical rest position.
          const breath =
            prefersReduced
              ? 1
              : 1 + Math.sin(swirlTime * 2.1 + phaseArr[i]) * 0.045 * rNormArr[i];
          const rx = (ux * cosR - uy * sinR) * R * breath;
          const ry = (ux * sinR + uy * cosR) * R * breath;
          const restX = orbX + rx;
          const restY = orbY + ry;

          let fx = (restX - px[i]) * springK[i] - vx[i] * springD[i];
          let fy = (restY - py[i]) * springK[i] - vy[i] * springD[i];

          // Scroll wake drag: outer grains trail behind core into a soft comet streak.
          const drag = dragArr[i];
          fy += baseScrollForceY * drag;
          if (scrollIntensity > 20) {
            fx +=
              Math.sin(angleArr[i] * 2.0 + swirlTime * 2.4 + phaseArr[i]) *
              curlSign[i] *
              scrollIntensity *
              0.14 *
              drag;
          }

          // Localized pointer disturbance ripple.
          if (pointerActive && !prefersReduced) {
            const dxp = px[i] - pointerX;
            const dyp = py[i] - pointerY;
            const dSq = dxp * dxp + dyp * dyp;
            if (dSq > 1 && dSq < pointerRadiusSq) {
              const dist = Math.sqrt(dSq);
              const falloff = 1 - dist / pointerRadius;
              const push = falloff * falloff * 1850;
              fx += (dxp / dist) * push;
              fy += (dyp / dist) * push;
            }
          }

          vx[i] += fx * subDt;
          vy[i] += fy * subDt;
          px[i] += vx[i] * subDt;
          py[i] += vy[i] * subDt;

          // Safety leash so extreme synthetic scroll spikes never scatter grains offscreen.
          const offX = px[i] - orbX;
          const offY = py[i] - orbY;
          const maxOffset = R * 4.8;
          if (offX * offX + offY * offY > maxOffset * maxOffset) {
            const dist = Math.hypot(offX, offY) || 1;
            px[i] = orbX + (offX / dist) * maxOffset;
            py[i] = orbY + (offY / dist) * maxOffset;
            vx[i] *= 0.65;
            vy[i] *= 0.65;
          }

          if (isLastStep) {
            const batchIdx = colorIdx[i] * ALPHA_TIERS + alphaTier[i];
            dotBatches[batchIdx].push(i);
            const speed2 = vx[i] * vx[i] + vy[i] * vy[i];
            if (speed2 > 14000) {
              streakBatches[batchIdx].push(i);
            }
          }
        }
      }

      // Compute dark-polarity palette colors once per frame (white backdrop wave occludes naturally at z-[2]).
      const baseAlphas = [0.42 * currentVisibility, 0.72 * currentVisibility, 0.96 * currentVisibility];
      for (let c = 0; c < COLOR_STOPS; c++) {
        const [r, g, b] = DARK_PALETTE[c];
        for (let a = 0; a < ALPHA_TIERS; a++) {
          colorStrings[c * ALPHA_TIERS + a] = `rgba(${r},${g},${b},${baseAlphas[a].toFixed(3)})`;
        }
      }

      ctx.clearRect(0, 0, W, H);

      // Semi-solid inner core radial glow so center reads tactile and solid rather than hollow mesh.
      const coreGrad = ctx.createRadialGradient(orbX, orbY, 0, orbX, orbY, R * 0.92);
      const centerAlpha = 0.38 * currentVisibility;
      const midAlpha = 0.14 * currentVisibility;
      coreGrad.addColorStop(0, `rgba(91,200,5,${centerAlpha.toFixed(3)})`);
      coreGrad.addColorStop(0.55, `rgba(91,200,5,${midAlpha.toFixed(3)})`);
      coreGrad.addColorStop(1, "rgba(91,200,5,0)");
      ctx.fillStyle = coreGrad;
      ctx.beginPath();
      ctx.arc(orbX, orbY, R * 0.92, 0, Math.PI * 2);
      ctx.fill();

      // Render velocity-aligned trailing micro-streaks behind fast particles.
      ctx.lineCap = "round";
      ctx.lineWidth = 1.15;
      for (let b = 0; b < BATCH_COUNT; b++) {
        const sList = streakBatches[b];
        if (sList.length === 0) continue;
        ctx.strokeStyle = colorStrings[b];
        ctx.beginPath();
        for (let k = 0; k < sList.length; k++) {
          const i = sList[k];
          const x = px[i];
          const y = py[i];
          let tx = -vx[i] * 0.022;
          let ty = -vy[i] * 0.022;
          const tLen = Math.hypot(tx, ty);
          if (tLen > 28) {
            const scale = 28 / tLen;
            tx *= scale;
            ty *= scale;
          }
          ctx.moveTo(x, y);
          ctx.lineTo(x + tx, y + ty);
        }
        ctx.stroke();
      }

      // Render batched crisp nano grains.
      for (let b = 0; b < BATCH_COUNT; b++) {
        const dList = dotBatches[b];
        if (dList.length === 0) continue;
        ctx.fillStyle = colorStrings[b];
        ctx.beginPath();
        for (let k = 0; k < dList.length; k++) {
          const i = dList[k];
          const x = px[i];
          const y = py[i];
          const rad = sizeArr[i];
          ctx.moveTo(x + rad, y);
          ctx.arc(x, y, rad, 0, Math.PI * 2);
        }
        ctx.fill();
      }
    };

    frameId = window.requestAnimationFrame(tick);

    return () => {
      window.cancelAnimationFrame(frameId);
      window.removeEventListener("resize", resize);
      window.removeEventListener("pointermove", onPointerMove);
      window.removeEventListener("pointerleave", onPointerLeave);
    };
  }, [lenisScrollRef, lenisVelocityRef, preloaderComplete]);

  return (
    <canvas
      ref={canvasRef}
      aria-hidden="true"
      className="pointer-events-none fixed inset-0 z-[1] h-full w-full"
    />
  );
}
