"use client";

import { Canvas, useFrame, useThree } from "@react-three/fiber";
import { useEffect, useRef } from "react";
import * as THREE from "three";
import { usePerfTier } from "@/src/lib/perf-tier";

const HERO_FLUID_VERT = /* glsl */ `
  uniform float uInset;
  uniform float uScrollVelocity;

  varying vec2 vUv;

  void main() {
    vUv = uv;
    vec3 pos = position;

    float edgeMask = sin(uv.x * 3.14159265) * sin(uv.y * 3.14159265);
    float velCurve = clamp(uScrollVelocity * 0.0012, -0.036, 0.036);

    pos.xy *= (1.0 - uInset);
    pos.y += uInset * 0.14;
    pos.y += sin(uv.x * 3.14159265) * velCurve * 0.4;
    pos.z += edgeMask * abs(velCurve) * 0.5;

    gl_Position = vec4(pos, 1.0);
  }
`;

const HERO_FLUID_FRAG = /* glsl */ `
  precision highp float;

  uniform vec2 uQuadSize;
  uniform float uRadiusPx;
  uniform float uTime;
  uniform float uInset;
  uniform vec2 uPointer;

  varying vec2 vUv;

  float sdRoundBox(vec2 p, vec2 b, float r) {
    vec2 q = abs(p) - b + r;
    return min(max(q.x, q.y), 0.0) + length(max(q, 0.0)) - r;
  }

  float hash(vec2 p) {
    return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453123);
  }

  float noise(vec2 p) {
    vec2 i = floor(p);
    vec2 f = fract(p);
    vec2 u = f * f * (3.0 - 2.0 * f);
    return mix(
      mix(hash(i + vec2(0.0, 0.0)), hash(i + vec2(1.0, 0.0)), u.x),
      mix(hash(i + vec2(0.0, 1.0)), hash(i + vec2(1.0, 1.0)), u.x),
      u.y
    );
  }

  float fbm(vec2 p) {
    float v = 0.0;
    float a = 0.5;
    mat2 rot = mat2(0.8, 0.6, -0.6, 0.8);
    for (int i = 0; i < FBM_OCTAVES; i++) {
      v += a * noise(p);
      p = rot * p * 2.02;
      a *= 0.5;
    }
    return v;
  }

  float interleavedGradientNoise(vec2 fragCoord, float seed) {
    vec2 p = fragCoord + fract(seed) * 5.588238;
    return fract(52.9829189 * fract(dot(p, vec2(0.06711056, 0.00583715))));
  }

  void main() {
    float aspect = uQuadSize.x / max(uQuadSize.y, 1.0);
    vec2 p = (vUv - 0.5) * vec2(aspect, 1.0);
    vec2 ptr = (uPointer - 0.5) * vec2(aspect, 1.0);

    float t = uTime * 0.16;
    vec2 warp = vec2(
      fbm(p * 1.9 + vec2(t, -t * 0.7)),
      fbm(p * 1.9 + vec2(-t * 0.6, t * 0.8) + 4.3)
    );

    float field = fbm(p * 2.4 + warp * 1.45 - ptr * 0.35 + vec2(t * 0.35, 0.0));
    float contour = smoothstep(0.42, 0.78, field);
    float ribbon = smoothstep(0.035, 0.0, abs(fract(field * 5.5) - 0.5));

    // Pure white paper base with ultra-subtle architectural silver/ink flow
    vec3 col = mix(vec3(0.992), vec3(0.925), contour);
    col = mix(col, vec3(0.86), ribbon * 0.45);

    // Keep center luminous for crisp black display typography
    float centerDist = length((vUv - vec2(0.5, 0.5)) * vec2(1.0, 1.25));
    float centerLift = 1.0 - smoothstep(0.08, 0.65, centerDist);
    col = mix(col, vec3(1.0), centerLift * 0.65);

    vec2 pxPos = (vUv - 0.5) * uQuadSize;
    float dist = sdRoundBox(pxPos, uQuadSize * 0.5, uRadiusPx);
    float alpha = 1.0 - smoothstep(-1.2, 1.2, dist);
    if (alpha < 0.005) discard;

    // Subtle hairline border when detached on scroll
    float borderMask = smoothstep(-2.0, -0.5, dist) * (1.0 - smoothstep(-0.5, 0.8, dist));
    float borderStrength = smoothstep(0.01, 0.05, uInset);
    col = mix(col, vec3(0.04), borderMask * borderStrength * 0.14);

    float dither = (interleavedGradientNoise(gl_FragCoord.xy, uTime * 60.0) - 0.5) / 255.0;
    gl_FragColor = vec4(col + dither, alpha);
  }
`;

interface HeroGpuState {
  quadScene: THREE.Scene;
  quadCam: THREE.OrthographicCamera;
  quadGeo: THREE.PlaneGeometry;
  quadMat: THREE.ShaderMaterial;
  drawnFrames: number;
  readyFired: boolean;
}

function createHeroGpuState(w: number, h: number, lite: boolean): HeroGpuState {
  const quadScene = new THREE.Scene();
  const quadCam = new THREE.OrthographicCamera(-1, 1, 1, -1, -2, 2);
  const segs = lite ? 12 : 24;
  const quadGeo = new THREE.PlaneGeometry(2, 2, segs, segs);
  const quadMat = new THREE.ShaderMaterial({
    defines: {
      FBM_OCTAVES: lite ? 2 : 4,
    },
    vertexShader: HERO_FLUID_VERT,
    fragmentShader: HERO_FLUID_FRAG,
    uniforms: {
      uQuadSize: { value: new THREE.Vector2(w, h) },
      uInset: { value: 0 },
      uScrollVelocity: { value: 0 },
      uRadiusPx: { value: 0 },
      uTime: { value: 0 },
      uPointer: { value: new THREE.Vector2(0.5, 0.5) },
    },
    transparent: true,
    depthTest: false,
    depthWrite: false,
  });
  const quadMesh = new THREE.Mesh(quadGeo, quadMat);
  quadMesh.frustumCulled = false;
  quadScene.add(quadMesh);

  return {
    quadScene,
    quadCam,
    quadGeo,
    quadMat,
    drawnFrames: 0,
    readyFired: false,
  };
}

function HeroStage({
  active,
  lite,
  isMobile,
  reducedMotion,
  scrollProgressRef,
  scrollVelocityRef,
  onReady,
}: {
  active: boolean;
  lite: boolean;
  isMobile: boolean;
  reducedMotion: boolean;
  scrollProgressRef: React.RefObject<number>;
  scrollVelocityRef: React.RefObject<number>;
  onReady: () => void;
}) {
  const { size, invalidate } = useThree();
  const gpuRef = useRef<HeroGpuState | null>(null);
  const onReadyRef = useRef(onReady);
  const pointerRef = useRef({ x: 0.5, y: 0.5, tx: 0.5, ty: 0.5 });

  useEffect(() => {
    onReadyRef.current = onReady;
  }, [onReady]);

  useEffect(() => {
    if (isMobile) return;
    const onMove = (e: PointerEvent) => {
      const w = window.innerWidth || 1;
      const h = window.innerHeight || 1;
      pointerRef.current.tx = e.clientX / w;
      pointerRef.current.ty = 1 - e.clientY / h;
    };
    window.addEventListener("pointermove", onMove, { passive: true });
    return () => window.removeEventListener("pointermove", onMove);
  }, [isMobile]);

  useEffect(() => {
    const g = createHeroGpuState(size.width || 1440, size.height || 900, lite);
    gpuRef.current = g;
    invalidate();

    return () => {
      gpuRef.current = null;
      g.quadGeo.dispose();
      g.quadMat.dispose();
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [lite]);

  // On lite/mobile tiers using demand frameloop, pace idle shader motion cleanly (~28fps) and wake immediately on scroll.
  useEffect(() => {
    if (!active || !lite) return;
    invalidate();
    if (reducedMotion) return;

    let raf = 0;
    let lastTick = 0;
    const loop = (now: number) => {
      raf = requestAnimationFrame(loop);
      if (document.hidden) return;
      const vel = Math.abs(scrollVelocityRef.current ?? 0);
      const minInterval = vel > 0.05 ? 16 : 36;
      if (now - lastTick >= minInterval) {
        lastTick = now;
        invalidate();
      }
    };
    raf = requestAnimationFrame(loop);
    return () => cancelAnimationFrame(raf);
  }, [active, lite, reducedMotion, invalidate, scrollVelocityRef]);

  useFrame((state, delta) => {
    const g = gpuRef.current;
    if (!g) return;

    const dt = Math.min(delta, 0.05);
    const p = pointerRef.current;
    p.x += (p.tx - p.x) * (1 - Math.exp(-5 * dt));
    p.y += (p.ty - p.y) * (1 - Math.exp(-5 * dt));

    const t = state.clock.elapsedTime;
    const renderer = state.gl;
    const W = size.width || 1440;
    const H = size.height || 900;

    const scrollProg = scrollProgressRef.current ?? 0;
    const scrollVel = scrollVelocityRef.current ?? 0;

    const inset = THREE.MathUtils.smoothstep(scrollProg, 0.06, 0.92) * 0.15;
    const radiusPx = THREE.MathUtils.smoothstep(scrollProg, 0.04, 0.6) * 26.0;

    const qu = g.quadMat.uniforms;
    qu.uQuadSize.value.set(W * (1.0 - inset), H * (1.0 - inset));
    qu.uInset.value = inset;
    qu.uScrollVelocity.value = scrollVel;
    qu.uRadiusPx.value = radiusPx;
    qu.uTime.value = t;
    qu.uPointer.value.set(p.x, p.y);

    renderer.clear(true, true, false);
    renderer.render(g.quadScene, g.quadCam);

    if (!g.readyFired) {
      g.drawnFrames++;
      if (g.drawnFrames >= 2) {
        g.readyFired = true;
        onReadyRef.current();
      }
    }
  }, 1);

  return null;
}

export default function HeroFluidCanvas({
  active,
  scrollProgressRef,
  scrollVelocityRef,
  onReady,
}: {
  active: boolean;
  scrollProgressRef: React.RefObject<number>;
  scrollVelocityRef: React.RefObject<number>;
  onReady: () => void;
}) {
  const perf = usePerfTier();

  if (!perf.ready || perf.tier === "low" || perf.isMobile) {
    return null;
  }

  const lite = perf.isMobile || perf.tier === "mid";

  return (
    <div
      aria-hidden="true"
      className={`pointer-events-none absolute inset-0 z-[2] ${active ? "" : "invisible"}`}
    >
      <Canvas
        dpr={lite ? 1 : [1, Math.min(perf.dpr, 1.5)]}
        gl={{
          antialias: false,
          powerPreference: perf.isMobile ? "default" : "high-performance",
          alpha: true,
          stencil: false,
          depth: false,
        }}
        frameloop={!active ? "never" : lite ? "demand" : "always"}
        onCreated={({ gl }) => {
          gl.autoClear = false;
          gl.setClearColor(0xffffff, 0);
          gl.outputColorSpace = THREE.SRGBColorSpace;
          gl.toneMapping = THREE.NoToneMapping;
        }}
      >
        <HeroStage
          active={active}
          lite={lite}
          isMobile={perf.isMobile}
          reducedMotion={perf.reducedMotion}
          scrollProgressRef={scrollProgressRef}
          scrollVelocityRef={scrollVelocityRef}
          onReady={onReady}
        />
      </Canvas>
    </div>
  );
}
