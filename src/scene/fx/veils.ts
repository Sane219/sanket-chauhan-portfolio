import { BufferAttribute, BufferGeometry, DoubleSide, MathUtils, Mesh, PlaneGeometry, Points, ShaderMaterial, Vector3, Vector4 } from "three";
import { random } from "../keycaps/noise";
import { createSaga, sampleSaga } from "../saga";
import { premultiplied } from "../sky/rig";
import type { World } from "../world";
import type { Ring } from "./bursts";
import { FINISH, GOLD_GLSL, type Tones } from "./tones";

/** Streaky noise, 0..1. */
const GRAIN = /* glsl */ `
float hash(vec2 p) { return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453); }
float grain(vec2 p) {
  vec2 i = floor(p), f = fract(p);
  f = f * f * (3.0 - 2.0 * f);
  return mix(mix(hash(i), hash(i + vec2(1.0, 0.0)), f.x), mix(hash(i + vec2(0.0, 1.0)), hash(i + vec2(1.0, 1.0)), f.x), f.y);
}`;

const vapour = (vertexShader: string, fragmentShader: string, uniforms: ShaderMaterial["uniforms"]) =>
  new ShaderMaterial({ vertexShader, fragmentShader, uniforms, transparent: true, depthWrite: false, side: DoubleSide, ...premultiplied });

/** A wave of pressed air that runs outward from a blow. */
export function createRing(ring: Ring, at: [number, number, number], tones: Tones) {
  const n = new Vector3(...ring.normal).normalize();
  const u = new Vector3(0, 1, 0.01).cross(n).normalize();
  const uniforms = {
    ...tones, uAt: { value: new Vector3(at[0], at[1] - ring.drop, at[2]) }, uU: { value: u }, uV: { value: n.clone().cross(u) }, uN: { value: n },
    uRadius: { value: 0 }, uWidth: { value: 0 }, uLift: { value: ring.lift }, uFade: { value: 0 }, uAmber: { value: ring.amber },
  };
  const geometry = new PlaneGeometry(1, 1, 120, 8);
  const material = vapour(/* glsl */ `
    uniform vec3 uAt, uU, uV, uN;
    uniform float uRadius, uWidth, uLift;
    out vec2 vAt;
    out float vFar;
    void main() {
      float a = uv.x * 6.2831853;
      float r = max(uRadius - uWidth * (1.0 - uv.y), 0.0);
      float crest = sin(3.14159 * pow(uv.y, 2.2)) * uLift * (1.0 + 0.4 * sin(a * 9.0 + 2.0) * sin(a * 5.0));
      vec4 view = viewMatrix * vec4(uAt + (uU * cos(a) + uV * sin(a)) * r + uN * crest, 1.0);
      vAt = uv;
      vFar = -view.z;
      gl_Position = projectionMatrix * view;
    }`, /* glsl */ `
    in vec2 vAt;
    in float vFar;
    uniform vec3 uCloudSun, uCloudSky, uHorizon;
    uniform float uFade, uAmber, uRadius;
    ${GRAIN}${FINISH}
    void main() {
      float a = vAt.x * 6.2831853;
      vec2 round = vec2(cos(a), sin(a));
      float n = grain(round * 14.0 + vAt.y * 2.2 - uRadius * 0.02) * 0.5 + grain(round * 47.0 + vAt.y * 5.0) * 0.32 + grain(round * 120.0 + vAt.y * 9.0) * 0.18;
      float front = 0.7 + 0.26 * n;
      float body = smoothstep(0.0, front, vAt.y) * smoothstep(1.0, front, vAt.y);
      float alpha = body * body * smoothstep(0.2, 0.75, n) * uFade * 0.8;
      vec3 c = uCloudSky + uCloudSun * (0.5 + n);
      c += ${GOLD_GLSL} * uAmber * uFade * (0.5 + 3.2 * smoothstep(0.4, 0.8, vAt.y) * n * n);
      finish(c, clamp(alpha, 0.0, 0.85), vFar * 0.5);
    }`, uniforms);
  const mesh = new Mesh(geometry, material);
  mesh.frustumCulled = false;
  mesh.renderOrder = 13;
  return {
    mesh,
    update(since: number) {
      const s = Math.max(since, 0);
      uniforms.uRadius.value = ring.reach * (1 - Math.exp(-ring.rate * s));
      uniforms.uWidth.value = ring.width * Math.min(s * 2.2, 1);
      uniforms.uFade.value = since < 0 ? 0 : Math.max(1 - s / ring.life, 0) ** 1.4;
    },
    dispose() {
      geometry.dispose();
      material.dispose();
    },
  };
}

const SAMPLES = 30;
const STRANDS = 9;
/** Length of the wake, in acts. */
const WAKE = 0.05;
/** Middle of his body above his place. */
const WAIST = 1;

/** Cloud vapour torn along the hero's path when he flies fast. Sampled from the saga, so it plays in both directions. */
export function createWake(tones: Tones) {
  const path = Array.from({ length: SAMPLES }, () => new Vector4());
  const past = createSaga();
  const uniforms = { ...tones, uPath: { value: path }, uAct: { value: 0 }, uFast: { value: 0 } };
  /** Where the page was a frame ago. */
  let before = 0;
  const count = STRANDS * SAMPLES * 2;
  const spot = new Float32Array(count * 3);
  const index: number[] = [];
  for (let s = 0, o = 0; s < STRANDS; s++)
    for (let i = 0; i < SAMPLES; i++, o += 2) {
      spot.set([i, s, -1, i, s, 1], o * 3);
      if (i < SAMPLES - 1) index.push(o, o + 1, o + 2, o + 1, o + 3, o + 2);
    }
  const geometry = new BufferGeometry();
  geometry.setAttribute("position", new BufferAttribute(spot, 3));
  geometry.setIndex(index);
  const material = vapour(/* glsl */ `
    uniform vec4 uPath[${SAMPLES}];
    uniform float uAct, uFast;
    out vec2 vAt;
    out float vShow, vFar;
    flat out float vStrand;
    void main() {
      int i = int(position.x);
      float t = position.x / ${(SAMPLES - 1).toFixed(1)}, strand = position.y;
      vec3 way = uPath[max(i - 1, 0)].xyz - uPath[min(i + 1, ${SAMPLES - 1})].xyz;
      way = normalize(way + vec3(0.0, 1e-4, 1e-4));
      vec3 side = normalize(cross(way, vec3(0.05, 1.0, 0.02)));
      float a = strand * 2.4 + 0.6, r = (0.28 + 0.62 * fract(strand * 0.618)) * (0.7 + 1.5 * t);
      vec3 p = uPath[i].xyz + (side * cos(a) + cross(way, side) * sin(a)) * r;
      float far = distance(cameraPosition, p);
      float wide = max((0.03 + 0.11 * fract(strand * 0.37)) * (0.35 + 2.2 * t) * (1.0 - t), far * 0.0008);
      p += normalize(cross(way, p - cameraPosition)) * position.z * wide;
      vec4 view = viewMatrix * vec4(p, 1.0);
      vAt = vec2((uAct - t * ${WAKE}) * 420.0, position.z);
      vShow = uPath[i].w * uFast * smoothstep(1.5, 5.0, distance(p, uPath[0].xyz)) * (1.0 - t) * (1.0 - t) * smoothstep(0.6, 2.5, -view.z);
      vStrand = strand;
      vFar = -view.z;
      gl_Position = projectionMatrix * view;
    }`, /* glsl */ `
    in vec2 vAt;
    in float vShow, vFar;
    flat in float vStrand;
    uniform vec3 uCloudSun, uCloudSky, uHorizon;
    ${GRAIN}${FINISH}
    void main() {
      float n = grain(vec2(vAt.x * 0.35 + vStrand * 17.0, vAt.y * 1.2 + vStrand)) * 0.65 + grain(vec2(vAt.x * 1.3, vAt.y * 2.5 + vStrand * 3.0)) * 0.35;
      float alpha = (1.0 - vAt.y * vAt.y) * smoothstep(0.22, 0.75, n) * vShow * 0.42;
      if (alpha < 0.003) discard;
      finish(max(uCloudSky * 1.15 + uCloudSun * 0.9, uHorizon * 1.25), alpha, vFar);
    }`, uniforms);
  const mesh = new Mesh(geometry, material);
  mesh.frustumCulled = false;
  mesh.renderOrder = 15;
  return {
    mesh,
    update({ act, dt }: World) {
      uniforms.uAct.value = act;
      // Air is only torn while he moves. When the page stands still in mid-flight he hovers, and it closes again.
      const fast = dt > 0 ? Math.min(Math.abs(act - before) / dt / 0.12, 1) : 0;
      before = act;
      uniforms.uFast.value = MathUtils.damp(uniforms.uFast.value, fast, fast > uniforms.uFast.value ? 8 : 3, dt);
      let any = false;
      for (let i = 0; i < SAMPLES; i++) {
        const step = WAKE / (SAMPLES - 1);
        const { hero } = sampleSaga(Math.max(act - i * step, 0), past);
        const [x, y, z] = hero.at;
        const p = path[i];
        const q = path[Math.max(i - 1, 0)];
        const speed = i === 0 ? 0 : Math.hypot(x - q.x, y + WAIST - q.y, z - q.z) / step;
        const show = i === 0 ? 0 : Math.min(Math.max((speed - 55) / 90, 0), 1);
        p.set(x, y + WAIST, z, show);
        any ||= show > 0;
      }
      path[0].w = path[1].w;
      mesh.visible = any && uniforms.uFast.value > 0.01;
    },
    dispose() {
      geometry.dispose();
      material.dispose();
    },
  };
}

/** Side of the box of air around the lens that the specks live in. */
const BOX = 9;

/** Specks of stone dust close to the lens. They stay in the world, so a moving camera streaks past them. */
export function createSpecks(count: number, tones: Tones) {
  const next = random(77);
  const uniforms = { ...tones, uShow: { value: 0 }, uPixels: { value: 1 } };
  const geometry = new BufferGeometry();
  geometry.setAttribute("position", new BufferAttribute(Float32Array.from({ length: count * 3 }, () => next() * BOX), 3));
  const material = vapour(/* glsl */ `
    uniform float uTime, uShow, uPixels;
    out float vShow;
    void main() {
      float seed = fract(position.x * 7.7);
      vec3 p = position + vec3(uTime * 0.35, sin(uTime * 0.5 + seed * 20.0) * 0.2 - uTime * 0.08, uTime * 0.12);
      p = cameraPosition + mod(p - cameraPosition, ${BOX.toFixed(1)}) - ${(BOX / 2).toFixed(1)};
      vec4 view = viewMatrix * vec4(p, 1.0);
      float far = -view.z;
      gl_Position = projectionMatrix * view;
      gl_PointSize = clamp((0.006 + 0.014 * seed * seed) * uPixels / max(far, 0.2), 1.5, 26.0);
      vShow = uShow * smoothstep(0.4, 1.2, far) * smoothstep(4.4, 3.0, far) * (0.25 + 0.5 * seed);
    }`, /* glsl */ `
    in float vShow;
    uniform vec3 uCloudSun, uCloudSky, uHorizon;
    ${FINISH}
    void main() {
      float r = length(gl_PointCoord - 0.5) * 2.0;
      finish((uCloudSky + uCloudSun * 2.2) * vec3(0.85, 0.74, 0.6), vShow * smoothstep(1.0, 0.35, r), 0.0);
    }`, uniforms);
  const mesh = new Points(geometry, material);
  mesh.frustumCulled = false;
  mesh.renderOrder = 16;
  return {
    mesh,
    update(show: number, pixels: number) {
      uniforms.uShow.value = show;
      uniforms.uPixels.value = pixels;
    },
    dispose() {
      geometry.dispose();
      material.dispose();
    },
  };
}
