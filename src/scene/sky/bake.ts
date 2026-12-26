import {
  Camera,
  ClampToEdgeWrapping,
  HalfFloatType,
  LinearFilter,
  LinearMipmapLinearFilter,
  RepeatWrapping,
  Scene,
  ShaderMaterial,
  UnsignedByteType,
  WebGL3DRenderTarget,
  WebGLRenderTarget,
  type WebGLRenderer,
} from "three";
import { createScreen } from "./rig";

const VERT = /* glsl */ `
out vec2 vUv;
void main() { vUv = position.xy * 0.5 + 0.5; gl_Position = vec4(position.xy, 0.0, 1.0); }`;

const HASH = /* glsl */ `
precision highp int;
uvec3 pcg(uvec3 v) {
  v = v * 1664525u + 1013904223u;
  v.x += v.y * v.z; v.y += v.z * v.x; v.z += v.x * v.y;
  v ^= v >> 16u;
  v.x += v.y * v.z; v.y += v.z * v.x; v.z += v.x * v.y;
  return v;
}
vec3 rnd(vec3 cell, float period) { return vec3(pcg(uvec3(mod(cell, period) + period * 7.0))) / 4294967295.0; }
float value(vec3 p, float period) {
  vec3 i = floor(p), f = fract(p);
  f = f * f * f * (f * (f * 6.0 - 15.0) + 10.0);
  vec4 near = vec4(rnd(i, period).x, rnd(i + vec3(1, 0, 0), period).x, rnd(i + vec3(0, 1, 0), period).x, rnd(i + vec3(1, 1, 0), period).x);
  vec4 far = vec4(rnd(i + vec3(0, 0, 1), period).x, rnd(i + vec3(1, 0, 1), period).x, rnd(i + vec3(0, 1, 1), period).x, rnd(i + vec3(1, 1, 1), period).x);
  vec4 z = mix(near, far, f.z);
  return mix(mix(z.x, z.y, f.x), mix(z.z, z.w, f.x), f.y);
}
/** 1 in the middle of a puff, 0 in the creases between puffs. */
float puff(vec3 p, float period) {
  vec3 i = floor(p), f = fract(p);
  float d = 1.0;
  for (int z = -1; z <= 1; z++) for (int y = -1; y <= 1; y++) for (int x = -1; x <= 1; x++) {
    vec3 g = vec3(x, y, z);
    vec3 r = g + rnd(i + g, period) - f;
    d = min(d, dot(r, r));
  }
  return 1.0 - d;
}`;

const PUFFS = /* glsl */ `
in vec2 vUv;
uniform float uSlice;
${HASH}
void main() {
  vec3 p = vec3(vUv, uSlice);
  float broad = puff(p * 3.0, 3.0) * 0.6 + puff(p * 6.0, 6.0) * 0.28 + puff(p * 12.0, 12.0) * 0.12;
  float fine = puff(p * 7.0, 7.0) * 0.6 + puff(p * 14.0, 14.0) * 0.4;
  gl_FragColor = vec4(broad, fine, 0.0, 1.0);
}`;

const STREAKS = /* glsl */ `
in vec2 vUv;
${HASH}
void main() {
  float soft = 0.0, grain = 0.0, w = 0.5, f = 4.0;
  for (int k = 0; k < 6; k++) {
    soft += w * value(vec3(vUv * f, float(k)), f);
    grain += w * value(vec3(vUv * f * 6.0, float(k) + 9.0), f * 6.0);
    f *= 2.0; w *= 0.5;
  }
  gl_FragColor = vec4(soft, grain, 0.0, 1.0);
}`;

/** Metres covered by the cloud map before it repeats, far beyond where air hides it. */
export const CLOUD_SPAN = 1400;
export const SEA_LEVEL = -14;

/** Towers in polar form around the hero: azimuth from -Z towards +X (degrees), distance, radius, height. */
const TOWERS: [number, number, number, number][] = [
  [-27, 280, 62, 84],
  [-39, 205, 34, 36],
  [-15, 450, 80, 50],
  [22, 320, 66, 100],
  [12, 430, 60, 52],
  [38, 420, 84, 92],
  [-54, 380, 90, 88],
  [-70, 230, 56, 60],
  [56, 270, 60, 66],
  [-3, 560, 100, 34],
  [5, 410, 44, 54],
];
/** Heaps every tower from round puffs: broad at the foot, narrower and leaning towards the crown. */
const heaps = TOWERS.flatMap(([azimuth, distance, radius, height], tower) => {
  const a = (azimuth * Math.PI) / 180;
  const x = Math.sin(a) * distance;
  const z = -Math.cos(a) * distance;
  return Array.from({ length: 11 }, (_, i) => {
    const level = (i / 10) ** 0.85;
    const turn = i * 2.4 + tower * 1.7;
    const spread = radius * (0.85 - 0.62 * level) * (i % 3 === 0 ? 0.35 : 1);
    const r = radius * (0.5 - 0.2 * level) * (0.85 + 0.3 * Math.abs(Math.sin(turn * 3.1)));
    return [
      x + Math.cos(turn) * spread + level * radius * 0.3 * Math.sin(tower * 2.3),
      SEA_LEVEL + Math.max(height * level - r * 0.55, 0),
      z + Math.sin(turn) * spread * 0.7,
      r,
    ];
  });
});

/** Height band covered by the tower volume, in metres. */
export const TOWER_BAND = { from: -30, to: 130 };
/** Distance to the smooth tower bodies. Billows are added while marching. */
const BODIES = /* glsl */ `
in vec2 vUv;
uniform float uSlice;
const vec4 HEAPS[${heaps.length}] = vec4[](${heaps.map((p) => `vec4(${p.map((n) => n.toFixed(1)).join()})`).join()});
void main() {
  vec3 p = vec3((vUv.x - 0.5) * ${CLOUD_SPAN.toFixed(1)}, mix(${TOWER_BAND.from.toFixed(1)}, ${TOWER_BAND.to.toFixed(1)}, vUv.y), (uSlice - 0.5) * ${CLOUD_SPAN.toFixed(1)});
  float d = 1e3;
  for (int i = 0; i < HEAPS.length(); i++) {
    float s = distance(p, HEAPS[i].xyz) - HEAPS[i].w;
    float h = max(7.0 - abs(d - s), 0.0) / 7.0;
    d = min(d, s) - h * h * 7.0 * 0.25;
  }
  gl_FragColor = vec4(d, 0.0, 0.0, 1.0);
}`;

/** Per ground position: height of the cloud sea (m), slope correction for the march, sunlight let through by clouds above. */
const SHAPE = /* glsl */ `
in vec2 vUv;
${HASH}
const float SPAN = ${CLOUD_SPAN.toFixed(1)};
float domes(vec2 p, float size) {
  float period = floor(SPAN / size);
  vec2 q = (p / SPAN + 0.5) * period;
  vec2 i = floor(q), f = fract(q);
  float h = 0.0;
  for (int y = -1; y <= 1; y++) for (int x = -1; x <= 1; x++) {
    vec2 g = vec2(x, y);
    vec3 r = rnd(vec3(i + g, period), period);
    vec2 d = g + r.xy - f;
    h = max(h, sqrt(max(1.0 - dot(d, d) / mix(0.5, 1.1, r.z), 0.0)) * mix(0.55, 1.0, r.z));
  }
  return h;
}
float seaTop(vec2 p) {
  vec2 q = p / SPAN + 0.5;
  /* Bent coordinates and uneven growth keep the heaps from lining up like cobbles. */
  vec2 bend = vec2(value(vec3(q * 19.0, 11.0), 19.0), value(vec3(q * 19.0, 12.0), 19.0)) - 0.5;
  float swell = value(vec3(q * 11.0, 1.0), 11.0) - 0.5;
  float growth = smoothstep(0.25, 0.8, value(vec3(q * 17.0, 3.0), 17.0));
  vec2 at = p + bend * 46.0;
  return ${SEA_LEVEL.toFixed(1)} + swell * 15.0 + domes(at, 74.0) * mix(2.0, 9.5, growth) + domes(at * 1.0 + 13.0, 27.0) * mix(0.8, 3.2, growth) - 5.4;
}
void main() {
  vec2 p = (vUv - 0.5) * SPAN;
  float top = seaTop(p);
  vec2 slope = vec2(seaTop(p + vec2(3.0, 0.0)), seaTop(p + vec2(0.0, 3.0))) - top;
  vec2 q = p / SPAN + 0.5;
  float gaps = value(vec3(q * 16.0, 5.0), 16.0) * 0.65 + value(vec3(q * 37.0, 6.0), 37.0) * 0.35;
  gl_FragColor = vec4(top, 1.0 / sqrt(1.0 + dot(slope, slope) / 9.0), smoothstep(0.36, 0.6, gaps), 1.0);
}`;

const paint = (gl: WebGLRenderer, fragmentShader: string, target: WebGLRenderTarget, slices: number) => {
  const material = new ShaderMaterial({
    vertexShader: VERT,
    fragmentShader,
    depthTest: false,
    depthWrite: false,
    uniforms: { uSlice: { value: 0 } },
  });
  const screen = createScreen(material);
  const scene = new Scene().add(screen);
  const camera = new Camera();
  const before = gl.getRenderTarget();
  for (let i = 0; i < slices; i++) {
    material.uniforms.uSlice.value = (i + 0.5) / slices;
    gl.setRenderTarget(target, i);
    gl.render(scene, camera);
  }
  gl.setRenderTarget(before);
  screen.geometry.dispose();
  material.dispose();
};

const bakeVolume = (
  gl: WebGLRenderer,
  [width, height, depth]: [number, number, number],
  fragment: string,
  type: typeof HalfFloatType | typeof UnsignedByteType,
) => {
  const mips = type === UnsignedByteType;
  const target = new WebGL3DRenderTarget(width, height, depth, {
    type,
    depthBuffer: false,
    generateMipmaps: mips,
    minFilter: mips ? LinearMipmapLinearFilter : LinearFilter,
    magFilter: LinearFilter,
  });
  target.texture.wrapS = target.texture.wrapT = target.texture.wrapR = mips ? RepeatWrapping : ClampToEdgeWrapping;
  paint(gl, fragment, target, depth);
  return target;
};
export const bakePuffs = (gl: WebGLRenderer, size: number) => bakeVolume(gl, [size, size, size], PUFFS, UnsignedByteType);
export const bakeTowers = (gl: WebGLRenderer) => bakeVolume(gl, [160, 40, 160], BODIES, HalfFloatType);

const bakeFlat = (gl: WebGLRenderer, size: number, fragment: string, type: typeof HalfFloatType | typeof UnsignedByteType) => {
  const target = new WebGLRenderTarget(size, size, {
    type,
    depthBuffer: false,
    generateMipmaps: true,
    minFilter: LinearMipmapLinearFilter,
    wrapS: RepeatWrapping,
    wrapT: RepeatWrapping,
  });
  paint(gl, fragment, target, 1);
  return target;
};
export const bakeStreaks = (gl: WebGLRenderer) => bakeFlat(gl, 1024, STREAKS, UnsignedByteType);
export const bakeShape = (gl: WebGLRenderer, size: number) => bakeFlat(gl, size, SHAPE, HalfFloatType);
