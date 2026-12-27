import { BufferAttribute, BufferGeometry, Group, Mesh, Points, ShaderMaterial, Vector3, Vector4 } from "three";
import { random } from "../keycaps/noise";
import { EMBLEM, THREADS } from "../sky/emblem";
import { premultiplied } from "../sky/rig";
import type { HeroBody, World } from "../world";
import { GRAVITY } from "./bursts";
import { GOLD_GLSL } from "./tones";

/** Blows a section can have in the air at once, as in `world.bout.clashes`. */
export const CLASHES = 3;

/** Light only: it adds to the picture and hides nothing. */
const GLOW = /* glsl */ `
void glow(vec3 color, float alpha) {
#ifdef TONE_MAPPING
  /* The lite tier: without bloom a strong light only turns white. */
  color *= 0.3;
#endif
  gl_FragColor = vec4(color, 1.0);
  #include <tonemapping_fragment>
  #include <colorspace_fragment>
  gl_FragColor = vec4(gl_FragColor.rgb * alpha, 0.0);
}`;
/** Turns a piece of a path into a strip that faces the lens and is never thinner than a pixel or two. */
const STRIP = /* glsl */ `
uniform float uPixel;
vec4 strip(vec3 here, vec3 before, float side, float wide) {
  vec4 a = viewMatrix * vec4(here, 1.0), b = viewMatrix * vec4(before, 1.0);
  vec2 way = a.xy / max(-a.z, 0.1) - b.xy / max(-b.z, 0.1);
  way = dot(way, way) < 1e-12 ? vec2(1.0, 0.0) : normalize(way);
  a.xy += vec2(-way.y, way.x) * side * max(wide, -a.z * uPixel * 1.3);
  return projectionMatrix * a;
}`;

const light = (vertexShader: string, fragmentShader: string, uniforms: ShaderMaterial["uniforms"]) =>
  new ShaderMaterial({ vertexShader, fragmentShader, uniforms, transparent: true, depthWrite: false, ...premultiplied });

/** Strips of `steps` pieces. The attribute holds number of the strip, piece and side. */
function strips(count: number, steps: number) {
  const spot = new Float32Array(count * (steps + 1) * 6);
  const index: number[] = [];
  for (let n = 0, o = 0; n < count; n++)
    for (let s = 0; s <= steps; s++, o += 2) {
      spot.set([n, s, -1, n, s, 1], o * 3);
      if (s < steps) index.push(o, o + 1, o + 2, o + 1, o + 3, o + 2);
    }
  const geometry = new BufferGeometry();
  geometry.setAttribute("position", new BufferAttribute(spot, 3));
  geometry.setIndex(index);
  return geometry;
}

/** Hot chips that fly from the blows of a section. One mesh for all of them. */
export function createClashSparks(each: number) {
  const next = random(31);
  /** Place and scale of each blow. */
  const places = Array.from({ length: CLASHES }, () => new Vector4());
  const ages: number[] = Array(CLASHES).fill(-1);
  const uniforms = { uAt: { value: places }, uAge: { value: ages }, uPixel: { value: 0.001 } };
  const geometry = strips(CLASHES * each, 1);
  const fly = new Float32Array(CLASHES * each * 4 * 4);
  for (let n = 0; n < CLASHES * each; n++) {
    const y = next() * 1.7 - 0.7, a = next() * Math.PI * 2, v = 3 + 9 * next() ** 2, r = Math.sqrt(Math.max(1 - y * y, 0.1));
    for (let k = 0; k < 4; k++) fly.set([Math.cos(a) * r * v, y * v + 1.5, Math.sin(a) * r * v, 0.3 + 0.75 * next()], (n * 4 + k) * 4);
    // Every corner of a spark dies together.
    for (let k = 1; k < 4; k++) fly[(n * 4 + k) * 4 + 3] = fly[n * 16 + 3];
  }
  geometry.setAttribute("aFly", new BufferAttribute(fly, 4));
  const material = light(/* glsl */ `
    in vec4 aFly;
    uniform vec4 uAt[${CLASHES}];
    uniform float uAge[${CLASHES}];
    out float vLeft, vSide;
    ${STRIP}
    vec3 at(float t) { return aFly.xyz * (1.0 - exp(-2.2 * t)) / 2.2 - vec3(0.0, ${(GRAVITY / 2).toFixed(2)} * t * t, 0.0); }
    void main() {
      int blow = int(position.x) / ${each};
      float age = uAge[blow];
      vLeft = age < 0.0 ? 0.0 : max(1.0 - age / aFly.w, 0.0);
      vSide = position.z;
      vec4 from = uAt[blow];
      float tail = max(age - 0.035, 0.0);
      vec3 here = from.xyz + from.w * at(position.y > 0.5 ? tail : max(age, 0.0)), other = from.xyz + from.w * at(position.y > 0.5 ? max(age, 0.0) : tail);
      gl_Position = vLeft > 0.0 ? strip(here, other, position.y > 0.5 ? -position.z : position.z, 0.012 * from.w) : vec4(2.0, 2.0, 2.0, 1.0);
    }`, /* glsl */ `
    in float vLeft, vSide;
    ${GLOW}
    void main() { glow(mix(vec3(1.0, 0.2, 0.03), vec3(1.0, 0.72, 0.34), vLeft) * (1.0 + 5.0 * vLeft * vLeft), (1.0 - vSide * vSide) * min(vLeft * 3.0, 1.0)); }`, uniforms);
  const mesh = new Mesh(geometry, material);
  mesh.frustumCulled = false;
  mesh.renderOrder = 17;
  return {
    mesh, places, ages, uniforms,
    dispose() {
      geometry.dispose();
      material.dispose();
    },
  };
}

/** Sparks in the air at once. A fast typist sends about eight a second. */
const FLIGHTS = 14;
/** Seconds from the cape to the emblem. */
const FLIGHT = 1.5;
/** Seconds the light takes to die once it is there. */
const LANDED = 0.5;
const TAIL = 22;

/** One spark per key typed, from his cape up to the emblem in the night sky, where each lands on the thread. */
export function createWishes() {
  const from = Array.from({ length: FLIGHTS }, () => new Vector3());
  const to = Array.from({ length: FLIGHTS }, () => new Vector3());
  const age: number[] = Array(FLIGHTS).fill(Infinity);
  const uniforms = { uFrom: { value: from }, uTo: { value: to }, uAge: { value: Array(FLIGHTS).fill(9) as number[] }, uPixel: { value: 0.001 } };
  const path = /* glsl */ `
    uniform vec3 uFrom[${FLIGHTS}], uTo[${FLIGHTS}];
    uniform float uAge[${FLIGHTS}];
    vec3 at(int n, float s) {
      s = clamp(s, 0.0, 1.0);
      float seed = float(n) * 2.4, go = s * s * (1.6 - 0.6 * s);
      vec3 p = mix(uFrom[n], uTo[n], go);
      /* Up first, then away, in a loose spiral. */
      p.y += 3.4 * sin(3.14159 * pow(s, 0.7)) * (0.6 + 0.4 * sin(seed));
      float loose = sin(3.14159 * s) * 0.9;
      return p + vec3(sin(s * 9.0 + seed), cos(s * 7.0 + seed) * 0.5, 0.0) * loose;
    }`;
  const tails = strips(FLIGHTS, TAIL);
  const tailPaint = light(/* glsl */ `
    ${path}${STRIP}
    out float vShow, vSide;
    void main() {
      int n = int(position.x);
      float back = position.y / ${TAIL.toFixed(1)}, s = uAge[n] / ${FLIGHT.toFixed(2)} - back * 0.2;
      vSide = position.z;
      vShow = (1.0 - back) * (1.0 - back) * smoothstep(0.0, 0.05, s) * (1.0 - smoothstep(0.96, 1.02, s));
      gl_Position = strip(at(n, s), at(n, s - 0.01), position.z, 0.011 * (1.0 - 0.7 * back));
    }`, /* glsl */ `
    in float vShow, vSide;
    ${GLOW}
    void main() { glow(${GOLD_GLSL} * 3.2, vShow * (1.0 - vSide * vSide)); }`, uniforms);
  const heads = new BufferGeometry();
  heads.setAttribute("position", new BufferAttribute(Float32Array.from({ length: FLIGHTS * 3 }, (_, i) => (i % 3 ? 0 : i / 3)), 3));
  const headPaint = light(/* glsl */ `
    ${path}
    uniform float uPixel;
    out float vShow;
    void main() {
      int n = int(position.x);
      float age = uAge[n], late = max(age - ${FLIGHT.toFixed(2)}, 0.0) / ${LANDED.toFixed(2)};
      vec4 view = viewMatrix * vec4(at(n, age / ${FLIGHT.toFixed(2)}), 1.0);
      gl_Position = projectionMatrix * view;
      vShow = smoothstep(0.0, 0.1, age) * max(1.0 - late, 0.0);
      /* It swells where it lands. */
      gl_PointSize = clamp((0.09 + 2.4 * sqrt(late) * step(1e-3, late)) / (max(-view.z, 0.5) * uPixel), 5.0, 64.0) * step(1e-3, vShow);
    }`, /* glsl */ `
    in float vShow;
    ${GLOW}
    void main() {
      float r = length(gl_PointCoord - 0.5) * 2.0;
      glow(mix(${GOLD_GLSL}, vec3(1.0, 0.86, 0.6), exp(-r * 7.0)) * 3.0, vShow * vShow * (exp(-r * 6.0) + 0.25 * exp(-r * 2.4)) * smoothstep(1.0, 0.7, r));
    }`, uniforms);
  const parts = [new Mesh(tails, tailPaint), new Points(heads, headPaint)];
  for (const part of parts) {
    part.frustumCulled = false;
    part.renderOrder = 17;
  }
  const mesh = new Group().add(...parts);
  /** Keys that already have their spark. */
  let sent = -1;

  const send = ({ saga }: World, body: HeroBody) => {
    const n = sent % FLIGHTS;
    const { at } = saga.hero;
    const [l, r] = [body.shoulderL, body.shoulderR];
    // Steps of the golden ratio cover the cape and the emblem evenly and never repeat.
    const a = (sent * 0.618034) % 1, b = (sent * 0.754878) % 1;
    from[n].set(at[0] + l[0] + (r[0] - l[0]) * (1.6 * a - 0.3), at[1] + l[1] - 0.15 - 0.8 * b, at[2] + l[2] + 0.2);
    const { points } = THREADS[sent % 3];
    const p = points[Math.floor((0.28 + 0.7 * a) * (points.length - 1))];
    to[n].set(EMBLEM.x + p.x * EMBLEM.half, EMBLEM.y + p.y * EMBLEM.half, EMBLEM.z);
    age[n] = 0;
  };

  return {
    mesh, uniforms,
    update(world: World, body: HeroBody) {
      const { strokes } = world.bout;
      // The emblem is only there at night, and nothing may pile up while time stands still.
      if (sent < 0 || world.act < 3.9 || world.dt === 0) sent = strokes;
      for (; sent < strokes; sent++) send(world, body);
      mesh.visible = false;
      for (let i = 0; i < FLIGHTS; i++) {
        age[i] += world.dt;
        uniforms.uAge.value[i] = Math.min(age[i], 9);
        mesh.visible ||= age[i] < FLIGHT + LANDED;
      }
    },
    dispose() {
      for (const o of [tails, tailPaint, heads, headPaint]) o.dispose();
    },
  };
}
