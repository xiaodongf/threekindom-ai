import * as THREE from 'three';
import { EffectComposer } from 'three/addons/postprocessing/EffectComposer.js';
import { OutputPass } from 'three/addons/postprocessing/OutputPass.js';
import { FullScreenQuad, Pass } from 'three/addons/postprocessing/Pass.js';
import { RenderPass } from 'three/addons/postprocessing/RenderPass.js';
import { activeSceneFx } from '../../utils/sceneFx.js';

/**
 * Lens and brush effects that read the scene's depth buffer.
 *
 * - Depth of field: a lens focused on what the camera looks at. On the campaign map and in the
 *   city it reads as tilt-shift (the near and far ground soften and the view becomes a model);
 *   in the duel and the war theater it separates the generals from the ring of soldiers behind.
 * - Light shafts: bright, distant sky near the painted sun is smeared toward the sun's place on
 *   screen, so it glows round the riders, banners and spears standing against it.
 * - Ink outlines: breaks in depth are drawn as a dark brush line that wavers a little, which
 *   ties the 3D models to the painted art around them.
 *
 * One full-screen pass does all three. It must come straight after the scene is drawn, while
 * the composer's read buffer still holds the scene and its depth. Each scene says which of the
 * three it uses and how strongly; the player's switches (`utils/sceneFx`) turn them on and off
 * live, and with all three off the pass is skipped.
 */
export interface DepthFxOptions {
  /** Which effects this scene uses */
  dof?: boolean;
  rays?: boolean;
  ink?: boolean;
  /** Whether the quality tier allows depth of field and the glow (default: the tier in force) */
  lens?: boolean;
  /** Blur strength per unit of relative distance from the focus plane */
  aperture?: number;
  /** Largest blur radius in pixels at pixel ratio 1 */
  maxBlur?: number;
  /** Share of the focus distance on either side that stays fully sharp */
  focusRange?: number;
  /** Light-shaft strength */
  raysStrength?: number;
  /**
   * Distance from the lens beyond which a pixel counts as painted sky, the only thing the glow
   * comes from (nearer than the backdrop, so a brazier or a blast is never taken for the sun)
   */
  skyFrom?: number;
  /** Ink line strength */
  inkStrength?: number;
  inkColor?: THREE.ColorRepresentation;
}

const VERT = /* glsl */ `
varying vec2 vUv;
void main() {
  vUv = uv;
  gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
}
`;

const FRAG = /* glsl */ `
uniform sampler2D tDiffuse;
uniform sampler2D tDepth;
uniform float uNear;
uniform float uFar;
uniform vec2 uRes;
uniform float uPixel;

uniform float uDof;
uniform float uFocus;
uniform float uAperture;
uniform float uMaxBlur;
uniform float uFocusRange;

uniform float uRays;
uniform vec2 uSun;
uniform float uSunVis;
uniform vec3 uRayTint;
uniform float uThreshold;
uniform float uSkyFrom;

uniform float uInk;
uniform vec3 uInkColor;

varying vec2 vUv;

float viewDist(float d) {
  float z = d * 2.0 - 1.0;
  return (2.0 * uNear * uFar) / (uFar + uNear - z * (uFar - uNear));
}
float depthAt(vec2 uv) { return viewDist(texture2D(tDepth, uv).r); }

float coc(float dist) {
  float c = abs(dist - uFocus) / max(dist, 1e-3);
  return clamp(max(0.0, c - uFocusRange) * uAperture, 0.0, 1.0);
}

float hash(vec2 p) { return fract(sin(dot(p, vec2(12.9898, 78.233))) * 43758.5453); }
float vnoise(vec2 p) {
  vec2 i = floor(p); vec2 f = fract(p); f = f * f * (3.0 - 2.0 * f);
  return mix(mix(hash(i), hash(i + vec2(1.0, 0.0)), f.x), mix(hash(i + vec2(0.0, 1.0)), hash(i + vec2(1.0, 1.0)), f.x), f.y);
}

void main() {
  vec2 px = 1.0 / uRes;
  float d0 = depthAt(vUv);
  vec3 sharp = texture2D(tDiffuse, vUv).rgb;
  vec3 col = sharp;
  float c0 = uDof > 0.0 ? coc(d0) : 0.0;

  // --- depth of field: a golden-angle disc gathered around the pixel. A nearer sample only
  // counts when its own blur reaches this far, so a sharp subject never smears onto the blurred
  // ground behind it.
  if (uDof > 0.0) {
    float rad = c0 * uMaxBlur * uPixel;
    if (rad > 0.6) {
      vec3 acc = sharp;
      float wsum = 1.0;
      for (int i = 1; i < 48; i++) {
        float fi = float(i);
        float r = sqrt((fi + 0.5) / 48.0);
        float a = fi * 2.39996323;
        vec2 suv = vUv + vec2(cos(a), sin(a)) * r * rad * px;
        float sd = depthAt(suv);
        float reach = coc(sd) * uMaxBlur * uPixel;
        float w = sd >= d0 ? 1.0 : smoothstep(r * rad - 1.5, r * rad + 1.5, reach);
        vec3 s = texture2D(tDiffuse, suv).rgb;
        // Bright points open into soft discs, as highlights do through a real lens
        w *= 1.0 + 1.5 * max(0.0, dot(s, vec3(0.2126, 0.7152, 0.0722)) - 0.9);
        acc += s * w;
        wsum += w;
      }
      col = acc / wsum;
    }
  }

  // --- ink outline from breaks in depth; it wavers like a brush and fades with distance and blur
  if (uInk > 0.0) {
    float wob = 0.75 + 0.6 * vnoise(vUv * uRes * 0.045);
    vec2 o = px * uPixel * wob * 1.7;
    float dl = depthAt(vUv - vec2(o.x, 0.0));
    float dr = depthAt(vUv + vec2(o.x, 0.0));
    float du = depthAt(vUv + vec2(0.0, o.y));
    float dd = depthAt(vUv - vec2(0.0, o.y));
    float edgeJump = max(max(abs(dl - d0), abs(dr - d0)), max(abs(du - d0), abs(dd - d0))) / d0;
    float crease = abs(dl + dr + du + dd - 4.0 * d0) / d0;
    float line = smoothstep(0.035, 0.11, edgeJump) * 0.9 + smoothstep(0.03, 0.08, crease) * 0.5;
    float dry = smoothstep(0.18, 0.6, vnoise(vUv * uRes * vec2(0.012, 0.03) + 3.1));
    line *= mix(0.55, 1.0, dry);
    line *= 1.0 - smoothstep(uFocus * 2.2, uFocus * 7.0, d0);
    line *= 1.0 - c0 * 0.85;
    col = mix(col, uInkColor * (0.6 + 0.4 * dot(col, vec3(0.33))), clamp(line, 0.0, 1.0) * uInk);
  }

  // --- light shafts: bright sky round the sun smeared toward it. Only sky near the sun feeds
  // them: flames and sparks draw no depth, so where one overlaps the sky it passes for sky, and
  // it would otherwise streak across the picture.
  if (uRays > 0.0 && uSunVis > 0.0) {
    vec2 toSun = uSun - vUv;
    vec2 aspect = vec2(uRes.x / uRes.y, 1.0);
    const int N = 40;
    vec2 stepv = toSun * (0.92 / float(N));
    vec2 p = vUv + stepv * hash(vUv * uRes);
    vec3 acc = vec3(0.0);
    float decay = 1.0;
    for (int i = 0; i < N; i++) {
      p += stepv;
      if (p.x < 0.0 || p.x > 1.0 || p.y < 0.0 || p.y > 1.0) { decay *= 0.96; continue; }
      vec3 s = texture2D(tDiffuse, p).rgb;
      float far = smoothstep(uSkyFrom * 0.9, uSkyFrom, depthAt(p));
      float nearSun = 1.0 - smoothstep(0.06, 0.26, length((p - uSun) * aspect));
      float l = dot(s, vec3(0.2126, 0.7152, 0.0722));
      acc += s * (max(0.0, l - uThreshold) / max(l, 1e-3)) * far * nearSun * decay;
      decay *= 0.955;
    }
    float aspectDist = length(toSun * aspect);
    col += acc / float(N) * uRayTint * uRays * uSunVis * (1.0 - smoothstep(0.2, 1.6, aspectDist));
  }

  gl_FragColor = vec4(col, 1.0);
}
`;

// The painted skies carry their own sun, which need not be where the light rig's sun is. A
// small picture of the bright, distant sky is read back every few frames and the shafts aim at
// its brightest part; with no bright sky in view they fade out.
const PROBE_FRAG = /* glsl */ `
uniform sampler2D tDiffuse;
uniform sampler2D tDepth;
uniform float uNear;
uniform float uFar;
uniform float uSkyFrom;
uniform float uThreshold;
varying vec2 vUv;
float viewDist(float d) {
  float z = d * 2.0 - 1.0;
  return (2.0 * uNear * uFar) / (uFar + uNear - z * (uFar - uNear));
}
void main() {
  vec3 c = texture2D(tDiffuse, vUv).rgb;
  float l = dot(c, vec3(0.2126, 0.7152, 0.0722));
  float far = smoothstep(uSkyFrom * 0.9, uSkyFrom, viewDist(texture2D(tDepth, vUv).r));
  gl_FragColor = vec4(clamp((l / uThreshold - 1.0) * 1.2, 0.0, 1.0) * far, 0.0, 0.0, 1.0);
}
`;
const PROBE_W = 64;
const PROBE_H = 36;

export class DepthFxPass extends Pass {
  readonly uniforms: Record<string, THREE.IUniform>;
  private readonly quad: FullScreenQuad;
  private readonly material: THREE.ShaderMaterial;
  private readonly camera: THREE.PerspectiveCamera;
  private readonly v = new THREE.Vector3();
  private readonly f = new THREE.Vector3();
  private readonly probeTarget = new THREE.WebGLRenderTarget(PROBE_W, PROBE_H, { type: THREE.UnsignedByteType });
  private readonly probeMaterial: THREE.ShaderMaterial;
  private readonly probeQuad: FullScreenQuad;
  private readonly probePixels = new Uint8Array(PROBE_W * PROBE_H * 4);
  private probeFrame = 0;
  private probePending = false;
  private disposed = false;
  private autoSun = false;
  private readonly uses: { dof: boolean; rays: boolean; ink: boolean };
  private readonly lens: boolean | undefined;
  private readonly raysStrength: number;
  private readonly inkStrength: number;

  constructor(camera: THREE.PerspectiveCamera, options: DepthFxOptions) {
    super();
    this.camera = camera;
    this.uses = { dof: !!options.dof, rays: !!options.rays, ink: !!options.ink };
    this.lens = options.lens;
    this.raysStrength = options.raysStrength ?? 1.4;
    this.inkStrength = options.inkStrength ?? 0.8;
    this.uniforms = {
      tDiffuse: { value: null },
      tDepth: { value: null },
      uNear: { value: camera.near },
      uFar: { value: camera.far },
      uRes: { value: new THREE.Vector2(1, 1) },
      uPixel: { value: 1 },
      uDof: { value: 0 },
      uFocus: { value: 10 },
      uAperture: { value: options.aperture ?? 2.2 },
      uMaxBlur: { value: options.maxBlur ?? 9 },
      uFocusRange: { value: options.focusRange ?? 0.08 },
      uRays: { value: 0 },
      uSun: { value: new THREE.Vector2(0.5, 0.6) },
      uSunVis: { value: 0 },
      uRayTint: { value: new THREE.Vector3(1.0, 0.86, 0.66) },
      // Brightness (in scene light, before exposure) above which sky feeds the shafts
      uThreshold: { value: 0.6 },
      uSkyFrom: { value: options.skyFrom ?? 40 },
      uInk: { value: 0 },
      uInkColor: { value: new THREE.Color(options.inkColor ?? 0x15110d) },
    };
    this.material = new THREE.ShaderMaterial({ uniforms: this.uniforms, vertexShader: VERT, fragmentShader: FRAG, depthTest: false, depthWrite: false });
    this.quad = new FullScreenQuad(this.material);
    this.probeMaterial = new THREE.ShaderMaterial({
      uniforms: {
        tDiffuse: this.uniforms.tDiffuse,
        tDepth: this.uniforms.tDepth,
        uNear: this.uniforms.uNear,
        uFar: this.uniforms.uFar,
        uSkyFrom: this.uniforms.uSkyFrom,
        uThreshold: this.uniforms.uThreshold,
      },
      vertexShader: VERT,
      fragmentShader: PROBE_FRAG,
      depthTest: false,
      depthWrite: false,
    });
    this.probeQuad = new FullScreenQuad(this.probeMaterial);
    this.refresh();
  }

  /**
   * Follows the player's switches. Call before each frame; with nothing to draw the pass turns
   * itself off and the composer goes straight on to the next pass.
   */
  refresh(): boolean {
    const on = activeSceneFx(this.lens);
    const dof = this.uses.dof && on.dof;
    const rays = this.uses.rays && on.rays;
    const ink = this.uses.ink && on.ink;
    this.uniforms.uDof.value = dof ? 1 : 0;
    this.uniforms.uRays.value = rays ? this.raysStrength : 0;
    this.uniforms.uInk.value = ink ? this.inkStrength : 0;
    this.enabled = dof || rays || ink;
    return this.enabled;
  }

  /** Distance from the lens to what should be sharp. */
  setFocus(distance: number): void {
    this.uniforms.uFocus.value = Math.max(0.1, distance);
  }

  /** Aim the shafts at the brightest distant sky on screen (a painted sun) instead of a direction. */
  findSunOnScreen(on: boolean): void {
    this.autoSun = on;
  }

  // Read back without waiting: a blocking read would stall the frame until the GPU caught up
  private probeSun(renderer: THREE.WebGLRenderer): void {
    if (this.probePending) return;
    const prev = renderer.getRenderTarget();
    renderer.setRenderTarget(this.probeTarget);
    this.probeQuad.render(renderer);
    renderer.setRenderTarget(prev);
    this.probePending = true;
    renderer
      .readRenderTargetPixelsAsync(this.probeTarget, 0, 0, PROBE_W, PROBE_H, this.probePixels)
      .then(
        () => {
          this.probePending = false;
          if (!this.disposed) this.aimAtProbe();
        },
        () => {
          this.probePending = false;
        }
      );
  }

  private aimAtProbe(): void {
    let sum = 0;
    let sx = 0;
    let sy = 0;
    for (let y = 0; y < PROBE_H; y++) {
      for (let x = 0; x < PROBE_W; x++) {
        const w = this.probePixels[(y * PROBE_W + x) * 4] / 255;
        const w4 = w * w * w * w;
        sum += w4;
        sx += w4 * ((x + 0.5) / PROBE_W);
        sy += w4 * ((y + 0.5) / PROBE_H);
      }
    }
    const sun = this.uniforms.uSun.value as THREE.Vector2;
    const seen = THREE.MathUtils.smoothstep(sum, 0.4, 5);
    if (sum > 0.05) {
      const k = this.uniforms.uSunVis.value < 0.05 ? 1 : 0.35;
      sun.x += (sx / sum - sun.x) * k;
      sun.y += (sy / sum - sun.y) * k;
    }
    this.uniforms.uSunVis.value += (seen - this.uniforms.uSunVis.value) * 0.5;
  }

  /** Where the sun stands, as a direction toward it in world space; null hides the shafts. */
  setSun(towardSun: THREE.Vector3 | null): void {
    if (this.autoSun) return;
    if (!towardSun) {
      this.uniforms.uSunVis.value = 0;
      return;
    }
    const cam = this.camera;
    cam.getWorldDirection(this.f);
    const facing = this.f.dot(this.v.copy(towardSun).normalize());
    this.v.copy(towardSun).normalize().multiplyScalar(cam.far * 0.5).add(cam.position).project(cam);
    (this.uniforms.uSun.value as THREE.Vector2).set(this.v.x * 0.5 + 0.5, this.v.y * 0.5 + 0.5);
    this.uniforms.uSunVis.value = THREE.MathUtils.smoothstep(facing, 0.05, 0.45);
  }

  setSize(width: number, height: number): void {
    (this.uniforms.uRes.value as THREE.Vector2).set(width, height);
  }

  /** Blur radii are authored at pixel ratio 1 */
  setPixelRatio(ratio: number): void {
    this.uniforms.uPixel.value = ratio;
  }

  render(renderer: THREE.WebGLRenderer, writeBuffer: THREE.WebGLRenderTarget, readBuffer: THREE.WebGLRenderTarget): void {
    this.uniforms.tDiffuse.value = readBuffer.texture;
    this.uniforms.tDepth.value = readBuffer.depthTexture;
    this.uniforms.uNear.value = this.camera.near;
    this.uniforms.uFar.value = this.camera.far;
    // What reads as near-white on screen, whatever exposure the scene is shown at
    this.uniforms.uThreshold.value = 0.3 / Math.max(0.1, renderer.toneMappingExposure);
    if (this.autoSun && this.uniforms.uRays.value > 0 && this.probeFrame++ % 6 === 0) this.probeSun(renderer);
    renderer.setRenderTarget(this.renderToScreen ? null : writeBuffer);
    this.quad.render(renderer);
  }

  dispose(): void {
    this.disposed = true;
    this.material.dispose();
    this.quad.dispose();
    this.probeMaterial.dispose();
    this.probeQuad.dispose();
    this.probeTarget.dispose();
  }
}

/** A scene buffer that keeps its depth for the pass above. */
export function createDepthTarget(width: number, height: number, samples: number): THREE.WebGLRenderTarget {
  const depthTexture = new THREE.DepthTexture(width, height);
  depthTexture.type = THREE.UnsignedIntType;
  return new THREE.WebGLRenderTarget(width, height, { type: THREE.HalfFloatType, samples, depthTexture });
}

export interface MapPostFx {
  pass: DepthFxPass;
  render(): void;
  setSize(width: number, height: number): void;
  setPixelRatio(ratio: number): void;
  dispose(): void;
}

/**
 * The campaign map draws straight to the canvas; while its lens is on it goes through this chain
 * instead. The terrain shader then has to write linear light (`uLinearOut`), which the output
 * pass converts back.
 */
export function createMapPostFx(
  renderer: THREE.WebGLRenderer,
  scene: THREE.Scene,
  camera: THREE.PerspectiveCamera,
  width: number,
  height: number,
  options: DepthFxOptions & { samples: number }
): MapPostFx {
  const dpr = renderer.getPixelRatio();
  const target = createDepthTarget(width * dpr, height * dpr, options.samples);
  const composer = new EffectComposer(renderer, target);
  composer.addPass(new RenderPass(scene, camera));
  const pass = new DepthFxPass(camera, options);
  composer.addPass(pass);
  const output = new OutputPass();
  composer.addPass(output);
  pass.setPixelRatio(dpr);
  return {
    pass,
    render: () => {
      pass.refresh();
      composer.render();
    },
    setSize: (w, h) => composer.setSize(w, h),
    setPixelRatio: (r) => {
      composer.setPixelRatio(r);
      pass.setPixelRatio(r);
    },
    dispose: () => {
      pass.dispose();
      output.dispose();
      composer.dispose();
      target.depthTexture?.dispose();
      target.dispose();
    },
  };
}
