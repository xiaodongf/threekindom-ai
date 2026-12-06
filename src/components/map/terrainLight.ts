import * as THREE from 'three';
import { FullScreenQuad } from 'three/addons/postprocessing/Pass.js';
import { WORLD_H, WORLD_W } from './mapWorld.js';

/**
 * Sun shadows and sky occlusion for the campaign map, baked on the GPU when the map is built
 * (`?fxOff=relief` leaves them out).
 *
 * The relief shader lights each pixel by its own slope, so a mountain range never darkens the
 * valley beside it and the cities stand on the ground without a shadow. This marches from every
 * texel of the height map toward the sun (soft shadows from the ranges and from the city
 * miniatures, which are drawn into the height first from above) and round eight directions
 * (how much sky the ground can see). The result is one texture the relief shader reads:
 * red = sunlight reaching the ground and green = open sky with the cities standing, blue and
 * alpha the same for the bare land (the province map, where most cities sink away, uses those).
 */
export interface TerrainLight {
  texture: THREE.Texture;
  /**
   * Redraws the city layer and bakes again, after cities grow or change. Given the places
   * (world x and z) of the cities that changed, only the ground round them is baked again.
   */
  rebake(around?: ReadonlyArray<{ x: number; z: number }>): void;
  dispose(): void;
}

/**
 * How far a city's shadow and its shading of the open sky reach, in world units: the sky march
 * looks about 3 units out, and the tallest walls throw shadows about 4 long at this sun.
 */
const CITY_REACH = 7;

/** The city models to draw into the height, posed as they should cast; `restore` undoes the pose. */
export type PoseCities = () => { models: THREE.Object3D[]; restore(): void };

/** The relief shader's light comes from the north-west, 37° up; shadows fall a little longer. */
export const SHADOW_SUN = new THREE.Vector3(-0.58, 0.5, -0.55);

const LAYER = 7;

const CITY_VERT = /* glsl */ `
varying float vY;
void main() {
  vec4 p = vec4(position, 1.0);
#ifdef USE_INSTANCING
  p = instanceMatrix * p;
#endif
  vec4 w = modelMatrix * p;
  vY = w.y;
  gl_Position = projectionMatrix * viewMatrix * w;
}
`;
const CITY_FRAG = /* glsl */ `
varying float vY;
void main() { gl_FragColor = vec4(vY, 0.0, 0.0, 1.0); }
`;

const BAKE_VERT = /* glsl */ `
varying vec2 vUv;
void main() { vUv = uv; gl_Position = vec4(position.xy, 0.0, 1.0); }
`;
// The height the light is marched over: the relief smoothed a little (sampled finer than its
// texels, the plains step into contour terraces that would print as stripes), and in green the
// same with the cities on top
const COMBINE_FRAG = /* glsl */ `
precision highp float;
uniform sampler2D uHeight;
uniform sampler2D uCity;
uniform vec2 uTexel;
varying vec2 vUv;
void main() {
  float t = 0.0;
  float wsum = 0.0;
  for (int y = -2; y <= 2; y++) {
    for (int x = -2; x <= 2; x++) {
      float w = exp(-float(x * x + y * y) / 3.0);
      t += texture2D(uHeight, vUv + vec2(float(x), float(y)) * uTexel * 1.2).r * w;
      wsum += w;
    }
  }
  float land = t / wsum;
  float c = texture2D(uCity, vec2(vUv.x, 1.0 - vUv.y)).r;
  gl_FragColor = vec4(land, max(land, c), 0.0, 1.0);
}
`;

const BAKE_FRAG = /* glsl */ `
precision highp float;
uniform sampler2D uCombined;
uniform vec2 uSunXZ;
uniform float uSunTan;
varying vec2 vUv;
const vec2 WORLD = vec2(${WORLD_W.toFixed(1)}, ${WORLD_H.toFixed(1)});

// x = bare land, y = land with the cities
vec2 H(vec2 uv) { return texture2D(uCombined, uv).rg; }

void main() {
  vec2 h0 = H(vUv) + 0.03;

  // Sun: the steepest rise toward the sun decides how much of its disc is hidden. The march
  // starts a little way out, because the relief shader already shades the slope itself, and
  // small bumps would otherwise speckle the ground.
  vec2 steepest = vec2(-10.0);
  float dist = 0.12;
  float stepLen = 0.045;
  for (int i = 0; i < 110; i++) {
    dist += stepLen;
    stepLen *= 1.03;
    vec2 p = vUv + uSunXZ * dist / WORLD;
    if (p.x < 0.0 || p.x > 1.0 || p.y < 0.0 || p.y > 1.0) break;
    steepest = max(steepest, (H(p) - h0) / dist);
  }
  vec2 sun = 1.0 - smoothstep(vec2(uSunTan - 0.14), vec2(uSunTan + 0.24), steepest);

  // Sky: the horizon height round eight directions, as the sine of its angle
  vec2 occluded = vec2(0.0);
  for (int k = 0; k < 8; k++) {
    float a = float(k) * 0.785398 + 0.39;
    vec2 dir = vec2(cos(a), sin(a));
    vec2 rise = vec2(0.0);
    float r = 0.2;
    float sl = 0.1;
    for (int j = 0; j < 12; j++) {
      r += sl;
      sl *= 1.15;
      vec2 p = vUv + dir * r / WORLD;
      rise = max(rise, (H(p) - h0) / r);
    }
    occluded += rise / sqrt(1.0 + rise * rise);
  }
  vec2 sky = 1.0 - occluded / 8.0;
  gl_FragColor = vec4(sun.y, sky.y, sun.x, sky.x);
}
`;

export function bakeTerrainLight(
  renderer: THREE.WebGLRenderer,
  scene: THREE.Scene,
  heightTex: THREE.Texture,
  poseCities: PoseCities,
  resolution = 1024
): TerrainLight {
  const w = resolution;
  const h = Math.round((resolution * WORLD_H) / WORLD_W);
  // The cities are drawn at twice the bake's resolution so their walls keep a clean edge
  const cityTarget = new THREE.WebGLRenderTarget(w * 2, h * 2, { type: THREE.HalfFloatType, format: THREE.RGBAFormat });
  const combinedTarget = new THREE.WebGLRenderTarget(w, h, { type: THREE.HalfFloatType, format: THREE.RGBAFormat });
  const lightTarget = new THREE.WebGLRenderTarget(w, h, { type: THREE.UnsignedByteType });
  lightTarget.texture.generateMipmaps = false;
  lightTarget.texture.minFilter = THREE.LinearFilter;
  lightTarget.texture.magFilter = THREE.LinearFilter;

  // Looking straight down with north at the top of the picture; the bake flips it back
  const ortho = new THREE.OrthographicCamera(-WORLD_W / 2, WORLD_W / 2, WORLD_H / 2, -WORLD_H / 2, 0.1, 200);
  ortho.up.set(0, 0, -1);
  ortho.position.set(0, 100, 0);
  ortho.lookAt(0, 0, 0);
  ortho.updateMatrixWorld();
  ortho.layers.set(LAYER);
  const cityMat = new THREE.ShaderMaterial({ vertexShader: CITY_VERT, fragmentShader: CITY_FRAG, side: THREE.DoubleSide });

  const sunXZ = new THREE.Vector2(SHADOW_SUN.x, SHADOW_SUN.z).normalize();
  const sunTan = SHADOW_SUN.y / Math.hypot(SHADOW_SUN.x, SHADOW_SUN.z);
  const img = heightTex.image as { width: number; height: number };
  const combineMat = new THREE.ShaderMaterial({
    vertexShader: BAKE_VERT,
    fragmentShader: COMBINE_FRAG,
    uniforms: {
      uHeight: { value: heightTex },
      uCity: { value: cityTarget.texture },
      uTexel: { value: new THREE.Vector2(1 / img.width, 1 / img.height) },
    },
    depthTest: false,
    depthWrite: false,
  });
  const combineQuad = new FullScreenQuad(combineMat);
  const bakeMat = new THREE.ShaderMaterial({
    vertexShader: BAKE_VERT,
    fragmentShader: BAKE_FRAG,
    uniforms: {
      uCombined: { value: combinedTarget.texture },
      uSunXZ: { value: sunXZ },
      uSunTan: { value: sunTan },
    },
    depthTest: false,
    depthWrite: false,
  });
  const quad = new FullScreenQuad(bakeMat);

  // Limits the next passes to the ground round the given places (or lifts the limit)
  const limitTo = (around: ReadonlyArray<{ x: number; z: number }> | undefined) => {
    if (!around || around.length === 0) {
      for (const t of [cityTarget, combinedTarget, lightTarget]) t.scissorTest = false;
      return;
    }
    let u0 = 1;
    let u1 = 0;
    let v0 = 1;
    let v1 = 0;
    for (const p of around) {
      const u = p.x / WORLD_W + 0.5;
      const v = p.z / WORLD_H + 0.5;
      u0 = Math.min(u0, u - CITY_REACH / WORLD_W);
      u1 = Math.max(u1, u + CITY_REACH / WORLD_W);
      v0 = Math.min(v0, v - CITY_REACH / WORLD_H);
      v1 = Math.max(v1, v + CITY_REACH / WORLD_H);
    }
    u0 = Math.max(0, u0);
    v0 = Math.max(0, v0);
    u1 = Math.min(1, u1);
    v1 = Math.min(1, v1);
    const rect = (t: THREE.WebGLRenderTarget, flip: boolean) => {
      const y0 = flip ? 1 - v1 : v0;
      const x = Math.floor(u0 * t.width);
      const y = Math.floor(y0 * t.height);
      t.scissor.set(x, y, Math.ceil(u1 * t.width) - x + 1, Math.ceil((y0 + v1 - v0) * t.height) - y + 1);
      t.scissorTest = true;
    };
    // The city layer is drawn looking down with north up, so its rows run the other way
    rect(cityTarget, true);
    rect(combinedTarget, false);
    rect(lightTarget, false);
  };

  const bake = (around?: ReadonlyArray<{ x: number; z: number }>) => {
    limitTo(around);
    const prevTarget = renderer.getRenderTarget();
    const prevClear = renderer.getClearColor(new THREE.Color());
    const prevAlpha = renderer.getClearAlpha();
    const prevOverride = scene.overrideMaterial;
    const prevBackground = scene.background;
    const prevFog = scene.fog;

    const posed = poseCities();
    const marked: THREE.Object3D[] = [];
    for (const model of posed.models) {
      model.traverse((o) => {
        if ((o as THREE.Mesh).isMesh && o.visible) {
          o.layers.enable(LAYER);
          marked.push(o);
        }
      });
    }
    scene.overrideMaterial = cityMat;
    scene.background = null;
    scene.fog = null;
    renderer.setRenderTarget(cityTarget);
    renderer.setClearColor(0x000000, 1);
    renderer.clear();
    renderer.render(scene, ortho);
    for (const o of marked) o.layers.disable(LAYER);
    posed.restore();
    scene.overrideMaterial = prevOverride;
    scene.background = prevBackground;
    scene.fog = prevFog;

    renderer.setRenderTarget(combinedTarget);
    combineQuad.render(renderer);
    renderer.setRenderTarget(lightTarget);
    quad.render(renderer);
    renderer.setRenderTarget(prevTarget);
    renderer.setClearColor(prevClear, prevAlpha);
    limitTo(undefined);
  };
  bake();

  return {
    texture: lightTarget.texture,
    rebake: bake,
    dispose: () => {
      cityTarget.dispose();
      combinedTarget.dispose();
      lightTarget.dispose();
      cityMat.dispose();
      combineMat.dispose();
      combineQuad.dispose();
      bakeMat.dispose();
      quad.dispose();
    },
  };
}
