"use client";

import { Canvas, useFrame, useThree } from "@react-three/fiber";
import { useEffect, useRef, useState } from "react";
import * as THREE from "@/node_modules/@types/three";
import { ACT4_DEPTH } from "@/src/content/site-data";
import { usePerfTier } from "@/src/lib/perf-tier";

const SHADOW_PAD = 28;

const ACT4_JELLY_VERT = /* glsl */ `
  uniform float uSpringX;
  uniform float uSpringY;

  varying vec2 vUv;

  void main() {
    vUv = uv;
    vec3 pos = position;

    float sx = sin(uv.x * 3.14159265);
    float sy = sin(uv.y * 3.14159265);

    // Very subtle parabolic jelly shear during side entry & full-screen expansion
    float shearX = (sy - 0.5) * clamp(uSpringX, -0.14, 0.14) * 0.08;
    float bowY = (sx - 0.5) * clamp(uSpringY, -0.08, 0.08) * 0.05;

    pos.x += shearX;
    pos.y += bowY;
    pos.z += sx * sy * (abs(uSpringX) + abs(uSpringY)) * 2.2;

    gl_Position = projectionMatrix * modelViewMatrix * vec4(pos, 1.0);
  }
`;

const ACT4_JELLY_FRAG = /* glsl */ `
  precision highp float;

  uniform sampler2D uMap;
  uniform vec2 uPlaneSize;
  uniform vec2 uCardSize;
  uniform vec2 uTexSize;
  uniform float uRadiusPx;
  uniform float uAlpha;
  uniform float uShadowOpacity;
  uniform float uFullProgress;

  varying vec2 vUv;

  float sdRoundBox(vec2 p, vec2 b, float r) {
    vec2 q = abs(p) - b + r;
    return min(max(q.x, q.y), 0.0) + length(max(q, 0.0)) - r;
  }

  vec2 coverUv(vec2 uv, vec2 planeRes, vec2 texRes) {
    float planeAspect = planeRes.x / max(planeRes.y, 1.0);
    float texAspect = texRes.x / max(texRes.y, 1.0);
    vec2 scale = vec2(1.0);
    if (planeAspect > texAspect) {
      scale.y = texAspect / planeAspect;
    } else {
      scale.x = planeAspect / texAspect;
    }
    return (uv - 0.5) * scale + 0.5;
  }

  void main() {
    vec2 pxPos = (vUv - 0.5) * uPlaneSize;
    vec2 cardUv = pxPos / max(uCardSize, vec2(1.0)) + 0.5;
    vec2 baseUv = coverUv(cardUv, uCardSize, uTexSize);
    vec3 col = texture2D(uMap, clamp(baseUv, 0.001, 0.999)).rgb;

    // Gentle bottom readability gradient fades in once video expands full-screen for HUD legibility
    float botGrad = smoothstep(0.32, 0.0, cardUv.y) * 0.42 * uFullProgress;
    col *= (1.0 - botGrad);

    float dist = sdRoundBox(pxPos, uCardSize * 0.5, uRadiusPx);
    float cardAlpha = 1.0 - smoothstep(-1.2, 1.2, dist);

    // Subtle 1px hairline border while resting as a gallery card on light paper
    float rim = smoothstep(-2.2, -0.8, dist) * (1.0 - smoothstep(-0.8, 0.5, dist));
    col = mix(col, vec3(0.04, 0.04, 0.04), rim * 0.14 * uShadowOpacity);

    // Soft feathered drop shadow beneath the chip card that fades smoothly to 0 when full-screen
    float shadowAlpha = 0.0;
    if (uShadowOpacity > 0.005) {
      vec2 shadowPos = pxPos - vec2(0.0, -10.0);
      float shadowDist = sdRoundBox(shadowPos, uCardSize * 0.5, uRadiusPx);
      vec2 edgeClear = (uPlaneSize * 0.5) - abs(pxPos);
      float outerFade = smoothstep(0.0, 14.0, min(edgeClear.x, edgeClear.y));
      shadowAlpha = exp(-max(shadowDist, 0.0) * 0.10) * 0.16 * outerFade * uShadowOpacity;
    }

    vec3 shadowCol = vec3(0.039, 0.055, 0.047);
    float outAlpha = cardAlpha + shadowAlpha * (1.0 - cardAlpha);
    vec3 outCol = outAlpha > 0.001
      ? (col * cardAlpha + shadowCol * shadowAlpha * (1.0 - cardAlpha)) / outAlpha
      : vec3(0.0);

    float finalAlpha = outAlpha * uAlpha;
    if (finalAlpha < 0.003) discard;

    gl_FragColor = vec4(outCol, finalAlpha);
  }
`;

interface CachedLayout {
  secDocTop: number;
  secHeight: number;
  slotRelLeft: number;
  slotRelTop: number;
  slotW: number;
  slotH: number;
  valid: boolean;
}

interface Act4GpuState {
  orthoScene: THREE.Scene;
  orthoCam: THREE.OrthographicCamera;
  geo: THREE.PlaneGeometry;
  mat: THREE.ShaderMaterial;
  mesh: THREE.Mesh<THREE.PlaneGeometry, THREE.ShaderMaterial>;
  posterTex: THREE.Texture;
  videoTex: THREE.VideoTexture | null;
  sectionEl: HTMLElement | null;
  stageEl: HTMLElement | null;
  slotEl: HTMLElement | null;
  introEl: HTMLElement | null;
  hudEl: HTMLElement | null;
  barEl: HTMLElement | null;
  pctEl: HTMLElement | null;
  dirEl: HTMLElement | null;
  exitCueEl: HTMLElement | null;
  texSize: { w: number; h: number };
  initialized: boolean;
  cx: number;
  vx: number;
  cy: number;
  vy: number;
  cw: number;
  vw: number;
  ch: number;
  vh: number;
  springY: number;
  velSpringY: number;
  playbackSpeed: number;
  displayTime: number;
  lastPct: number;
  lastDirText: string;
  lastChapIdx: number;
  lastIntroOpacity: string;
  lastIntroTransform: string;
  lastHudOpacity: string;
  lastCueOpacity: string;
  lastCueTransform: string;
  lastBarScale: string;
  drawnFrames: number;
  readyFired: boolean;
}

function driveSeek(
  vid: HTMLVideoElement,
  displayTime: number,
  seeking: { active: boolean; startedAt: number },
  duration: number
) {
  if (
    !vid.seeking &&
    !seeking.active &&
    Math.abs(displayTime - vid.currentTime) >= 0.035
  ) {
    seeking.active = true;
    seeking.startedAt = performance.now();
    vid.currentTime = THREE.MathUtils.clamp(displayTime, 0, Math.max(duration - 0.04, 0));
  }
}

function Act4Director({
  active,
  videoElRef,
  lenisVelocityRef,
  lenisScrollRef,
  onReady,
  onChapterChange,
}: {
  active: boolean;
  videoElRef: React.RefObject<HTMLVideoElement | null>;
  lenisVelocityRef: React.RefObject<number>;
  lenisScrollRef: React.RefObject<number>;
  onReady: () => void;
  onChapterChange: (chapterIdx: number) => void;
}) {
  const { size } = useThree();
  const gpuRef = useRef<Act4GpuState | null>(null);
  const layoutRef = useRef<CachedLayout>({
    secDocTop: 0,
    secHeight: 0,
    slotRelLeft: 0,
    slotRelTop: 0,
    slotW: 600,
    slotH: 375,
    valid: false,
  });
  const prevSyRef = useRef(0);
  const seekingRef = useRef({ active: false, startedAt: 0 });
  const playPendingRef = useRef(false);
  const playStartedAtRef = useRef(0);
  const manualUntilRef = useRef(0);
  const lastAdvanceRef = useRef({ t: 0, at: 0 });
  const measureRef = useRef<(() => void) | null>(null);
  const invalidFramesRef = useRef(0);
  const offscreenSideRef = useRef<"none" | "above" | "below">("none");
  const needsSyncSyRef = useRef(true);
  const wasClearedOffscreenRef = useRef(false);
  const onReadyRef = useRef(onReady);
  const onChapterChangeRef = useRef(onChapterChange);

  useEffect(() => {
    onReadyRef.current = onReady;
  }, [onReady]);

  useEffect(() => {
    onChapterChangeRef.current = onChapterChange;
  }, [onChapterChange]);

  useEffect(() => {
    if (active) {
      needsSyncSyRef.current = true;
      wasClearedOffscreenRef.current = false;
      return;
    }
    // The render loop stops when inactive, so its own offscreen branch may never run: pause the
    // video here and record which side we left from so re-entry can restore state correctly.
    const vid = videoElRef.current;
    if (vid && !vid.paused) vid.pause();
    playPendingRef.current = false;
    const layout = layoutRef.current;
    if (layout.valid) {
      const sy = lenisScrollRef.current ?? window.scrollY;
      const sectionIsBelowViewport = layout.secDocTop - sy > 0;
      offscreenSideRef.current = sectionIsBelowViewport ? "above" : "below";
      if (sectionIsBelowViewport && gpuRef.current) {
        gpuRef.current.initialized = false;
      }
    }
    needsSyncSyRef.current = true;
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [active]);

  useEffect(() => {
    const w = size.width || 1440;
    const h = size.height || 900;
    prevSyRef.current = lenisScrollRef.current ?? window.scrollY;

    const orthoScene = new THREE.Scene();
    const orthoCam = new THREE.OrthographicCamera(
      -w * 0.5,
      w * 0.5,
      h * 0.5,
      -h * 0.5,
      -500,
      500
    );
    const geo = new THREE.PlaneGeometry(1, 1, 24, 24);

    const texSize = { w: 1280, h: 720 };
    const loader = new THREE.TextureLoader();
    const posterTex = loader.load(ACT4_DEPTH.posterSrc, (loaded) => {
      const img = loaded.image as HTMLImageElement | undefined;
      if (img && img.naturalWidth) {
        texSize.w = img.naturalWidth;
        texSize.h = img.naturalHeight;
      }
    });
    posterTex.colorSpace = THREE.NoColorSpace;
    posterTex.minFilter = THREE.LinearFilter;
    posterTex.magFilter = THREE.LinearFilter;
    posterTex.generateMipmaps = false;

    const mat = new THREE.ShaderMaterial({
      vertexShader: ACT4_JELLY_VERT,
      fragmentShader: ACT4_JELLY_FRAG,
      uniforms: {
        uMap: { value: posterTex },
        uPlaneSize: { value: new THREE.Vector2(600 + SHADOW_PAD * 2, 375 + SHADOW_PAD * 2) },
        uCardSize: { value: new THREE.Vector2(600, 375) },
        uTexSize: { value: new THREE.Vector2(1280, 720) },
        uRadiusPx: { value: 22 },
        uAlpha: { value: 0 },
        uShadowOpacity: { value: 1 },
        uFullProgress: { value: 0 },
        uSpringX: { value: 0 },
        uSpringY: { value: 0 },
      },
      transparent: true,
      depthTest: false,
      depthWrite: false,
    });

    const mesh = new THREE.Mesh(geo, mat);
    mesh.frustumCulled = false;
    orthoScene.add(mesh);

    const sectionEl = document.getElementById("act4-depth");
    const stageEl = sectionEl?.querySelector<HTMLElement>("[data-act4-stage]") ?? null;
    const slotEl = sectionEl?.querySelector<HTMLElement>("[data-act4-slot]") ?? null;
    const videoEl = videoElRef.current ?? sectionEl?.querySelector<HTMLVideoElement>("video") ?? null;
    const introEl = sectionEl?.querySelector<HTMLElement>("[data-act4-intro]") ?? null;
    const hudEl = sectionEl?.querySelector<HTMLElement>("[data-act4-hud]") ?? null;
    const barEl = sectionEl?.querySelector<HTMLElement>("[data-act4-bar]") ?? null;
    const pctEl = sectionEl?.querySelector<HTMLElement>("[data-act4-pct]") ?? null;
    const dirEl = sectionEl?.querySelector<HTMLElement>("[data-act4-dir]") ?? null;
    const exitCueEl = sectionEl?.querySelector<HTMLElement>("[data-act4-exit-cue]") ?? null;

    const measureLayout = () => {
      if (!sectionEl || !stageEl || !slotEl) return;
      const sy = window.scrollY;
      const secRect = sectionEl.getBoundingClientRect();
      const stageRect = stageEl.getBoundingClientRect();
      const slotRect = slotEl.getBoundingClientRect();
      layoutRef.current = {
        secDocTop: secRect.top + sy,
        secHeight: secRect.height,
        slotRelLeft: slotRect.left - stageRect.left,
        slotRelTop: slotRect.top - stageRect.top,
        slotW: slotRect.width,
        slotH: slotRect.height,
        valid: secRect.height >= 4 && slotRect.width >= 4 && slotRect.height >= 4,
      };
    };

    const g: Act4GpuState = {
      orthoScene,
      orthoCam,
      geo,
      mat,
      mesh,
      posterTex,
      videoTex: null,
      sectionEl,
      stageEl,
      slotEl,
      introEl,
      hudEl,
      barEl,
      pctEl,
      dirEl,
      exitCueEl,
      texSize,
      initialized: false,
      cx: 0,
      vx: 0,
      cy: 0,
      vy: 0,
      cw: 600,
      vw: 0,
      ch: 375,
      vh: 0,
      springY: 0,
      velSpringY: 0,
      playbackSpeed: 0,
      displayTime: 0,
      lastPct: -1,
      lastDirText: "",
      lastChapIdx: 0,
      lastIntroOpacity: "",
      lastIntroTransform: "",
      lastHudOpacity: "",
      lastCueOpacity: "",
      lastCueTransform: "",
      lastBarScale: "",
      drawnFrames: 0,
      readyFired: false,
    };
    gpuRef.current = g;
    measureLayout();

    let roRaf = 0;
    const scheduleMeasure = () => {
      if (roRaf !== 0) return;
      roRaf = requestAnimationFrame(() => {
        roRaf = 0;
        measureLayout();
      });
    };

    const resizeObs = new ResizeObserver(scheduleMeasure);
    resizeObs.observe(document.body);
    window.addEventListener("resize", scheduleMeasure, { passive: true });
    const t250 = window.setTimeout(measureLayout, 250);
    document.fonts?.ready.then(measureLayout).catch(() => {});

    const onSeeked = () => {
      seekingRef.current.active = false;
      if (g.videoTex) {
        g.videoTex.needsUpdate = true;
      }
    };
    const onLoadedData = () => {
      if (g.videoTex) {
        g.videoTex.needsUpdate = true;
      }
    };
    measureRef.current = measureLayout;
    videoEl?.addEventListener("seeked", onSeeked);
    videoEl?.addEventListener("loadeddata", onLoadedData);
    videoEl?.addEventListener("canplay", onLoadedData);

    return () => {
      if (roRaf !== 0) cancelAnimationFrame(roRaf);
      window.clearTimeout(t250);
      resizeObs.disconnect();
      window.removeEventListener("resize", scheduleMeasure);
      measureRef.current = null;
      videoEl?.pause();
      playPendingRef.current = false;
      videoEl?.removeEventListener("seeked", onSeeked);
      videoEl?.removeEventListener("loadeddata", onLoadedData);
      videoEl?.removeEventListener("canplay", onLoadedData);
      gpuRef.current = null;
      if (introEl) {
        introEl.style.opacity = "";
        introEl.style.transform = "";
      }
      if (hudEl) {
        hudEl.style.opacity = "";
      }
      if (barEl) {
        barEl.style.transform = "";
      }
      if (exitCueEl) {
        exitCueEl.style.opacity = "";
        exitCueEl.style.transform = "";
      }
      geo.dispose();
      mat.dispose();
      posterTex.dispose();
      g.videoTex?.dispose();
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  useEffect(() => {
    const g = gpuRef.current;
    if (!g) return;
    const w = size.width || 1440;
    const h = size.height || 900;
    g.orthoCam.left = -w * 0.5;
    g.orthoCam.right = w * 0.5;
    g.orthoCam.top = h * 0.5;
    g.orthoCam.bottom = -h * 0.5;
    g.orthoCam.updateProjectionMatrix();
  }, [size.width, size.height]);

  useFrame((state, dtRaw) => {
    const g = gpuRef.current;
    const layout = layoutRef.current;
    if (!g) return;
    if (!layout.valid) {
      // Layout measurement can fail if it ran before fonts/images settled: keep retrying.
      invalidFramesRef.current += 1;
      if (invalidFramesRef.current % 20 === 1) measureRef.current?.();
      return;
    }

    const renderer = state.gl;
    const dt = Math.min(dtRaw, 0.033);
    const W = size.width || 1440;
    const H = size.height || 900;
    const sy = lenisScrollRef.current ?? window.scrollY;

    const secTop = layout.secDocTop - sy;
    const secBottom = secTop + layout.secHeight;

    const vid = videoElRef.current;
    if (vid && vid.readyState >= 2) {
      if (!g.videoTex) {
        const vTex = new THREE.VideoTexture(vid);
        vTex.colorSpace = THREE.NoColorSpace;
        vTex.minFilter = THREE.LinearFilter;
        vTex.magFilter = THREE.LinearFilter;
        vTex.generateMipmaps = false;
        g.videoTex = vTex;
        g.mat.uniforms.uMap.value = vTex;
      }
      if (vid.videoWidth > 0) {
        g.texSize.w = vid.videoWidth;
        g.texSize.h = vid.videoHeight;
      }
    }

    if (secBottom < -H * 0.35 || secTop > H * 1.35) {
      g.mesh.visible = false;
      if (vid && !vid.paused) {
        vid.pause();
      }
      playPendingRef.current = false;
      offscreenSideRef.current = secTop > H * 1.35 ? "above" : "below";
      needsSyncSyRef.current = true;
      if (secTop > H * 1.35) {
        g.initialized = false;
      }
      if (!wasClearedOffscreenRef.current) {
        renderer.clear(true, true, false);
        wasClearedOffscreenRef.current = true;
      }
      return;
    }

    wasClearedOffscreenRef.current = false;
    g.mesh.visible = true;

    if (needsSyncSyRef.current) {
      prevSyRef.current = sy;
      needsSyncSyRef.current = false;
    }

    const dy = sy - prevSyRef.current;
    const frameVel = dt > 0.001 ? dy / dt : 0;
    prevSyRef.current = sy;
    const scrollVel = (lenisVelocityRef.current ?? 0) * 18.0 + frameVel * 0.35;

    const scrollable = Math.max(layout.secHeight - H, 1);
    const pinProgress = THREE.MathUtils.clamp(-secTop / scrollable, 0, 1);

    // Pre-pin side jelly entrance from left
    let sideOffsetX = 0;
    let entryAlpha = 1;
    if (secTop > 0) {
      const enterRaw = THREE.MathUtils.clamp((H * 1.05 - secTop) / (H * 0.85), 0, 1);
      const enterEased = 1 - Math.pow(1 - enterRaw, 2.4);
      sideOffsetX = -(1 - enterEased) * (W * 0.36);
      entryAlpha = THREE.MathUtils.smoothstep(enterRaw, 0.02, 0.24);
    }

    // Phase 1 (pinProgress 0 -> 0.18): Fluid jelly expansion from left chip card to full screen
    // Phase 3 (pinProgress 0.84 -> 1.00): Detach into rounded floating card mirroring Act 1 -> Act 2
    const expandRaw = THREE.MathUtils.clamp(pinProgress / 0.18, 0, 1);
    const expandT = expandRaw * expandRaw * (3 - 2 * expandRaw);
    const detachRaw = THREE.MathUtils.clamp((pinProgress - 0.84) / 0.16, 0, 1);
    const detachT = detachRaw * detachRaw * (3 - 2 * detachRaw);
    const exitInset = detachT * 0.095;

    const slotCx = layout.slotRelLeft + layout.slotW * 0.5 - W * 0.5;
    const slotCy = -(layout.slotRelTop + layout.slotH * 0.5 - H * 0.5);
    const stageCx = 0;
    const stageCy = 0;

    const fullW = W * (1 - exitInset);
    const fullH = H * (1 - exitInset);
    const fullCy = stageCy + H * exitInset * 0.14;

    const targetCx = THREE.MathUtils.lerp(slotCx + sideOffsetX, stageCx, expandT);
    const targetCy = THREE.MathUtils.lerp(slotCy, fullCy, expandT);
    const targetW = THREE.MathUtils.lerp(layout.slotW, fullW, expandT);
    const targetH = THREE.MathUtils.lerp(layout.slotH, fullH, expandT);

    if (!g.initialized) {
      g.cx = targetCx;
      g.cy = targetCy;
      g.cw = targetW;
      g.ch = targetH;
      g.vx = 0;
      g.vy = 0;
      g.vw = 0;
      g.vh = 0;
      g.initialized = true;
    }

    // Near-critically damped geometry springs (smooth natural cushion settle, zero oscillation)
    const k = 92;
    const d = 15.6;

    const fx = (targetCx - g.cx) * k - g.vx * d;
    g.vx += fx * dt;
    g.cx += g.vx * dt;

    const fy = (targetCy - g.cy) * k - g.vy * d;
    g.vy += fy * dt;
    g.cy += g.vy * dt;

    const fw = (targetW - g.cw) * k - g.vw * d;
    g.vw += fw * dt;
    g.cw += g.vw * dt;

    const fh = (targetH - g.ch) * k - g.vh * d;
    g.vh += fh * dt;
    g.ch += g.vh * dt;

    const safeW = Math.max(g.cw, 1);
    const safeH = Math.max(g.ch, 1);
    const combinedVelX = g.vx + g.vw * 0.45;
    const springX = THREE.MathUtils.clamp((combinedVelX / safeW) * 0.45, -0.14, 0.14);

    const targetSpringY = THREE.MathUtils.clamp(
      scrollVel * 0.00005 + (g.vh / safeH) * 0.035,
      -0.08,
      0.08
    );
    const fyBow = (targetSpringY - g.springY) * 115 - g.velSpringY * 20.5;
    g.velSpringY += fyBow * dt;
    g.springY += g.velSpringY * dt;

    const radiusPx = 22 * (1 - expandT) + 26 * detachT;
    const shadowOpacity = 1 - THREE.MathUtils.smoothstep(expandT, 0.15, 0.75);
    const fullProgress = THREE.MathUtils.smoothstep(expandT, 0.55, 1.0);
    const cardW = safeW;
    const cardH = safeH;
    const pad = SHADOW_PAD * shadowOpacity;
    const planeW = cardW + pad * 2;
    const planeH = cardH + pad * 2;

    g.mesh.position.set(g.cx, g.cy, 0);
    g.mesh.scale.set(planeW, planeH, 1);

    const u = g.mat.uniforms;
    u.uPlaneSize.value.set(planeW, planeH);
    u.uCardSize.value.set(cardW, cardH);
    u.uTexSize.value.set(g.texSize.w, g.texSize.h);
    u.uRadiusPx.value = radiusPx;
    u.uAlpha.value = entryAlpha;
    u.uShadowOpacity.value = shadowOpacity;
    u.uFullProgress.value = fullProgress;
    u.uSpringX.value = springX;
    u.uSpringY.value = g.springY;

    // Phase 2: Hybrid native forward auto-playback + frame-aligned reverse seek
    const duration =
      vid && Number.isFinite(vid.duration) && vid.duration > 0 ? vid.duration : 22.5;
    const playRunwayPx = Math.max(scrollable * (0.96 - 0.18), 1);
    const secPerPx = duration / playRunwayPx;
    const scrollSpeed =
      dt > 0.001 ? THREE.MathUtils.clamp((dy / dt) * secPerPx, -8.0, 8.0) : 0;

    if (seekingRef.current.active && performance.now() - seekingRef.current.startedAt > 150) {
      seekingRef.current.active = false;
    }

    if (vid && vid.readyState >= 1) {
      const reenteredFromBelow = offscreenSideRef.current === "below";
      offscreenSideRef.current = "none";
      const nowMs = performance.now();

      if (pinProgress >= 0.12) {
        const runwayTime = THREE.MathUtils.clamp(
          ((pinProgress - 0.12) / (0.86 - 0.12)) * duration,
          0,
          Math.max(duration - 0.18, 0)
        );

        // Unlock from ended state cleanly when scrolling back up from Act 5 or inside runway.
        // (Only on a real upward scroll: a stationary viewer must not trigger an endless replay.)
        if (
          reenteredFromBelow ||
          (pinProgress < 0.84 && (vid.ended || vid.currentTime >= duration - 0.06) && dy < -0.5)
        ) {
          const targetTime = Math.min(runwayTime, Math.max(duration - 0.18, 0));
          if (!vid.paused) vid.pause();
          playPendingRef.current = false;
          seekingRef.current.active = true;
          seekingRef.current.startedAt = nowMs;
          vid.currentTime = targetTime;
          g.displayTime = targetTime;
          g.playbackSpeed = 0;
        }

        const BASE_CRUISE = 0.5;
        const scrollingUp = dy < -0.5 || scrollSpeed < -0.06;
        if (scrollingUp) {
          // Zero-lag reversal: drop positive cruise momentum immediately on upward scroll
          g.playbackSpeed = Math.min(g.playbackSpeed, 0);
        }
        const targetSpeed = scrollingUp
          ? Math.max(scrollSpeed, -5.0)
          : BASE_CRUISE + Math.min(Math.max(scrollSpeed, 0), 4.5);
        g.playbackSpeed += (targetSpeed - g.playbackSpeed) * (1 - Math.exp(-7.5 * dt));

        if (g.playbackSpeed >= 0.12) {
          if (vid.ended || vid.currentTime >= duration - 0.05) {
            // Hold cleanly on the final frame
            if (!vid.paused) {
              vid.pause();
            }
            playPendingRef.current = false;
            g.displayTime = duration;
          } else if (nowMs < manualUntilRef.current) {
            // Seek-driven fallback: native playback was rejected or stalled (autoplay policy,
            // low-power mode, decoder hiccup). Drive frames manually so it can never freeze.
            if (!vid.paused) vid.pause();
            playPendingRef.current = false;
            g.displayTime = THREE.MathUtils.clamp(
              g.displayTime + g.playbackSpeed * dt,
              0,
              duration
            );
            driveSeek(vid, g.displayTime, seekingRef.current, duration);
          } else {
            const targetRate = THREE.MathUtils.clamp(g.playbackSpeed, 0.3, 4.0);
            if (Math.abs(vid.playbackRate - targetRate) > 0.05) {
              vid.playbackRate = targetRate;
            }

            // A play() promise that never settles must not block playback forever
            if (playPendingRef.current && nowMs - playStartedAtRef.current > 1200) {
              playPendingRef.current = false;
              manualUntilRef.current = nowMs + 2500;
            }

            if (vid.paused && !vid.seeking && !playPendingRef.current) {
              playPendingRef.current = true;
              playStartedAtRef.current = nowMs;
              void vid
                .play()
                .then(() => {
                  playPendingRef.current = false;
                })
                .catch(() => {
                  playPendingRef.current = false;
                  manualUntilRef.current = performance.now() + 2500;
                });
            }

            // Stall watchdog: playing but the clock is not advancing
            if (!vid.paused && !vid.seeking && !seekingRef.current.active) {
              if (Math.abs(vid.currentTime - lastAdvanceRef.current.t) > 0.002) {
                lastAdvanceRef.current.t = vid.currentTime;
                lastAdvanceRef.current.at = nowMs;
              } else if (nowMs - lastAdvanceRef.current.at > 700) {
                manualUntilRef.current = nowMs + 2500;
                lastAdvanceRef.current.at = nowMs;
              }
            } else {
              lastAdvanceRef.current.at = nowMs;
            }

            if (!vid.seeking && !seekingRef.current.active) {
              g.displayTime = vid.currentTime;
            }
          }
        } else if (g.playbackSpeed < -0.08) {
          // Reverse mode: pause & step cleanly backwards clamped to [0, duration]
          if (!vid.paused) {
            vid.pause();
          }
          playPendingRef.current = false;
          g.displayTime = THREE.MathUtils.clamp(
            g.displayTime + g.playbackSpeed * dt,
            0,
            duration
          );
          driveSeek(vid, g.displayTime, seekingRef.current, duration);
        } else {
          if (!vid.paused) {
            vid.pause();
          }
          playPendingRef.current = false;
          if (!vid.seeking && !seekingRef.current.active) {
            g.displayTime = vid.currentTime;
          }
        }
      } else {
        if (!vid.paused) {
          vid.pause();
        }
        playPendingRef.current = false;
        g.playbackSpeed += (0 - g.playbackSpeed) * (1 - Math.exp(-7.5 * dt));
        if (vid.currentTime > 0.05 && !vid.seeking && !seekingRef.current.active) {
          seekingRef.current.active = true;
          seekingRef.current.startedAt = nowMs;
          vid.currentTime = 0;
          g.displayTime = 0;
        } else if (!vid.seeking && !seekingRef.current.active) {
          g.displayTime = vid.currentTime;
        }
      }
    }

    // Sync right-column editorial intro fade & HUD telemetry (only mutating DOM when values change)
    if (g.introEl) {
      const introAlphaStr = ((1 - THREE.MathUtils.smoothstep(expandT, 0.02, 0.55)) * entryAlpha).toFixed(3);
      const introTransStr = `translate3d(${(expandT * 44).toFixed(1)}px, 0, 0)`;
      if (introAlphaStr !== g.lastIntroOpacity) {
        g.lastIntroOpacity = introAlphaStr;
        g.introEl.style.opacity = introAlphaStr;
      }
      if (introTransStr !== g.lastIntroTransform) {
        g.lastIntroTransform = introTransStr;
        g.introEl.style.transform = introTransStr;
      }
    }

    const scrubRatio = duration > 0 ? THREE.MathUtils.clamp(g.displayTime / duration, 0, 1) : 0;

    if (g.hudEl) {
      const hudVisStr = (
        THREE.MathUtils.smoothstep(pinProgress, 0.17, 0.24) *
        (1 - THREE.MathUtils.smoothstep(pinProgress, 0.81, 0.88))
      ).toFixed(3);
      if (hudVisStr !== g.lastHudOpacity) {
        g.lastHudOpacity = hudVisStr;
        g.hudEl.style.opacity = hudVisStr;
      }
    }

    if (g.exitCueEl) {
      const cueVis = THREE.MathUtils.smoothstep(pinProgress, 0.85, 0.96);
      const cueVisStr = cueVis.toFixed(3);
      const cueTransStr = `translate3d(0, ${((1 - cueVis) * 16).toFixed(1)}px, 0)`;
      if (cueVisStr !== g.lastCueOpacity) {
        g.lastCueOpacity = cueVisStr;
        g.exitCueEl.style.opacity = cueVisStr;
      }
      if (cueTransStr !== g.lastCueTransform) {
        g.lastCueTransform = cueTransStr;
        g.exitCueEl.style.transform = cueTransStr;
      }
    }

    if (g.barEl) {
      const barScaleStr = `scaleX(${scrubRatio.toFixed(4)})`;
      if (barScaleStr !== g.lastBarScale) {
        g.lastBarScale = barScaleStr;
        g.barEl.style.transform = barScaleStr;
      }
    }

    const pctInt = Math.round(scrubRatio * 100);
    if (g.pctEl && pctInt !== g.lastPct) {
      g.lastPct = pctInt;
      g.pctEl.textContent = `${pctInt.toString().padStart(2, "0")}%`;
    }

    const atEnd =
      Boolean(vid && (vid.ended || g.displayTime >= duration - 0.06)) &&
      g.playbackSpeed >= 0;

    const dirLabel = atEnd
      ? "End · Scroll up to reverse"
      : g.playbackSpeed < -0.15
      ? `Reversing · ${Math.abs(g.playbackSpeed).toFixed(1)}×`
      : g.playbackSpeed > 0.85
      ? `Scrolling · ${g.playbackSpeed.toFixed(1)}×`
      : `Auto-cruising · ${Math.max(g.playbackSpeed, 0.1).toFixed(1)}×`;
    if (g.dirEl && dirLabel !== g.lastDirText) {
      g.lastDirText = dirLabel;
      g.dirEl.textContent = dirLabel;
    }

    let chapIdx = 0;
    for (let c = 0; c < ACT4_DEPTH.chapters.length; c++) {
      if (scrubRatio >= ACT4_DEPTH.chapters[c].start) {
        chapIdx = c;
      }
    }
    if (chapIdx !== g.lastChapIdx) {
      g.lastChapIdx = chapIdx;
      onChapterChangeRef.current(chapIdx);
    }

    renderer.clear(true, true, false);
    renderer.render(g.orthoScene, g.orthoCam);

    if (!g.readyFired && vid && vid.readyState >= 2) {
      g.drawnFrames++;
      if (g.drawnFrames >= 2) {
        g.readyFired = true;
        onReadyRef.current();
      }
    }
  }, 1);

  return null;
}

export default function Act4VideoJellyCanvas({
  sectionRef,
  videoElRef,
  lenisVelocityRef,
  lenisScrollRef,
  onReady,
  onChapterChange,
}: {
  sectionRef: React.RefObject<HTMLElement | null>;
  videoElRef: React.RefObject<HTMLVideoElement | null>;
  lenisVelocityRef: React.RefObject<number>;
  lenisScrollRef: React.RefObject<number>;
  onReady: () => void;
  onChapterChange: (chapterIdx: number) => void;
}) {
  const perf = usePerfTier();
  const [active, setActive] = useState(false);

  useEffect(() => {
    const el = sectionRef.current;
    if (!el) return;
    const obs = new IntersectionObserver(([e]) => setActive(e.isIntersecting), {
      rootMargin: "35% 0px",
    });
    obs.observe(el);
    return () => obs.disconnect();
  }, [sectionRef]);

  if (!perf.ready || perf.tier === "low") {
    return null;
  }

  return (
    <div
      aria-hidden="true"
      className={`pointer-events-none absolute inset-0 z-[15] ${active ? "" : "invisible"}`}
    >
      <Canvas
        dpr={[1, Math.min(perf.dpr, 1.5)]}
        frameloop={active ? "always" : "never"}
        gl={{
          antialias: false,
          powerPreference: "high-performance",
          alpha: true,
          stencil: false,
          depth: false,
        }}
        onCreated={({ gl }) => {
          gl.autoClear = false;
          gl.setClearColor(0x000000, 0);
          gl.outputColorSpace = THREE.SRGBColorSpace;
          gl.toneMapping = THREE.NoToneMapping;
          // Allow the browser to restore the WebGL context after a GPU reset / tab discard
          gl.domElement.addEventListener("webglcontextlost", (e) => e.preventDefault());
        }}
      >
        <Act4Director
          active={active}
          videoElRef={videoElRef}
          lenisVelocityRef={lenisVelocityRef}
          lenisScrollRef={lenisScrollRef}
          onReady={onReady}
          onChapterChange={onChapterChange}
        />
      </Canvas>
    </div>
  );
}
