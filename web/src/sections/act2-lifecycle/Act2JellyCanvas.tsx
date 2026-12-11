"use client";

import { Canvas, useFrame, useThree } from "@react-three/fiber";
import { useEffect, useRef, useState } from "react";
import * as THREE from "three";
import { COMPANY_LIFECYCLE } from "@/src/content/site-data";
import { usePerfTier } from "@/src/lib/perf-tier";

const JELLY_CARD_VERT = /* glsl */ `
  uniform vec2 uPlaneSize;
  uniform float uSpringX;
  uniform float uSpringY;
  uniform float uStretchY;

  varying vec2 vUv;

  void main() {
    vUv = uv;
    vec3 pos = position;

    float sx = sin(uv.x * 3.14159265);
    float sy = sin(uv.y * 3.14159265);
    float aspectComp = sqrt(clamp(uPlaneSize.x / max(uPlaneSize.y, 1.0), 1.0, 2.0));

    // Very subtle volume-preserving elastic squash & stretch
    float stretchY = clamp(uStretchY, -0.015, 0.015);
    float stretchX = -stretchY * 0.48;
    pos.y *= 1.0 + stretchY * (0.72 + 0.28 * sx);
    pos.x *= 1.0 + stretchX * (0.72 + 0.28 * sy);

    // Whisper-subtle 2D parabolic edge bowing
    float clampedX = clamp(uSpringX, -0.14, 0.14);
    float clampedY = clamp(uSpringY, -0.14, 0.14);
    float bowX = (sy - 0.5) * clampedX * 0.055;
    float bowY = (sx - 0.5) * clampedY * 0.055 * aspectComp;

    // Minimal aerodynamic taper on both axes
    float taperX = -(uv.x - 0.5) * (uv.y - 0.5) * clampedY * 0.01;
    float taperY = -(uv.y - 0.5) * (uv.x - 0.5) * clampedX * 0.01 * aspectComp;

    pos.x += bowX + taperX;
    pos.y += bowY + taperY;
    pos.z += sx * sy * (abs(clampedX) + abs(clampedY)) * 1.5;

    gl_Position = projectionMatrix * modelViewMatrix * vec4(pos, 1.0);
  }
`;

const JELLY_CARD_FRAG = /* glsl */ `
  precision highp float;

  uniform sampler2D uMap;
  uniform vec2 uPlaneSize;
  uniform vec2 uTexSize;
  uniform float uRadiusPx;
  uniform float uAlpha;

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
    vec2 baseUv = coverUv(vUv, uPlaneSize, uTexSize);
    vec3 col = texture2D(uMap, clamp(baseUv, 0.001, 0.999)).rgb;

    float botGrad = smoothstep(0.28, 0.0, vUv.y) * 0.06;
    col *= (1.0 - botGrad);

    vec2 pxPos = (vUv - 0.5) * uPlaneSize;
    float dist = sdRoundBox(pxPos, uPlaneSize * 0.5, uRadiusPx);
    float cornerAlpha = 1.0 - smoothstep(-1.2, 1.2, dist);

    // Crisp 1px luminous hairline rim + subtle top sheen so card edges clearly separate from #000000
    float rim = smoothstep(-2.2, -0.8, dist) * (1.0 - smoothstep(-0.8, 0.4, dist));
    float topSheen = smoothstep(0.55, 1.0, vUv.y) * 0.08;
    col = mix(col, vec3(1.0), rim * (0.18 + topSheen));

    float finalAlpha = cornerAlpha * uAlpha;
    if (finalAlpha < 0.005) discard;

    gl_FragColor = vec4(col, finalAlpha);
  }
`;

interface CachedRect {
  left: number;
  top: number;
  width: number;
  height: number;
  valid: boolean;
}

interface CardSpring {
  initialized: boolean;
  wasVisible: boolean;
  posX: number;
  velX: number;
  prevTargetY: number;
  offsetY: number;
  velPosY: number;
  springY: number;
  velSpringY: number;
  stretchY: number;
  velStretchY: number;
  mesh: THREE.Mesh<THREE.PlaneGeometry, THREE.ShaderMaterial>;
  texSize: { w: number; h: number };
  loaded: boolean;
}

interface Act2GpuState {
  orthoScene: THREE.Scene;
  orthoCam: THREE.OrthographicCamera;
  sharedGeo: THREE.PlaneGeometry;
  cards: CardSpring[];
  drawnFrames: number;
  readyFired: boolean;
}

function createAct2GpuState(
  w: number,
  h: number,
  onTexLoaded: () => void
): Act2GpuState {
  const orthoScene = new THREE.Scene();
  const orthoCam = new THREE.OrthographicCamera(-w * 0.5, w * 0.5, h * 0.5, -h * 0.5, -500, 500);
  const sharedGeo = new THREE.PlaneGeometry(1, 1, 24, 24);
  const loader = new THREE.TextureLoader();

  const cards: CardSpring[] = COMPANY_LIFECYCLE.stages.map((stage, idx) => {
    const texSize = { w: 1600, h: 1000 };
    const springItem: CardSpring = {
      initialized: false,
      wasVisible: false,
      posX: 0,
      velX: 0,
      prevTargetY: 0,
      offsetY: 0,
      velPosY: 0,
      springY: 0,
      velSpringY: 0,
      stretchY: 0,
      velStretchY: 0,
      mesh: null as unknown as THREE.Mesh<THREE.PlaneGeometry, THREE.ShaderMaterial>,
      texSize,
      loaded: false,
    };

    const tex = loader.load(stage.image, (loadedTex) => {
      const img = loadedTex.image as HTMLImageElement | undefined;
      if (img && img.naturalWidth) {
        texSize.w = img.naturalWidth;
        texSize.h = img.naturalHeight;
      }
      springItem.loaded = true;
      onTexLoaded();
    });
    tex.colorSpace = THREE.SRGBColorSpace;
    tex.minFilter = THREE.LinearFilter;
    tex.magFilter = THREE.LinearFilter;
    tex.generateMipmaps = false;

    const mat = new THREE.ShaderMaterial({
      vertexShader: JELLY_CARD_VERT,
      fragmentShader: JELLY_CARD_FRAG,
      uniforms: {
        uMap: { value: tex },
        uPlaneSize: { value: new THREE.Vector2(600, 375) },
        uTexSize: { value: new THREE.Vector2(1600, 1000) },
        uRadiusPx: { value: 22 },
        uAlpha: { value: 0 },
        uSpringX: { value: 0 },
        uSpringY: { value: 0 },
        uStretchY: { value: 0 },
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
    drawnFrames: 0,
    readyFired: false,
  };
}

function JellyDirector({
  active,
  slotRefs,
  lenisVelocityRef,
  lenisScrollRef,
  onReady,
}: {
  active: boolean;
  slotRefs: React.RefObject<(HTMLDivElement | null)[]>;
  lenisVelocityRef: React.RefObject<number>;
  lenisScrollRef: React.RefObject<number>;
  onReady: () => void;
}) {
  const { size, invalidate } = useThree();
  const gpuRef = useRef<Act2GpuState | null>(null);
  const prevSyRef = useRef(0);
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
    const onScroll = () => {
      invalidate();
    };
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => window.removeEventListener("scroll", onScroll);
  }, [active, invalidate]);

  useEffect(() => {
    const w = size.width || 1440;
    const h = size.height || 900;
    prevSyRef.current = lenisScrollRef.current ?? window.scrollY;

    const measureAll = () => {
      const slots = slotRefs.current;
      const sx = window.scrollX;
      const sy = window.scrollY;
      for (let i = 0; i < COMPANY_LIFECYCLE.stages.length; i++) {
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
    const g = createAct2GpuState(w, h, () => {
      loadedCounter++;
      dirtyRef.current = true;
      invalidate();
      if (loadedCounter >= COMPANY_LIFECYCLE.stages.length && g.drawnFrames >= 2 && !g.readyFired) {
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

    if (g.readyFired && Math.abs(sy - prevSy) < 0.01 && !dirtyRef.current) {
      let anyMoving = false;
      for (let i = 0; i < g.cards.length; i++) {
        const c = g.cards[i];
        if (!c.mesh.visible) continue;
        if (
          Math.abs(c.velX) > 0.05 ||
          Math.abs(c.velPosY) > 0.05 ||
          Math.abs(c.offsetY) > 0.05 ||
          Math.abs(c.springY) > 0.0005 ||
          Math.abs(c.velSpringY) > 0.005 ||
          Math.abs(c.stretchY) > 0.0005 ||
          Math.abs(c.velStretchY) > 0.005
        ) {
          anyMoving = true;
          break;
        }
      }
      if (!anyMoving) return;
    }

    dirtyRef.current = false;
    const frameVel = dt > 0.001 ? (sy - prevSy) / dt : 0;
    prevSyRef.current = sy;
    const scrollVel = (lenisVelocityRef.current ?? 0) * 18.0 + frameVel * 0.35;

    // 2D horizontal + vertical elastic jelly motion (using cached document rects)
    let allLoaded = true;

    for (let i = 0; i < g.cards.length; i++) {
      const card = g.cards[i];
      const cr = cachedRectsRef.current[i];
      const stage = COMPANY_LIFECYCLE.stages[i];
      if (!card.loaded) allLoaded = false;

      if (!cr || !cr.valid) {
        card.mesh.visible = false;
        card.wasVisible = false;
        continue;
      }

      const rLeft = cr.left;
      const rWidth = cr.width;
      const rHeight = cr.height;
      const rTop = cr.top - sy;
      const rBottom = rTop + rHeight;

      if (rBottom < -H * 0.45 || rTop > H * 1.45) {
        card.mesh.visible = false;
        card.wasVisible = false;
        if (rTop > H * 1.45) {
          card.initialized = false;
        }
        continue;
      }

      card.mesh.visible = true;

      const enterRaw = THREE.MathUtils.clamp((H * 1.05 - rTop) / (H * 0.77), 0, 1);
      const enterEased = 1 - Math.pow(1 - enterRaw, 2.4);
      const sideSign = stage.side === "left" ? -1 : 1;

      const restCenterX = rLeft + rWidth * 0.5 - W * 0.5;
      const targetCenterX = restCenterX + sideSign * (1 - enterEased) * (W * 0.48);

      const restCenterY = -(rTop + rHeight * 0.5 - H * 0.5);
      const targetCenterY = restCenterY - (1 - enterEased) * Math.min(rHeight * 0.08, 34);

      if (!card.initialized) {
        card.posX = targetCenterX;
        card.velX = 0;
        card.prevTargetY = targetCenterY;
        card.offsetY = 0;
        card.velPosY = 0;
        card.springY = 0;
        card.velSpringY = 0;
        card.stretchY = 0;
        card.velStretchY = 0;
        card.initialized = true;
        card.wasVisible = true;
      } else if (!card.wasVisible) {
        card.prevTargetY = targetCenterY;
        card.wasVisible = true;
      }

      // Horizontal spring (calm near-critical cushion)
      const forceX = (targetCenterX - card.posX) * 85 - card.velX * 16.8;
      card.velX += forceX * dt;
      card.posX += card.velX * dt;

      // Very subtle vertical position inertia (max lag ~6px)
      const dy = targetCenterY - card.prevTargetY;
      card.prevTargetY = targetCenterY;

      const isJump = Math.abs(dy) > H * 0.45;
      if (isJump) {
        card.offsetY = 0;
        card.velPosY = 0;
      } else {
        card.offsetY -= dy * 0.05;
      }

      const maxLag = Math.min(rHeight * 0.014, 6);
      const normLag = card.offsetY / Math.max(maxLag, 1);
      const forcePosY =
        -card.offsetY * 160 - card.velPosY * 23.5 - normLag * normLag * card.offsetY * 95;
      card.velPosY += forcePosY * dt;
      card.offsetY += card.velPosY * dt;
      card.offsetY = THREE.MathUtils.clamp(card.offsetY, -maxLag * 1.35, maxLag * 1.35);

      // Whisper-subtle vertical bow spring
      const entryVelY = !isJump && dt > 0.001 ? dy / dt : 0;
      const combinedVelY = entryVelY * 0.75 + scrollVel * 0.35;
      const targetSpringY = THREE.MathUtils.clamp(
        (combinedVelY / Math.max(rectSafe(rHeight), 1)) * 0.045,
        -0.12,
        0.12
      );
      const forceSpringY = (targetSpringY - card.springY) * 110 - card.velSpringY * 19.5;
      card.velSpringY += forceSpringY * dt;
      card.springY += card.velSpringY * dt;

      // Minimal elastic squash & stretch spring
      const normVelX = THREE.MathUtils.clamp(
        (card.velX / Math.max(rectSafe(rWidth), 1)) * 0.45,
        -0.14,
        0.14
      );
      const targetStretchY = THREE.MathUtils.clamp(
        Math.abs(targetSpringY) * 0.045 - Math.abs(normVelX) * 0.03,
        -0.012,
        0.015
      );
      const forceStretchY = (targetStretchY - card.stretchY) * 115 - card.velStretchY * 19.5;
      card.velStretchY += forceStretchY * dt;
      card.stretchY += card.velStretchY * dt;

      const centerY = targetCenterY + card.offsetY;
      card.mesh.position.set(card.posX, centerY, 0);
      card.mesh.scale.set(rWidth, rHeight, 1);
      card.mesh.rotation.z = THREE.MathUtils.clamp(-normVelX * 0.018, -0.014, 0.014);

      const u = card.mesh.material.uniforms;
      u.uPlaneSize.value.set(rWidth, rHeight);
      u.uTexSize.value.set(card.texSize.w, card.texSize.h);
      u.uAlpha.value = THREE.MathUtils.smoothstep(enterRaw, 0.02, 0.22);
      u.uSpringX.value = normVelX;
      u.uSpringY.value = card.springY;
      u.uStretchY.value = card.stretchY;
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
        if (
          Math.abs(c.velX) > 0.05 ||
          Math.abs(c.velPosY) > 0.05 ||
          Math.abs(c.offsetY) > 0.05 ||
          Math.abs(c.springY) > 0.0005 ||
          Math.abs(c.velSpringY) > 0.005 ||
          Math.abs(c.stretchY) > 0.0005 ||
          Math.abs(c.velStretchY) > 0.005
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

function rectSafe(w: number) {
  return w > 1 ? w : 1;
}

export default function Act2JellyCanvas({
  sectionRef,
  slotRefs,
  lenisVelocityRef,
  lenisScrollRef,
  onReady,
}: {
  sectionRef: React.RefObject<HTMLElement | null>;
  slotRefs: React.RefObject<(HTMLDivElement | null)[]>;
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
        <JellyDirector
          active={active}
          slotRefs={slotRefs}
          lenisVelocityRef={lenisVelocityRef}
          lenisScrollRef={lenisScrollRef}
          onReady={onReady}
        />
      </Canvas>
    </div>
  );
}
