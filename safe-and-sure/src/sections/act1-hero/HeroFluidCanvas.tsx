"use client";

import { Canvas, useFrame, useThree } from "@react-three/fiber";
import { useEffect, useRef } from "react";
import * as THREE from "@/node_modules/@types/three";
import { usePerfTier } from "@/src/lib/perf-tier";

const HERO_VIDEO_VERT = /* glsl */ `
  uniform float uInset;
  uniform float uScrollVelocity;

  varying vec2 vUv;

  void main() {
    vUv = uv;
    vec3 pos = position;

    // Normalize subtle scroll curve strictly in [-1, 1] NDC units
    float edgeMask = sin(uv.x * 3.14159265) * sin(uv.y * 3.14159265);
    float velCurve = clamp(uScrollVelocity * 0.0012, -0.036, 0.036);

    pos.xy *= (1.0 - uInset);
    pos.y += uInset * 0.12;
    pos.y += sin(uv.x * 3.14159265) * velCurve * 0.4;
    pos.z += edgeMask * abs(velCurve) * 0.5;

    gl_Position = vec4(pos, 1.0);
  }
`;

const HERO_VIDEO_FRAG = /* glsl */ `
  precision highp float;

  uniform sampler2D uVideoMap;
  uniform vec2 uQuadSize;
  uniform vec2 uVideoSize;
  uniform float uRadiusPx;
  uniform float uTime;

  varying vec2 vUv;

  float sdRoundBox(vec2 p, vec2 b, float r) {
    vec2 q = abs(p) - b + r;
    return min(max(q.x, q.y), 0.0) + length(max(q, 0.0)) - r;
  }

  vec2 coverUv(vec2 uv, vec2 quadRes, vec2 vidRes) {
    float quadAspect = quadRes.x / max(quadRes.y, 1.0);
    float vidAspect = vidRes.x / max(vidRes.y, 1.0);
    vec2 scale = vec2(1.0);
    if (quadAspect > vidAspect) {
      scale.y = vidAspect / quadAspect;
    } else {
      scale.x = quadAspect / vidAspect;
    }
    return (uv - 0.5) * scale + 0.5;
  }

  float interleavedGradientNoise(vec2 fragCoord, float seed) {
    vec2 p = fragCoord + fract(seed) * 5.588238;
    return fract(52.9829189 * fract(dot(p, vec2(0.06711056, 0.00583715))));
  }

  void main() {
    vec2 baseUv = coverUv(vUv, uQuadSize, uVideoSize);
    vec3 col = texture2D(uVideoMap, clamp(baseUv, 0.001, 0.999)).rgb;

    // Balanced center radial + top/bottom edge scrim for centered hero typography and HUD
    float centerDist = length((vUv - vec2(0.5, 0.5)) * vec2(1.0, 1.35));
    float centerScrim = (1.0 - smoothstep(0.08, 0.68, centerDist)) * 0.34;
    float topGrad = smoothstep(0.68, 1.0, vUv.y) * 0.38;
    float bottomGrad = smoothstep(0.36, 0.0, vUv.y) * 0.52;
    col *= (1.0 - clamp(0.18 + centerScrim + max(topGrad, bottomGrad), 0.0, 0.68));

    // Pixel-accurate SDF rounded corners when hero frame detaches on scroll
    vec2 pxPos = (vUv - 0.5) * uQuadSize;
    float dist = sdRoundBox(pxPos, uQuadSize * 0.5, uRadiusPx);
    float alpha = 1.0 - smoothstep(-1.2, 1.2, dist);
    if (alpha < 0.005) discard;

    float dither = (interleavedGradientNoise(gl_FragCoord.xy, uTime * 60.0) - 0.5) / 255.0;
    gl_FragColor = vec4(col + dither, alpha);
  }
`;

interface HeroGpuState {
  quadScene: THREE.Scene;
  quadCam: THREE.OrthographicCamera;
  quadGeo: THREE.PlaneGeometry;
  quadMat: THREE.ShaderMaterial;
  videoTex: THREE.VideoTexture | null;
  drawnFrames: number;
  readyFired: boolean;
}

function createHeroGpuState(w: number, h: number): HeroGpuState {
  const quadScene = new THREE.Scene();
  const quadCam = new THREE.OrthographicCamera(-1, 1, 1, -1, -2, 2);
  const quadGeo = new THREE.PlaneGeometry(2, 2, 24, 24);
  const quadMat = new THREE.ShaderMaterial({
    vertexShader: HERO_VIDEO_VERT,
    fragmentShader: HERO_VIDEO_FRAG,
    uniforms: {
      uVideoMap: { value: null },
      uQuadSize: { value: new THREE.Vector2(w, h) },
      uVideoSize: { value: new THREE.Vector2(1920, 1080) },
      uInset: { value: 0 },
      uScrollVelocity: { value: 0 },
      uRadiusPx: { value: 0 },
      uTime: { value: 0 },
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
    videoTex: null,
    drawnFrames: 0,
    readyFired: false,
  };
}

interface HeroStageProps {
  videoElRef: React.RefObject<HTMLVideoElement | null>;
  scrollProgressRef: React.RefObject<number>;
  scrollVelocityRef: React.RefObject<number>;
  onReady: () => void;
}

function HeroStage({
  videoElRef,
  scrollProgressRef,
  scrollVelocityRef,
  onReady,
}: HeroStageProps) {
  const { size } = useThree();
  const gpuRef = useRef<HeroGpuState | null>(null);
  const onReadyRef = useRef(onReady);

  useEffect(() => {
    onReadyRef.current = onReady;
  }, [onReady]);

  useEffect(() => {
    const g = createHeroGpuState(size.width || 1440, size.height || 900);
    gpuRef.current = g;

    return () => {
      gpuRef.current = null;
      g.videoTex?.dispose();
      g.quadGeo.dispose();
      g.quadMat.dispose();
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  useFrame((state) => {
    const g = gpuRef.current;
    const vid = videoElRef.current;
    if (!g || !vid || vid.readyState < 2) return;

    if (!g.videoTex) {
      const tex = new THREE.VideoTexture(vid);
      tex.colorSpace = THREE.SRGBColorSpace;
      tex.minFilter = THREE.LinearFilter;
      tex.magFilter = THREE.LinearFilter;
      tex.generateMipmaps = false;
      g.videoTex = tex;
      g.quadMat.uniforms.uVideoMap.value = tex;
    }

    if (vid.videoWidth > 0) {
      g.quadMat.uniforms.uVideoSize.value.set(vid.videoWidth, vid.videoHeight);
    }

    const t = state.clock.elapsedTime;
    const renderer = state.gl;
    const W = size.width || 1440;
    const H = size.height || 900;

    const scrollProg = scrollProgressRef.current ?? 0;
    const scrollVel = scrollVelocityRef.current ?? 0;

    const inset = THREE.MathUtils.smoothstep(scrollProg, 0.06, 0.92) * 0.105;
    const radiusPx = THREE.MathUtils.smoothstep(scrollProg, 0.04, 0.6) * 26.0;

    const qu = g.quadMat.uniforms;
    qu.uQuadSize.value.set(W * (1.0 - inset), H * (1.0 - inset));
    qu.uInset.value = inset;
    qu.uScrollVelocity.value = scrollVel;
    qu.uRadiusPx.value = radiusPx;
    qu.uTime.value = t;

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
  videoElRef,
  scrollProgressRef,
  scrollVelocityRef,
  onReady,
}: {
  active: boolean;
  videoElRef: React.RefObject<HTMLVideoElement | null>;
  scrollProgressRef: React.RefObject<number>;
  scrollVelocityRef: React.RefObject<number>;
  onReady: () => void;
}) {
  const perf = usePerfTier();

  if (!perf.ready || perf.tier === "low") {
    return null;
  }

  return (
    <div
      aria-hidden="true"
      className={`pointer-events-none absolute inset-0 z-[2] ${active ? "" : "invisible"}`}
    >
      <Canvas
        dpr={[1, Math.min(perf.dpr, 1.5)]}
        gl={{
          antialias: false,
          powerPreference: "high-performance",
          alpha: true,
          stencil: false,
          depth: false,
        }}
        frameloop={active ? "always" : "never"}
        onCreated={({ gl }) => {
          gl.autoClear = false;
          gl.setClearColor(0x000000, 0);
          gl.outputColorSpace = THREE.SRGBColorSpace;
          gl.toneMapping = THREE.NoToneMapping;
        }}
      >
        <HeroStage
          videoElRef={videoElRef}
          scrollProgressRef={scrollProgressRef}
          scrollVelocityRef={scrollVelocityRef}
          onReady={onReady}
        />
      </Canvas>
    </div>
  );
}
