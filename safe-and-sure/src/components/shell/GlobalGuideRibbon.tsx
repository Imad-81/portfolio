"use client";

import { Canvas, useFrame, useThree } from "@react-three/fiber";
import { useEffect, useRef } from "react";
import * as THREE from "@/node_modules/@types/three";
import { useShell } from "@/src/components/shell/ClientShell";
import { usePerfTier, type PerfTier } from "@/src/lib/perf-tier";

const FOV_DEG = 40;
const CAM_Z = 10;
const HALF_WIDTH = 0.13;

const MARKER_RIBBON_VERT = /* glsl */ `
  uniform float uTime;
  uniform vec2 uPointerWorld;
  uniform float uScrollVel;

  varying vec2 vUv;

  void main() {
    vUv = uv;
    vec3 pos = position;

    float waveX =
      sin(pos.y * 0.16 + uTime * 0.65) * 0.08 +
      cos(pos.y * 0.09 - uTime * 0.42) * 0.05;

    float velFlexX = sin(pos.y * 0.22) * uScrollVel * 0.14;
    float velFlexY = -uScrollVel * 0.10;

    vec2 toVert = pos.xy - uPointerWorld;
    float d2 = dot(toVert, toVert);
    float pull = exp(-d2 * 0.16);
    vec2 ptrBend = normalize(toVert + vec2(0.0001)) * pull * 0.28;

    pos.x += waveX + velFlexX + ptrBend.x;
    pos.y += velFlexY + ptrBend.y;

    gl_Position = projectionMatrix * modelViewMatrix * vec4(pos, 1.0);
  }
`;

const MARKER_RIBBON_FRAG = /* glsl */ `
  precision highp float;

  uniform vec3 uColor;
  uniform float uOpacity;

  varying vec2 vUv;

  void main() {
    float dist = abs(vUv.y - 0.5) * 2.0;
    float aa = max(fwidth(dist), 0.002);
    float edgeAlpha = 1.0 - smoothstep(1.0 - aa * 1.35, 1.0 + aa * 0.15, dist);
    float alpha = edgeAlpha * uOpacity;
    if (alpha < 0.004) discard;

    gl_FragColor = vec4(uColor, alpha);
  }
`;

function buildFlatRibbonGeometry(
  curve: THREE.Curve<THREE.Vector3>,
  segments: number,
  baseHalfWidth: number
): THREE.BufferGeometry {
  const vertexCount = (segments + 1) * 2;
  const positions = new Float32Array(vertexCount * 3);
  const uvs = new Float32Array(vertexCount * 2);
  const indices: number[] = [];

  const pt = new THREE.Vector3();
  const tangent = new THREE.Vector3();

  for (let i = 0; i <= segments; i++) {
    const u = i / segments;
    curve.getPointAt(u, pt);
    curve.getTangentAt(u, tangent);

    const len = Math.hypot(tangent.x, tangent.y) || 1;
    const tx = tangent.x / len;
    const ty = tangent.y / len;
    const nx = -ty;
    const ny = tx;

    // Uniform smooth marker stroke width for crisp circular loops
    const w = baseHalfWidth;
    const baseIdx = i * 2;

    positions[baseIdx * 3] = pt.x - nx * w;
    positions[baseIdx * 3 + 1] = pt.y - ny * w;
    positions[baseIdx * 3 + 2] = 0;
    uvs[baseIdx * 2] = u;
    uvs[baseIdx * 2 + 1] = 0;

    const rightIdx = baseIdx + 1;
    positions[rightIdx * 3] = pt.x + nx * w;
    positions[rightIdx * 3 + 1] = pt.y + ny * w;
    positions[rightIdx * 3 + 2] = 0;
    uvs[rightIdx * 2] = u;
    uvs[rightIdx * 2 + 1] = 1;
  }

  for (let i = 0; i < segments; i++) {
    const a = i * 2;
    const b = i * 2 + 1;
    const c = (i + 1) * 2;
    const d = (i + 1) * 2 + 1;
    indices.push(a, c, b, b, c, d);
  }

  const geo = new THREE.BufferGeometry();
  geo.setAttribute("position", new THREE.BufferAttribute(positions, 3));
  geo.setAttribute("uv", new THREE.BufferAttribute(uvs, 2));
  geo.setIndex(indices);
  geo.computeBoundingSphere();
  return geo;
}

interface LayoutMetrics {
  w: number;
  h: number;
  visibleW: number;
  visibleH: number;
  worldPerPx: number;
  docHeight: number;
}

function getLayoutMetrics(w: number, h: number): LayoutMetrics {
  const safeW = Math.max(w, 1);
  const safeH = Math.max(h, 1);
  const aspect = safeW / safeH;
  const visibleH = 2 * Math.tan(THREE.MathUtils.degToRad(FOV_DEG) / 2) * CAM_Z;
  const visibleW = visibleH * aspect;
  const worldPerPx = visibleH / safeH;
  const docHeight = Math.max(document.documentElement.scrollHeight, safeH * 2);
  return { w: safeW, h: safeH, visibleW, visibleH, worldPerPx, docHeight };
}

function docYToWorldY(docY: number, metrics: LayoutMetrics): number {
  return -(docY - metrics.h * 0.5) * metrics.worldPerPx;
}

function buildPageSplinePoints(metrics: LayoutMetrics): THREE.Vector3[] {
  const { h, visibleW, docHeight } = metrics;
  const sy = window.scrollY;
  const act2El = document.getElementById("act2-lifecycle");
  const rows = Array.from(document.querySelectorAll<HTMLElement>("[data-lifecycle-row]"));
  const act3El = document.getElementById("act3-projects");
  const projectPairs = Array.from(
    document.querySelectorAll<HTMLElement>("[data-project-pair]")
  );
  const act4El = document.getElementById("act4-depth");
  const act5El = document.getElementById("act5-partners");
  const act6El = document.getElementById("act6-footer");

  const pts: THREE.Vector3[] = [];
  const pushPoint = (xNorm: number, docY: number) => {
    const worldY = docYToWorldY(docY, metrics);
    if (pts.length > 0) {
      const prev = pts[pts.length - 1];
      const dyPx = (prev.y - worldY) / metrics.worldPerPx;
      if (dyPx > h * 1.05) {
        const midX = THREE.MathUtils.lerp(prev.x, xNorm * visibleW, 0.5);
        const midY = (prev.y + worldY) * 0.5;
        pts.push(new THREE.Vector3(midX, midY, 0));
      }
    }
    pts.push(new THREE.Vector3(xNorm * visibleW, worldY, 0));
  };

  // Appends tangent-matched lead-in + 14-point 1:1 world circular arc + lead-out
  const addCircularLoop = (
    cxWorld: number,
    cyDocY: number,
    radius: number,
    dir: 1 | -1
  ) => {
    const cyWorld = docYToWorldY(cyDocY, metrics);
    pts.push(
      new THREE.Vector3(
        cxWorld - dir * 1.45 * radius,
        cyWorld - 0.45 * radius,
        0
      )
    );

    const aStart = (-95 * Math.PI) / 180;
    const aEnd = (200 * Math.PI) / 180;
    const arcCount = 14;
    for (let k = 0; k < arcCount; k++) {
      const a = aStart + (aEnd - aStart) * (k / (arcCount - 1));
      pts.push(
        new THREE.Vector3(
          cxWorld + dir * radius * Math.cos(a),
          cyWorld + radius * Math.sin(a),
          0
        )
      );
    }

    pts.push(
      new THREE.Vector3(
        cxWorld - dir * 0.45 * radius,
        cyWorld - 1.65 * radius,
        0
      )
    );
  };

  const baseR = Math.min(1.18, metrics.visibleW * 0.135);

  // 1. Act 1 detach -> Loop 1 across the Act 1 -> Act 2 boundary
  pushPoint(-0.62, 0.22 * h);
  pushPoint(-0.24, 1.08 * h);

  const act2Top = act2El ? act2El.getBoundingClientRect().top + sy : 1.85 * h;
  const r1 = baseR * 1.04;
  const cy1 = act2Top + 0.06 * h;
  addCircularLoop(0.24 * visibleW, cy1, r1, 1);

  let lastDocY = cy1 + (1.65 * r1) / metrics.worldPerPx;
  const rowCenter = (idx: number) => {
    const r = rows[idx].getBoundingClientRect();
    return r.top + sy + r.height * 0.5;
  };

  // 2. Act 2 Stages 01-02: sweep across Stage 01 then drift off-screen left past Stage 02
  if (rows.length > 0) {
    const y0 = rowCenter(0);
    pushPoint(-0.18, y0);
    lastDocY = y0;
  }

  if (rows.length > 1) {
    const y1 = rowCenter(1);
    pushPoint(-0.68, Math.max(y1 - 0.06 * h, lastDocY + 0.20 * h));
    const exitLeftY = Math.max(y1 + 0.22 * h, lastDocY + 0.45 * h);
    pushPoint(-0.68, exitLeftY);
    lastDocY = exitLeftY;
  }

  // 3. Act 2 Stages 03-04: re-enter smoothly across Stage 03 -> Loop 2 before Stage 04
  if (rows.length > 2) {
    const y2 = rowCenter(2);
    const reEnterY = Math.max(y2, lastDocY + 0.18 * h);
    pushPoint(0.06, reEnterY);
    lastDocY = reEnterY;
  }

  if (rows.length > 3) {
    const y2 = rowCenter(2);
    const y3 = rowCenter(3);
    const mid23 = Math.max((y2 + y3) * 0.5, lastDocY + 0.26 * h);
    const r2 = baseR * 0.96;
    addCircularLoop(0.24 * visibleW, mid23, r2, 1);
    lastDocY = mid23 + (1.65 * r2) / metrics.worldPerPx;
  }

  // 4. Act 2 Stage 05: sweep cleanly off-screen right so Stage 05 breathes
  if (rows.length > 4) {
    const y4 = rowCenter(4);
    pushPoint(0.70, Math.max(y4 - 0.05 * h, lastDocY + 0.16 * h));
    const exitRightY = Math.max(y4 + 0.26 * h, lastDocY + 0.44 * h);
    pushPoint(0.70, exitRightY);
    lastDocY = exitRightY;
  }

  // 5. Act 3 Pairs 1-3: re-enter across header -> Pair 1 -> Loop 3 -> exit off-screen left
  if (act3El) {
    const act3Top = act3El.getBoundingClientRect().top + sy;
    const headerDocY = Math.max(act3Top + 0.08 * h, lastDocY + 0.22 * h);
    pushPoint(0.22, headerDocY);
    lastDocY = headerDocY;

    const pairCenter = (idx: number) => {
      const r = projectPairs[idx].getBoundingClientRect();
      return r.top + sy + r.height * 0.5;
    };

    if (projectPairs.length > 0) {
      const py0 = Math.max(pairCenter(0), lastDocY + 0.24 * h);
      pushPoint(0.0, py0);
      lastDocY = py0;
    }

    if (projectPairs.length > 1) {
      const py0 = pairCenter(0);
      const py1 = pairCenter(1);
      const pMid01 = (py0 + py1) * 0.5;
      const pr3 = baseR * 0.90;
      if (pMid01 > lastDocY + (1.0 * pr3) / metrics.worldPerPx) {
        addCircularLoop(-0.02 * visibleW, pMid01, pr3, -1);
      }
      const nextPy1 = Math.max(py1, pMid01 + (1.75 * pr3) / metrics.worldPerPx);
      pushPoint(0.04, nextPy1);
      lastDocY = nextPy1;
    }

    if (projectPairs.length > 2) {
      const py2 = pairCenter(2);
      const outLeftY = Math.max(py2, lastDocY + 0.26 * h);
      pushPoint(-0.68, outLeftY);
      const exitY = outLeftY + 0.36 * h;
      pushPoint(-0.64, exitY);
      lastDocY = exitY;
    }
  }

  // Park ribbon gracefully off-screen left across Act 4, then sweep behind detaching frame into Act 5
  if (act4El) {
    const rect4 = act4El.getBoundingClientRect();
    const act4Bottom = rect4.top + sy + rect4.height;
    while (lastDocY + 0.90 * h < act4Bottom - 0.85 * h) {
      lastDocY += 0.90 * h;
      pushPoint(-0.72, lastDocY);
    }
    const detachSweepY = Math.max(act4Bottom - 0.55 * h, lastDocY + 0.16 * h);
    pushPoint(-0.24, detachSweepY);
    lastDocY = detachSweepY;
  }

  // Cross smoothly into circular loop on Act 5 header, glide behind strips, and exit right
  if (act5El) {
    const rect5 = act5El.getBoundingClientRect();
    const act5Top = rect5.top + sy;
    const act5Height = Math.max(rect5.height, h);
    const loop5Y = Math.max(act5Top + 0.06 * h, lastDocY + 0.24 * h);
    const r5 = baseR * 0.96;
    addCircularLoop(0.24 * visibleW, loop5Y, r5, 1);
    const afterLoopY = loop5Y + (1.65 * r5) / metrics.worldPerPx;
    const midY = Math.max(act5Top + act5Height * 0.56, afterLoopY + 0.25 * h);
    pushPoint(-0.20, midY);
    const exitY = Math.max(act5Top + act5Height - 0.08 * h, midY + 0.35 * h);
    pushPoint(0.68, exitY);
    lastDocY = exitY;
  }

  // Park ribbon gracefully off-screen right across Act 6's monumental white footer
  if (act6El) {
    const rect6 = act6El.getBoundingClientRect();
    const act6Bottom = rect6.top + sy + rect6.height;
    while (lastDocY < act6Bottom + 0.60 * h) {
      lastDocY += 0.80 * h;
      pushPoint(0.72, lastDocY);
    }
  }

  // 6. Future acts: sparse off-screen/on-screen glides with a circular loop once every 4 steps
  let stepIdx = 0;
  while (lastDocY < docHeight + 0.60 * h) {
    lastDocY += 0.72 * h;
    const dir: 1 | -1 = stepIdx % 2 === 0 ? 1 : -1;
    if (stepIdx % 4 === 2) {
      addCircularLoop(dir * 0.24 * visibleW, lastDocY, baseR * 0.94, dir);
      lastDocY += (1.65 * baseR * 0.94) / metrics.worldPerPx;
    } else {
      const xOff = stepIdx % 2 === 0 ? dir * 0.68 : dir * 0.26;
      pushPoint(xOff, lastDocY);
    }
    stepIdx++;
  }

  return pts;
}

interface RibbonGpuState {
  scene: THREE.Scene;
  cam: THREE.PerspectiveCamera;
  ribbonMat: THREE.ShaderMaterial;
  ribbonMesh: THREE.Mesh;
  ribbonGeo: THREE.BufferGeometry;
  worldPerPx: number;
  visibleW: number;
  visibleH: number;
  viewportH: number;
  viewportW: number;
  docHeight: number;
}

function createRibbonGeometry(metrics: LayoutMetrics, tier: PerfTier): THREE.BufferGeometry {
  const pts = buildPageSplinePoints(metrics);
  const curve = new THREE.CatmullRomCurve3(pts, false, "centripetal", 0.5);
  const segments = tier === "high" ? 900 : 560;
  const effectiveHalfWidth = Math.min(HALF_WIDTH, metrics.visibleW * 0.022);
  return buildFlatRibbonGeometry(curve, segments, effectiveHalfWidth);
}

function RibbonStage({
  tier,
  lenisScrollRef,
}: {
  tier: PerfTier;
  lenisScrollRef: React.RefObject<number>;
}) {
  const { size } = useThree();
  const gpuRef = useRef<RibbonGpuState | null>(null);
  const pointerRef = useRef({ x: 0.5, y: 0.5, smoothX: 0.5, smoothY: 0.5 });
  const scrollRef = useRef({ prevY: 0, velSmooth: 0 });
  const wasClearedRef = useRef(false);

  useEffect(() => {
    const w = size.width || window.innerWidth || 1440;
    const h = size.height || window.innerHeight || 900;
    const metrics = getLayoutMetrics(w, h);
    scrollRef.current.prevY = window.scrollY;

    const scene = new THREE.Scene();
    const cam = new THREE.PerspectiveCamera(FOV_DEG, w / Math.max(h, 1), 0.1, 100);
    cam.position.set(0, -window.scrollY * metrics.worldPerPx, CAM_Z);

    const ribbonGeo = createRibbonGeometry(metrics, tier);
    const ribbonMat = new THREE.ShaderMaterial({
      vertexShader: MARKER_RIBBON_VERT,
      fragmentShader: MARKER_RIBBON_FRAG,
      uniforms: {
        uTime: { value: 0 },
        uPointerWorld: { value: new THREE.Vector2(0, 0) },
        uScrollVel: { value: 0 },
        uColor: { value: new THREE.Color("#2DA308") },
        uOpacity: { value: 0 },
      },
      transparent: true,
      depthTest: false,
      depthWrite: false,
      side: THREE.DoubleSide,
    });

    const ribbonMesh = new THREE.Mesh(ribbonGeo, ribbonMat);
    ribbonMesh.frustumCulled = false;
    scene.add(ribbonMesh);

    const state: RibbonGpuState = {
      scene,
      cam,
      ribbonMat,
      ribbonMesh,
      ribbonGeo,
      worldPerPx: metrics.worldPerPx,
      visibleW: metrics.visibleW,
      visibleH: metrics.visibleH,
      viewportH: metrics.h,
      viewportW: metrics.w,
      docHeight: metrics.docHeight,
    };
    gpuRef.current = state;

    let rebuildTimer: number | null = null;
    const scheduleRebuild = (force?: boolean) => {
      if (rebuildTimer !== null) window.clearTimeout(rebuildTimer);
      rebuildTimer = window.setTimeout(() => {
        const g = gpuRef.current;
        if (!g) return;
        const curW = window.innerWidth || g.viewportW;
        const curH = window.innerHeight || g.viewportH;
        const nextMetrics = getLayoutMetrics(curW, curH);

        if (
          !force &&
          Math.abs(nextMetrics.docHeight - g.docHeight) <= 16 &&
          Math.abs(nextMetrics.w - g.viewportW) <= 16 &&
          Math.abs(nextMetrics.h - g.viewportH) <= 16
        ) {
          return;
        }

        const nextGeo = createRibbonGeometry(nextMetrics, tier);
        g.ribbonMesh.geometry = nextGeo;
        g.ribbonGeo.dispose();

        g.ribbonGeo = nextGeo;
        g.worldPerPx = nextMetrics.worldPerPx;
        g.visibleW = nextMetrics.visibleW;
        g.visibleH = nextMetrics.visibleH;
        g.viewportW = nextMetrics.w;
        g.viewportH = nextMetrics.h;
        g.docHeight = nextMetrics.docHeight;
        g.cam.aspect = nextMetrics.w / Math.max(nextMetrics.h, 1);
        g.cam.updateProjectionMatrix();
      }, 120);
    };

    const resizeObs = new ResizeObserver(() => scheduleRebuild(false));
    resizeObs.observe(document.body);

    const onWinResize = () => scheduleRebuild(true);
    window.addEventListener("resize", onWinResize, { passive: true });

    const onPointerMove = (e: PointerEvent) => {
      pointerRef.current.x = e.clientX / (window.innerWidth || 1440);
      pointerRef.current.y = 1.0 - e.clientY / (window.innerHeight || 900);
    };
    window.addEventListener("pointermove", onPointerMove, { passive: true });

    const initTimer = window.setTimeout(() => scheduleRebuild(false), 350);

    return () => {
      if (rebuildTimer !== null) window.clearTimeout(rebuildTimer);
      window.clearTimeout(initTimer);
      resizeObs.disconnect();
      window.removeEventListener("resize", onWinResize);
      window.removeEventListener("pointermove", onPointerMove);
      gpuRef.current = null;
      state.ribbonGeo.dispose();
      state.ribbonMat.dispose();
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [tier]);

  useEffect(() => {
    const g = gpuRef.current;
    if (!g) return;
    const w = size.width || 1440;
    const h = size.height || 900;
    if (Math.abs(w - g.viewportW) <= 2 && Math.abs(h - g.viewportH) <= 2) return;
    const metrics = getLayoutMetrics(w, h);
    g.worldPerPx = metrics.worldPerPx;
    g.visibleW = metrics.visibleW;
    g.visibleH = metrics.visibleH;
    g.viewportW = metrics.w;
    g.viewportH = metrics.h;
    g.cam.aspect = metrics.w / Math.max(metrics.h, 1);
    g.cam.updateProjectionMatrix();
  }, [size.width, size.height]);

  useFrame((state, dtRaw) => {
    const g = gpuRef.current;
    if (!g) return;

    const dt = Math.min(dtRaw, 0.033);
    const t = state.clock.elapsedTime;
    const sy = lenisScrollRef.current ?? window.scrollY;
    const h = g.viewportH || 900;

    // Track exponentially smoothed scroll velocity even while hero is clean at top
    const dy = sy - scrollRef.current.prevY;
    scrollRef.current.prevY = sy;
    const instVel = dt > 0.001 ? THREE.MathUtils.clamp((dy / dt) * 0.0008, -1.2, 1.2) : 0;
    const velLerp = 1 - Math.exp(-9.0 * dt);
    scrollRef.current.velSmooth += (instVel - scrollRef.current.velSmooth) * velLerp;

    const opacity = THREE.MathUtils.smoothstep(sy, 0.04 * h, 0.18 * h);
    if (opacity < 0.002) {
      if (!wasClearedRef.current) {
        state.gl.clearColor();
        wasClearedRef.current = true;
      }
      return;
    }
    wasClearedRef.current = false;

    const p = pointerRef.current;
    const follow = 1 - Math.exp(-6.0 * dt);
    p.smoothX += (p.x - p.smoothX) * follow;
    p.smoothY += (p.y - p.smoothY) * follow;

    const camY = -sy * g.worldPerPx;
    g.cam.position.y = camY;

    const ptrWorldX = (p.smoothX - 0.5) * g.visibleW;
    const ptrWorldY = camY + (p.smoothY - 0.5) * g.visibleH;

    g.ribbonMat.uniforms.uTime.value = t;
    g.ribbonMat.uniforms.uPointerWorld.value.set(ptrWorldX, ptrWorldY);
    g.ribbonMat.uniforms.uScrollVel.value = scrollRef.current.velSmooth;
    g.ribbonMat.uniforms.uOpacity.value = opacity;

    state.gl.clearColor();
    state.gl.render(g.scene, g.cam);
  }, 1);

  return null;
}

export default function GlobalGuideRibbon() {
  const perf = usePerfTier();
  const { lenisScrollRef } = useShell();

  if (!perf.ready || perf.tier === "low") {
    return null;
  }

  return (
    <div aria-hidden="true" className="pointer-events-none fixed inset-0 z-[5]">
      <Canvas
        dpr={[1, Math.min(perf.dpr, 1.5)]}
        frameloop="always"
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
        <RibbonStage tier={perf.tier} lenisScrollRef={lenisScrollRef} />
      </Canvas>
    </div>
  );
}
