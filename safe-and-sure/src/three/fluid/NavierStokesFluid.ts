import * as THREE from "@/node_modules/@types/three";

const BASE_VERT = /* glsl */ `
  varying vec2 vUv;
  void main() {
    vUv = uv;
    gl_Position = vec4(position.xy, 0.0, 1.0);
  }
`;

const SPLAT_FRAG = /* glsl */ `
  precision highp float;

  uniform sampler2D uTarget;
  uniform float uAspect;
  uniform vec2 uPointer;
  uniform vec2 uDelta;
  uniform float uRadius;
  uniform vec2 uClickOrigin;
  uniform float uClickStrength;
  uniform float uClickRadius;
  uniform float uScrollImpulse;

  varying vec2 vUv;

  void main() {
    vec2 vel = texture2D(uTarget, vUv).xy;

    // 1. Gaussian pointer velocity splat
    vec2 p = vUv - uPointer;
    p.x *= uAspect;
    float splat = exp(-dot(p, p) / max(uRadius, 0.0001));
    vel += uDelta * splat;

    // 2. Radial click shockwave impulse
    if (uClickStrength > 0.001) {
      vec2 cp = vUv - uClickOrigin;
      cp.x *= uAspect;
      float dist = length(cp);
      float ring = exp(-pow((dist - uClickRadius) * 16.0, 2.0));
      vec2 dir = dist > 0.0001 ? cp / dist : vec2(0.0, 1.0);
      vel += dir * ring * uClickStrength;
    }

    // 3. Subtle scroll momentum ripple across center horizontal band
    if (abs(uScrollImpulse) > 0.001) {
      float band = exp(-pow((vUv.y - 0.5) * 2.2, 2.0));
      vel.y += uScrollImpulse * band * 0.14;
    }

    gl_FragColor = vec4(clamp(vel, vec2(-18.0), vec2(18.0)), 0.0, 1.0);
  }
`;

const CURL_FRAG = /* glsl */ `
  precision highp float;

  uniform sampler2D uVelocity;
  uniform vec2 uTexelSize;

  varying vec2 vUv;

  void main() {
    float L = texture2D(uVelocity, vUv - vec2(uTexelSize.x, 0.0)).y;
    float R = texture2D(uVelocity, vUv + vec2(uTexelSize.x, 0.0)).y;
    float T = texture2D(uVelocity, vUv + vec2(0.0, uTexelSize.y)).x;
    float B = texture2D(uVelocity, vUv - vec2(0.0, uTexelSize.y)).x;
    float vorticity = 0.5 * (R - L - T + B);
    gl_FragColor = vec4(vorticity, 0.0, 0.0, 1.0);
  }
`;

const VORTICITY_FRAG = /* glsl */ `
  precision highp float;

  uniform sampler2D uVelocity;
  uniform sampler2D uCurl;
  uniform vec2 uTexelSize;
  uniform float uCurlStrength;
  uniform float uDt;

  varying vec2 vUv;

  void main() {
    float L = texture2D(uCurl, vUv - vec2(uTexelSize.x, 0.0)).x;
    float R = texture2D(uCurl, vUv + vec2(uTexelSize.x, 0.0)).x;
    float T = texture2D(uCurl, vUv + vec2(0.0, uTexelSize.y)).x;
    float B = texture2D(uCurl, vUv - vec2(0.0, uTexelSize.y)).x;
    float C = texture2D(uCurl, vUv).x;

    vec2 force = 0.5 * vec2(abs(T) - abs(B), abs(R) - abs(L));
    force /= length(force) + 0.0001;
    force *= uCurlStrength * C;

    vec2 vel = texture2D(uVelocity, vUv).xy + force * uDt;
    gl_FragColor = vec4(clamp(vel, vec2(-18.0), vec2(18.0)), 0.0, 1.0);
  }
`;

const DIVERGENCE_FRAG = /* glsl */ `
  precision highp float;

  uniform sampler2D uVelocity;
  uniform vec2 uTexelSize;

  varying vec2 vUv;

  void main() {
    float L = texture2D(uVelocity, vUv - vec2(uTexelSize.x, 0.0)).x;
    float R = texture2D(uVelocity, vUv + vec2(uTexelSize.x, 0.0)).x;
    float T = texture2D(uVelocity, vUv + vec2(0.0, uTexelSize.y)).y;
    float B = texture2D(uVelocity, vUv - vec2(0.0, uTexelSize.y)).y;

    vec2 C = texture2D(uVelocity, vUv).xy;
    if (vUv.x - uTexelSize.x < 0.0) L = -C.x;
    if (vUv.x + uTexelSize.x > 1.0) R = -C.x;
    if (vUv.y + uTexelSize.y > 1.0) T = -C.y;
    if (vUv.y - uTexelSize.y < 0.0) B = -C.y;

    float div = 0.5 * (R - L + T - B);
    gl_FragColor = vec4(div, 0.0, 0.0, 1.0);
  }
`;

const CLEAR_FRAG = /* glsl */ `
  precision highp float;

  uniform sampler2D uTexture;
  uniform float uValue;

  varying vec2 vUv;

  void main() {
    gl_FragColor = uValue * texture2D(uTexture, vUv);
  }
`;

const PRESSURE_FRAG = /* glsl */ `
  precision highp float;

  uniform sampler2D uPressure;
  uniform sampler2D uDivergence;
  uniform vec2 uTexelSize;

  varying vec2 vUv;

  void main() {
    float L = texture2D(uPressure, vUv - vec2(uTexelSize.x, 0.0)).x;
    float R = texture2D(uPressure, vUv + vec2(uTexelSize.x, 0.0)).x;
    float T = texture2D(uPressure, vUv + vec2(0.0, uTexelSize.y)).x;
    float B = texture2D(uPressure, vUv - vec2(0.0, uTexelSize.y)).x;
    float divergence = texture2D(uDivergence, vUv).x;
    float pressure = (L + R + B + T - divergence) * 0.25;
    gl_FragColor = vec4(pressure, 0.0, 0.0, 1.0);
  }
`;

const GRADIENT_SUBTRACT_FRAG = /* glsl */ `
  precision highp float;

  uniform sampler2D uPressure;
  uniform sampler2D uVelocity;
  uniform vec2 uTexelSize;

  varying vec2 vUv;

  void main() {
    float L = texture2D(uPressure, vUv - vec2(uTexelSize.x, 0.0)).x;
    float R = texture2D(uPressure, vUv + vec2(uTexelSize.x, 0.0)).x;
    float T = texture2D(uPressure, vUv + vec2(0.0, uTexelSize.y)).x;
    float B = texture2D(uPressure, vUv - vec2(0.0, uTexelSize.y)).x;
    vec2 vel = texture2D(uVelocity, vUv).xy;
    vel -= vec2(R - L, T - B) * 0.5;
    gl_FragColor = vec4(vel, 0.0, 1.0);
  }
`;

const ADVECTION_FRAG = /* glsl */ `
  precision highp float;

  uniform sampler2D uVelocity;
  uniform sampler2D uSource;
  uniform vec2 uTexelSize;
  uniform float uDt;
  uniform float uDissipation;

  varying vec2 vUv;

  void main() {
    vec2 coord = clamp(vUv - uDt * texture2D(uVelocity, vUv).xy * uTexelSize, vec2(0.001), vec2(0.999));
    vec4 result = texture2D(uSource, coord);
    float decay = 1.0 + uDissipation * uDt;
    gl_FragColor = result / decay;
  }
`;

interface PingPong {
  read: THREE.WebGLRenderTarget;
  write: THREE.WebGLRenderTarget;
  swap: () => void;
}

function createTarget(w: number, h: number): THREE.WebGLRenderTarget {
  return new THREE.WebGLRenderTarget(w, h, {
    minFilter: THREE.LinearFilter,
    magFilter: THREE.LinearFilter,
    format: THREE.RGBAFormat,
    type: THREE.HalfFloatType,
    depthBuffer: false,
    stencilBuffer: false,
    wrapS: THREE.ClampToEdgeWrapping,
    wrapT: THREE.ClampToEdgeWrapping,
  });
}

function createPingPong(w: number, h: number): PingPong {
  const pair: PingPong = {
    read: createTarget(w, h),
    write: createTarget(w, h),
    swap() {
      const tmp = pair.read;
      pair.read = pair.write;
      pair.write = tmp;
    },
  };
  return pair;
}

/**
 * Real-time 2D incompressible Navier-Stokes GPGPU fluid solver.
 * Zero per-frame JS allocations; outputs a divergence-free velocity texture for optical refraction.
 */
export class NavierStokesFluid {
  private simW: number;
  private simH: number;
  private pressureIters: number;

  private velocity: PingPong;
  private pressure: PingPong;
  private curl: THREE.WebGLRenderTarget;
  private divergence: THREE.WebGLRenderTarget;

  private quadGeo: THREE.PlaneGeometry;
  private quadMesh: THREE.Mesh;
  private scene: THREE.Scene;
  private cam: THREE.OrthographicCamera;

  private splatMat: THREE.ShaderMaterial;
  private curlMat: THREE.ShaderMaterial;
  private vorticityMat: THREE.ShaderMaterial;
  private divergenceMat: THREE.ShaderMaterial;
  private clearMat: THREE.ShaderMaterial;
  private pressureMat: THREE.ShaderMaterial;
  private gradSubtractMat: THREE.ShaderMaterial;
  private advectionMat: THREE.ShaderMaterial;

  private texelSize = new THREE.Vector2();

  constructor(viewportW: number, viewportH: number, pressureIters = 14) {
    const aspect = viewportW / Math.max(viewportH, 1);
    this.simW = 256;
    this.simH = Math.max(128, Math.round(256 / Math.max(aspect, 0.5)));
    this.pressureIters = pressureIters;
    this.texelSize.set(1 / this.simW, 1 / this.simH);

    this.velocity = createPingPong(this.simW, this.simH);
    this.pressure = createPingPong(this.simW, this.simH);
    this.curl = createTarget(this.simW, this.simH);
    this.divergence = createTarget(this.simW, this.simH);

    this.quadGeo = new THREE.PlaneGeometry(2, 2);
    this.scene = new THREE.Scene();
    this.cam = new THREE.OrthographicCamera(-1, 1, 1, -1, 0, 1);

    const makeMat = (fragmentShader: string, uniforms: Record<string, THREE.IUniform>) =>
      new THREE.ShaderMaterial({
        vertexShader: BASE_VERT,
        fragmentShader,
        uniforms,
        depthTest: false,
        depthWrite: false,
      });

    this.splatMat = makeMat(SPLAT_FRAG, {
      uTarget: { value: null },
      uAspect: { value: aspect },
      uPointer: { value: new THREE.Vector2(0.5, 0.5) },
      uDelta: { value: new THREE.Vector2(0, 0) },
      uRadius: { value: 0.0028 },
      uClickOrigin: { value: new THREE.Vector2(0.5, 0.5) },
      uClickStrength: { value: 0 },
      uClickRadius: { value: 0.02 },
      uScrollImpulse: { value: 0 },
    });

    this.curlMat = makeMat(CURL_FRAG, {
      uVelocity: { value: null },
      uTexelSize: { value: this.texelSize },
    });

    this.vorticityMat = makeMat(VORTICITY_FRAG, {
      uVelocity: { value: null },
      uCurl: { value: null },
      uTexelSize: { value: this.texelSize },
      uCurlStrength: { value: 26.0 },
      uDt: { value: 0.016 },
    });

    this.divergenceMat = makeMat(DIVERGENCE_FRAG, {
      uVelocity: { value: null },
      uTexelSize: { value: this.texelSize },
    });

    this.clearMat = makeMat(CLEAR_FRAG, {
      uTexture: { value: null },
      uValue: { value: 0.82 },
    });

    this.pressureMat = makeMat(PRESSURE_FRAG, {
      uPressure: { value: null },
      uDivergence: { value: null },
      uTexelSize: { value: this.texelSize },
    });

    this.gradSubtractMat = makeMat(GRADIENT_SUBTRACT_FRAG, {
      uPressure: { value: null },
      uVelocity: { value: null },
      uTexelSize: { value: this.texelSize },
    });

    this.advectionMat = makeMat(ADVECTION_FRAG, {
      uVelocity: { value: null },
      uSource: { value: null },
      uTexelSize: { value: this.texelSize },
      uDt: { value: 0.016 },
      uDissipation: { value: 1.65 },
    });

    this.quadMesh = new THREE.Mesh(this.quadGeo, this.splatMat);
    this.quadMesh.frustumCulled = false;
    this.scene.add(this.quadMesh);
  }

  get velocityTexture(): THREE.Texture {
    return this.velocity.read.texture;
  }

  resize(viewportW: number, viewportH: number) {
    const aspect = viewportW / Math.max(viewportH, 1);
    const nextH = Math.max(128, Math.round(256 / Math.max(aspect, 0.5)));
    if (nextH !== this.simH) {
      this.simH = nextH;
      this.texelSize.set(1 / this.simW, 1 / this.simH);
      this.velocity.read.setSize(this.simW, this.simH);
      this.velocity.write.setSize(this.simW, this.simH);
      this.pressure.read.setSize(this.simW, this.simH);
      this.pressure.write.setSize(this.simW, this.simH);
      this.curl.setSize(this.simW, this.simH);
      this.divergence.setSize(this.simW, this.simH);
    }
    this.splatMat.uniforms.uAspect.value = aspect;
  }

  private blit(renderer: THREE.WebGLRenderer, mat: THREE.ShaderMaterial, target: THREE.WebGLRenderTarget) {
    this.quadMesh.material = mat;
    renderer.setRenderTarget(target);
    renderer.render(this.scene, this.cam);
  }

  step(
    renderer: THREE.WebGLRenderer,
    dt: number,
    pointerX: number,
    pointerY: number,
    deltaX: number,
    deltaY: number,
    scrollImpulse: number,
    clickOriginX: number,
    clickOriginY: number,
    clickStrength: number,
    clickRadius: number
  ) {
    const clampedDt = Math.min(dt, 0.033);

    // 1. Splat pointer velocity + click shockwave
    this.splatMat.uniforms.uTarget.value = this.velocity.read.texture;
    this.splatMat.uniforms.uPointer.value.set(pointerX, pointerY);
    this.splatMat.uniforms.uDelta.value.set(deltaX, deltaY);
    this.splatMat.uniforms.uClickOrigin.value.set(clickOriginX, clickOriginY);
    this.splatMat.uniforms.uClickStrength.value = clickStrength;
    this.splatMat.uniforms.uClickRadius.value = clickRadius;
    this.splatMat.uniforms.uScrollImpulse.value = scrollImpulse;
    this.blit(renderer, this.splatMat, this.velocity.write);
    this.velocity.swap();

    // 2. Curl
    this.curlMat.uniforms.uVelocity.value = this.velocity.read.texture;
    this.blit(renderer, this.curlMat, this.curl);

    // 3. Vorticity confinement
    this.vorticityMat.uniforms.uVelocity.value = this.velocity.read.texture;
    this.vorticityMat.uniforms.uCurl.value = this.curl.texture;
    this.vorticityMat.uniforms.uDt.value = clampedDt;
    this.blit(renderer, this.vorticityMat, this.velocity.write);
    this.velocity.swap();

    // 4. Divergence
    this.divergenceMat.uniforms.uVelocity.value = this.velocity.read.texture;
    this.blit(renderer, this.divergenceMat, this.divergence);

    // 5. Clear / damp pressure
    this.clearMat.uniforms.uTexture.value = this.pressure.read.texture;
    this.blit(renderer, this.clearMat, this.pressure.write);
    this.pressure.swap();

    // 6. Jacobi pressure solve
    this.pressureMat.uniforms.uDivergence.value = this.divergence.texture;
    for (let i = 0; i < this.pressureIters; i++) {
      this.pressureMat.uniforms.uPressure.value = this.pressure.read.texture;
      this.blit(renderer, this.pressureMat, this.pressure.write);
      this.pressure.swap();
    }

    // 7. Gradient subtraction
    this.gradSubtractMat.uniforms.uPressure.value = this.pressure.read.texture;
    this.gradSubtractMat.uniforms.uVelocity.value = this.velocity.read.texture;
    this.blit(renderer, this.gradSubtractMat, this.velocity.write);
    this.velocity.swap();

    // 8. Semi-Lagrangian self-advection
    this.advectionMat.uniforms.uVelocity.value = this.velocity.read.texture;
    this.advectionMat.uniforms.uSource.value = this.velocity.read.texture;
    this.advectionMat.uniforms.uDt.value = clampedDt;
    this.blit(renderer, this.advectionMat, this.velocity.write);
    this.velocity.swap();

    renderer.setRenderTarget(null);
  }

  dispose() {
    this.velocity.read.dispose();
    this.velocity.write.dispose();
    this.pressure.read.dispose();
    this.pressure.write.dispose();
    this.curl.dispose();
    this.divergence.dispose();
    this.quadGeo.dispose();
    this.splatMat.dispose();
    this.curlMat.dispose();
    this.vorticityMat.dispose();
    this.divergenceMat.dispose();
    this.clearMat.dispose();
    this.pressureMat.dispose();
    this.gradSubtractMat.dispose();
    this.advectionMat.dispose();
  }
}
