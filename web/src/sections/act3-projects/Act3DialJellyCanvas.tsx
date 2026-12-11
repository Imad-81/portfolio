"use client";

import { Canvas, useFrame, useThree } from "@react-three/fiber";
import { useEffect, useRef, useState } from "react";
import * as THREE from "three";
import { PROJECTS_SHOWCASE } from "@/src/content/site-data";
import { usePerfTier } from "@/src/lib/perf-tier";

const SHADOW_PAD = 28;

const DIAL_JELLY_VERT = /* glsl */ `
  uniform float uSpringX;
  uniform float uSpringY;

  varying vec2 vUv;

  void main() {
    vUv = uv;
    vec3 pos = position;

    float sx = sin(uv.x * 3.14159265);
    float sy = sin(uv.y * 3.14159265);

    // Very subtle parabolic jelly shear during twin-dial sweep + whisper scroll bow
    float shearX = (sy - 0.5) * clamp(uSpringX, -0.14, 0.14) * 0.075;
    float bowY = (sx - 0.5) * clamp(uSpringY, -0.07, 0.07) * 0.045;

    pos.x += shearX;
    pos.y += bowY;
    pos.z += sx * sy * (abs(uSpringX) + abs(uSpringY)) * 2.2;

    gl_Position = projectionMatrix * modelViewMatrix * vec4(pos, 1.0);
  }
`;

const DIAL_JELLY_FRAG = /* glsl */ `
  precision highp float;

  uniform sampler2D uMap;
  uniform vec2 uPlaneSize;
  uniform vec2 uCardSize;
  uniform vec2 uTexSize;
  uniform float uRadiusPx;
  uniform float uAlpha;
  uniform float uHover;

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
    vec3 texCol = texture2D(uMap, clamp(baseUv, 0.001, 0.999)).rgb;

    // Clean light-gallery brightness + saturation lift in sRGB space
    float luma = dot(texCol, vec3(0.2126, 0.7152, 0.0722));
    vec3 satCol = mix(vec3(luma), texCol, 1.05);
    vec3 col = clamp(satCol * 1.04 + 0.012, 0.0, 1.0);

    float dist = sdRoundBox(pxPos, uCardSize * 0.5, uRadiusPx);
    float cardAlpha = 1.0 - smoothstep(-1.2, 1.2, dist);

    // Crisp 1px dark hairline rim along the 22px rounded corner border
    float rim = smoothstep(-2.2, -0.8, dist) * (1.0 - smoothstep(-0.8, 0.5, dist));
    col = mix(col, vec3(0.04, 0.04, 0.04), rim * 0.15);

    // Soft feathered ambient drop shadow beneath the card on light paper
    vec2 shadowPos = pxPos - vec2(0.0, -10.0);
    float shadowDist = sdRoundBox(shadowPos, uCardSize * 0.5, uRadiusPx);
    vec2 edgeClear = (uPlaneSize * 0.5) - abs(pxPos);
    float outerFade = smoothstep(0.0, 14.0, min(edgeClear.x, edgeClear.y));
    float shadowAlpha = exp(-max(shadowDist, 0.0) * 0.10) * (0.14 + uHover * 0.06) * outerFade;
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

interface CachedRect {
  left: number;
  top: number;
  width: number;
  height: number;
  valid: boolean;
}

interface DialCardSpring {
  initialized: boolean;
  captionHidden: boolean;
  arcX: number;
  velX: number;
  rotZ: number;
  velRot: number;
  springY: number;
  velY: number;
  hoverScale: number;
  mesh: THREE.Mesh<THREE.PlaneGeometry, THREE.ShaderMaterial>;
  texSize: { w: number; h: number };
  loaded: boolean;
}

interface Act3GpuState {
  orthoScene: THREE.Scene;
  orthoCam: THREE.OrthographicCamera;
  sharedGeo: THREE.PlaneGeometry;
  cards: DialCardSpring[];
  captions: (HTMLElement | null)[];
  drawnFrames: number;
  readyFired: boolean;
}

function createAct3GpuState(
  w: number,
  h: number,
  onTexLoaded: () => void
): Act3GpuState {
  const orthoScene = new THREE.Scene();
  const orthoCam = new THREE.OrthographicCamera(
    -w * 0.5,
    w * 0.5,
    h * 0.5,
    -h * 0.5,
    -500,
    500
  );
  const sharedGeo = new THREE.PlaneGeometry(1, 1, 24, 24);
  const loader = new THREE.TextureLoader();

  const cards: DialCardSpring[] = PROJECTS_SHOWCASE.items.map((item, idx) => {
    const texSize = { w: 1600, h: 1000 };
    const springItem: DialCardSpring = {
      initialized: false,
      captionHidden: false,
      arcX: 0,
      velX: 0,
      rotZ: 0,
      velRot: 0,
      springY: 0,
      velY: 0,
      hoverScale: 1,
      mesh: null as unknown as THREE.Mesh<THREE.PlaneGeometry, THREE.ShaderMaterial>,
      texSize,
      loaded: false,
    };

    const tex = loader.load(item.image, (loadedTex) => {
      const img = loadedTex.image as HTMLImageElement | undefined;
      if (img && img.naturalWidth) {
        texSize.w = img.naturalWidth;
        texSize.h = img.naturalHeight;
      }
      springItem.loaded = true;
      onTexLoaded();
    });
    tex.colorSpace = THREE.NoColorSpace;
    tex.minFilter = THREE.LinearFilter;
    tex.magFilter = THREE.LinearFilter;
    tex.generateMipmaps = false;

    const mat = new THREE.ShaderMaterial({
      vertexShader: DIAL_JELLY_VERT,
      fragmentShader: DIAL_JELLY_FRAG,
      uniforms: {
        uMap: { value: tex },
        uPlaneSize: { value: new THREE.Vector2(600 + SHADOW_PAD * 2, 375 + SHADOW_PAD * 2) },
        uCardSize: { value: new THREE.Vector2(600, 375) },
        uTexSize: { value: new THREE.Vector2(1600, 1000) },
        uRadiusPx: { value: 22 },
        uAlpha: { value: 0 },
        uHover: { value: 0 },
        uSpringX: { value: 0 },
        uSpringY: { value: 0 },
      },
      transparent: true,
      depthTest: false,
      depthWrite: false,
    });

    const mesh = new THREE.Mesh(sharedGeo, mat);
    mesh.frustumCulled = false;
    mesh.renderOrder = idx;
    orthoScene.add(mesh);
    springItem.mesh = mesh;
    return springItem;
  });

  return {
    orthoScene,
    orthoCam,
    sharedGeo,
    cards,
    captions: PROJECTS_SHOWCASE.items.map((_, idx) =>
      document.querySelector<HTMLElement>(`[data-project-caption="${idx}"]`)
    ),
    drawnFrames: 0,
    readyFired: false,
  };
}

function DialJellyDirector({
  active,
  slotRefs,
  hoveredIndexRef,
  lenisVelocityRef,
  lenisScrollRef,
  onReady,
}: {
  active: boolean;
  slotRefs: React.RefObject<(HTMLDivElement | null)[]>;
  hoveredIndexRef: React.RefObject<number | null>;
  lenisVelocityRef: React.RefObject<number>;
  lenisScrollRef: React.RefObject<number>;
  onReady: () => void;
}) {
  const { size, invalidate } = useThree();
  const gpuRef = useRef<Act3GpuState | null>(null);
  const prevSyRef = useRef(0);
  const prevHoverRef = useRef<number | null>(null);
  const dirtyRef = useRef(true);
  const cachedRectsRef = useRef<CachedRect[]>([]);
  const onReadyRef = useRef(onReady);

  useEffect(() => {
    onReadyRef.current = onReady;
  }, [onReady]);

  useEffect(() => {
    if (!active) return;
    dirtyRef.current = true;
    invalidate();
    const wake = () => invalidate();
    const onPointerCheck = () => {
      if (hoveredIndexRef.current !== prevHoverRef.current) {
        invalidate();
      }
    };
    window.addEventListener("scroll", wake, { passive: true });
    window.addEventListener("pointerover", onPointerCheck, { passive: true });
    window.addEventListener("pointerout", onPointerCheck, { passive: true });
    return () => {
      window.removeEventListener("scroll", wake);
      window.removeEventListener("pointerover", onPointerCheck);
      window.removeEventListener("pointerout", onPointerCheck);
    };
  }, [active, invalidate, hoveredIndexRef]);

  useEffect(() => {
    const w = size.width || 1440;
    const h = size.height || 900;
    prevSyRef.current = lenisScrollRef.current ?? window.scrollY;

    const measureAll = () => {
      const slots = slotRefs.current;
      const sx = window.scrollX;
      const sy = window.scrollY;
      for (let i = 0; i < PROJECTS_SHOWCASE.items.length; i++) {
        const el = slots?.[i];
        if (!el) {
          cachedRectsRef.current[i] = { left: 0, top: 0, width: 0, height: 0, valid: false };
          continue;
        }
        const r = el.getBoundingClientRect();
        cachedRectsRef.current[i] = {
          left: r.left + sx,
          top: r.top + sy,
          width: r.width,
          height: r.height,
          valid: r.width >= 4 && r.height >= 4,
        };
      }
      dirtyRef.current = true;
      invalidate();
    };

    let loadedCounter = 0;
    const g = createAct3GpuState(w, h, () => {
      loadedCounter++;
      dirtyRef.current = true;
      invalidate();
      if (
        loadedCounter >= PROJECTS_SHOWCASE.items.length &&
        g.drawnFrames >= 2 &&
        !g.readyFired
      ) {
        g.readyFired = true;
        onReadyRef.current();
      }
    });
    gpuRef.current = g;
    measureAll();

    let roRaf = 0;
    const scheduleMeasure = () => {
      if (roRaf !== 0) return;
      roRaf = requestAnimationFrame(() => {
        roRaf = 0;
        measureAll();
      });
    };

    const resizeObs = new ResizeObserver(scheduleMeasure);
    resizeObs.observe(document.body);
    window.addEventListener("resize", scheduleMeasure, { passive: true });
    const t250 = window.setTimeout(measureAll, 250);
    document.fonts?.ready.then(measureAll).catch(() => {});

    return () => {
      if (roRaf !== 0) cancelAnimationFrame(roRaf);
      window.clearTimeout(t250);
      resizeObs.disconnect();
      window.removeEventListener("resize", scheduleMeasure);
      gpuRef.current = null;
      for (const el of g.captions) {
        if (el) {
          el.style.transform = "";
          el.style.opacity = "";
        }
      }
      g.sharedGeo.dispose();
      g.cards.forEach((c) => {
        (c.mesh.material.uniforms.uMap.value as THREE.Texture | null)?.dispose();
        c.mesh.material.dispose();
      });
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
    dirtyRef.current = true;
    invalidate();
  }, [size.width, size.height, invalidate]);

  useFrame((state, dtRaw) => {
    const g = gpuRef.current;
    if (!g) return;

    const renderer = state.gl;
    const dt = Math.min(dtRaw, 0.033);
    const W = size.width || 1440;
    const H = size.height || 900;
    const sy = lenisScrollRef.current ?? window.scrollY;
    const prevSy = prevSyRef.current;
    const hoveredIdx = hoveredIndexRef.current;

    if (
      g.readyFired &&
      Math.abs(sy - prevSy) < 0.01 &&
      hoveredIdx === prevHoverRef.current &&
      !dirtyRef.current
    ) {
      let anyMoving = false;
      for (let i = 0; i < g.cards.length; i++) {
        const c = g.cards[i];
        if (!c.mesh.visible) continue;
        const hoverTarget = hoveredIdx === i ? 1.018 : 1.0;
        if (
          Math.abs(c.velX) > 0.05 ||
          Math.abs(c.velRot) > 0.0005 ||
          Math.abs(c.springY) > 0.0005 ||
          Math.abs(c.velY) > 0.005 ||
          Math.abs(hoverTarget - c.hoverScale) > 0.0004
        ) {
          anyMoving = true;
          break;
        }
      }
      if (!anyMoving) return;
    }

    dirtyRef.current = false;
    prevHoverRef.current = hoveredIdx;
    const frameVel = dt > 0.001 ? (sy - prevSy) / dt : 0;
    prevSyRef.current = sy;
    const scrollVel = (lenisVelocityRef.current ?? 0) * 18.0 + frameVel * 0.35;

    const mobileScale = W < 768 ? 0.42 : 1.0;
    const maxRotRad = THREE.MathUtils.degToRad(6.8) * mobileScale;
    const maxArcPx = Math.min(W * 0.042, 58) * mobileScale;

    let allLoaded = true;

    for (let i = 0; i < g.cards.length; i++) {
      const card = g.cards[i];
      const cr = cachedRectsRef.current[i];
      const captionEl = g.captions[i];
      const item = PROJECTS_SHOWCASE.items[i];
      if (!card.loaded) allLoaded = false;

      if (!cr || !cr.valid) {
        card.mesh.visible = false;
        continue;
      }

      const rLeft = cr.left;
      const rWidth = cr.width;
      const rHeight = cr.height;
      const rTop = cr.top - sy;
      const rBottom = rTop + rHeight;

      if (rBottom < -H * 0.45 || rTop > H * 1.45) {
        card.mesh.visible = false;
        if (rTop > H * 1.45 || rBottom < -H * 0.45) {
          card.initialized = false;
        }
        if (captionEl && !card.captionHidden) {
          captionEl.style.transform = "";
          captionEl.style.opacity = "";
          card.captionHidden = true;
        }
        continue;
      }

      card.mesh.visible = true;
      card.captionHidden = false;

      const sideSign = item.side === "left" ? -1 : 1;
      const normY = THREE.MathUtils.clamp(
        (rTop + rHeight * 0.5 - H * 0.5) / (H * 0.62),
        -1.15,
        1.15
      );
      const dialT = Math.sign(normY) * Math.pow(Math.abs(normY), 1.18);

      // Left column rotates anticlockwise (-rot -> 0 -> +rot in WebGL CCW);
      // Right column rotates clockwise (+rot -> 0 -> -rot in WebGL CCW).
      const targetRotWebGL = sideSign * dialT * maxRotRad;
      const targetArcX = sideSign * (dialT * dialT) * maxArcPx;

      if (!card.initialized) {
        card.arcX = targetArcX;
        card.velX = 0;
        card.rotZ = targetRotWebGL;
        card.velRot = 0;
        card.initialized = true;
      }

      // Calm critically-damped twin-dial + whisper jelly springs
      const forceX = (targetArcX - card.arcX) * 88 - card.velX * 17.2;
      card.velX += forceX * dt;
      card.arcX += card.velX * dt;

      const forceRot = (targetRotWebGL - card.rotZ) * 88 - card.velRot * 17.2;
      card.velRot += forceRot * dt;
      card.rotZ += card.velRot * dt;

      const targetBowY = THREE.MathUtils.clamp(scrollVel * 0.000045, -0.045, 0.045);
      const forceY = (targetBowY - card.springY) * 115 - card.velY * 20.5;
      card.velY += forceY * dt;
      card.springY += card.velY * dt;

      const hoverTarget = hoveredIdx === i ? 1.018 : 1.0;
      card.hoverScale += (hoverTarget - card.hoverScale) * (1 - Math.exp(-10 * dt));

      const restCenterX = rLeft + rWidth * 0.5 - W * 0.5;
      const centerY = -(rTop + rHeight * 0.5 - H * 0.5);
      const safeW = rWidth > 1 ? rWidth : 1;
      const springX = THREE.MathUtils.clamp(
        ((card.velX + sideSign * card.velRot * rHeight * 0.45) / safeW) * 0.45,
        -0.14,
        0.14
      );
      const cardAlpha = 1 - THREE.MathUtils.smoothstep(Math.abs(normY), 0.92, 1.32);

      const cardW = rWidth * card.hoverScale;
      const cardH = rHeight * card.hoverScale;
      const planeW = cardW + SHADOW_PAD * 2;
      const planeH = cardH + SHADOW_PAD * 2;

      card.mesh.position.set(restCenterX + card.arcX, centerY, 0);
      card.mesh.scale.set(planeW, planeH, 1);
      card.mesh.rotation.z = card.rotZ;

      const u = card.mesh.material.uniforms;
      u.uPlaneSize.value.set(planeW, planeH);
      u.uCardSize.value.set(cardW, cardH);
      u.uTexSize.value.set(card.texSize.w, card.texSize.h);
      u.uAlpha.value = cardAlpha;
      u.uHover.value = (card.hoverScale - 1.0) / 0.018;
      u.uSpringX.value = springX;
      u.uSpringY.value = card.springY;

      // Sync caption directly underneath rotated & arced card (negate WebGL CCW -> CSS CW)
      if (captionEl) {
        const cssRotRad = -card.rotZ;
        const cssRotDeg = THREE.MathUtils.radToDeg(cssRotRad);
        const lever = rHeight * 0.5 + 16;
        const rotDx = -Math.sin(cssRotRad) * lever;
        const rotDy = (Math.cos(cssRotRad) - 1) * lever;
        captionEl.style.transform = `translate3d(${(card.arcX + rotDx).toFixed(2)}px, ${rotDy.toFixed(2)}px, 0) rotate(${cssRotDeg.toFixed(3)}deg)`;
        captionEl.style.opacity = cardAlpha.toFixed(3);
      }
    }

    renderer.clear(true, true, false);
    renderer.render(g.orthoScene, g.orthoCam);

    if (!g.readyFired && allLoaded) {
      g.drawnFrames++;
      if (g.drawnFrames >= 2) {
        g.readyFired = true;
        onReadyRef.current();
      }
    }

    let keepAnimating =
      !g.readyFired || !allLoaded || Math.abs(lenisVelocityRef.current ?? 0) > 0.02;
    if (!keepAnimating) {
      for (let i = 0; i < g.cards.length; i++) {
        const c = g.cards[i];
        if (!c.mesh.visible) continue;
        const hoverTarget = hoveredIdx === i ? 1.018 : 1.0;
        if (
          Math.abs(c.velX) > 0.05 ||
          Math.abs(c.velRot) > 0.0005 ||
          Math.abs(c.springY) > 0.0005 ||
          Math.abs(c.velY) > 0.005 ||
          Math.abs(hoverTarget - c.hoverScale) > 0.0004
        ) {
          keepAnimating = true;
          break;
        }
      }
    }
    if (keepAnimating) {
      state.invalidate();
    }
  }, 1);

  return null;
}

export default function Act3DialJellyCanvas({
  sectionRef,
  slotRefs,
  hoveredIndexRef,
  lenisVelocityRef,
  lenisScrollRef,
  onReady,
}: {
  sectionRef: React.RefObject<HTMLElement | null>;
  slotRefs: React.RefObject<(HTMLDivElement | null)[]>;
  hoveredIndexRef: React.RefObject<number | null>;
  lenisVelocityRef: React.RefObject<number>;
  lenisScrollRef: React.RefObject<number>;
  onReady: () => void;
}) {
  const perf = usePerfTier();
  const [active, setActive] = useState(false);

  useEffect(() => {
    if (!perf.ready || perf.tier === "low" || perf.isMobile) return;
    const el = sectionRef.current;
    if (!el) return;
    const obs = new IntersectionObserver(([e]) => setActive(e.isIntersecting), {
      rootMargin: "25% 0px",
    });
    obs.observe(el);
    return () => obs.disconnect();
  }, [sectionRef, perf.ready, perf.tier, perf.isMobile]);

  if (!perf.ready || perf.tier === "low" || perf.isMobile) {
    return null;
  }

  return (
    <div
      aria-hidden="true"
      className={`pointer-events-none fixed inset-0 z-[15] ${active ? "" : "invisible"}`}
    >
      <Canvas
        dpr={[1, Math.min(perf.dpr, 1.5)]}
        frameloop={active ? "demand" : "never"}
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
        }}
      >
        <DialJellyDirector
          active={active}
          slotRefs={slotRefs}
          hoveredIndexRef={hoveredIndexRef}
          lenisVelocityRef={lenisVelocityRef}
          lenisScrollRef={lenisScrollRef}
          onReady={onReady}
        />
      </Canvas>
    </div>
  );
}
