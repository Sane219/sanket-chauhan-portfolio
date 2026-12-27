import { BufferAttribute, BufferGeometry, DataTexture, FloatType, Mesh, MeshStandardMaterial, NearestFilter, RGBAFormat, Vector3 } from "three";
import { grab } from "../null/aim";
import { KNOT, type Saga } from "../saga";
import type { HeroBody, Tier, World } from "../world";
import type { Tones } from "./tones";

const POINTS = 260;
const SIDES = 6;
/** Points on the straight part, from his fists to the knot. */
const LINE = 70;

/** Null's chest with its arms pinned: heights of the coils above its place, how far it leans out, and half its width and depth. */
const CHEST = { low: 14.5, high: 23, ahead: 4.5, wide: 12, deep: 7.4, slack: 1.4 };
/** Length of the loose thread behind the cape once it is torn. */
const LOOSE = 6.5;
/** Acts a stretch of thread takes to settle from his path onto Null. */
const SETTLE = 0.075;
const TEAR = 2.66;
/** While a project is pulled: where along the thread his fist is, and where the noose round Null begins. */
const PULLED = { hem: 0.07, line: 0.6 };
/** Height of the noose above Null's place, and the turn at which the thread meets it: on the side his cape does not hide. */
const NOOSE = { high: 22.5, from: -0.8 };

const ramp = (a: number, b: number, x: number) => {
  const t = Math.min(Math.max((x - a) / (b - a), 0), 1);
  return t * t * (3 - 2 * t);
};

const vertexHead = /* glsl */ `
in vec2 aSpan;
uniform highp sampler2D uPath;
uniform float uGirth;
out float vYarn, vGlow, vAlong;
vec4 bead(float i) { return texelFetch(uPath, ivec2(int(clamp(i, 0.0, ${(POINTS - 1).toFixed(1)})), 0), 0); }
`;
const vertexPlace = /* glsl */ `
vec4 here = bead(aSpan.x);
vec3 along = normalize(bead(aSpan.x + 1.0).xyz - bead(aSpan.x - 1.0).xyz + vec3(1e-5, 2e-5, 1e-5));
vec3 flank = normalize(cross(along, vec3(0.13, 0.21, 0.97)));
vec3 objectNormal = cos(aSpan.y) * flank + sin(aSpan.y) * cross(along, flank);
float far = distance(cameraPosition, here.xyz);
/* Never thinner than a few pixels, or it would break up in the distance. */
float radius = max(0.012, far * mix(0.0012, 0.0032, smoothstep(12.0, 45.0, far))) * (0.75 + 0.35 * min(here.w, 1.6)) * uGirth;
vAlong = aSpan.x;
vYarn = aSpan.x * 5.0 + aSpan.y / 6.2831853;
vGlow = here.w;
`;
const yarn = /* glsl */ `
#include <color_fragment>
float ply = abs(fract(vYarn) - 0.5) * 2.0;
float detail = 1.0 - smoothstep(0.2, 0.7, fwidth(vYarn));
diffuseColor.rgb = vec3(0.88, 0.5, 0.12) * mix(0.8, 0.45 + 0.7 * ply, detail);
`;
const glow = /* glsl */ `
#include <emissivemap_fragment>
/* Light runs along it from his hands. */
float beat = 0.8 + 0.35 * sin(vAlong * 0.33 - uTime * 9.0) * sin(vAlong * 0.071 - uTime * 3.1);
totalEmissiveRadiance += vec3(1.0, 0.4, 0.06) * vGlow * beat * mix(1.0, 0.6 + 0.6 * ply, detail);
`;

/** The gold thread from the cape. One tube whose middle line is worked out here for every moment of the fight. */
export function createThread(tones: Tones, tier: Tier) {
  const beads = new Float32Array(POINTS * 4);
  const path = new DataTexture(beads, POINTS, 1, RGBAFormat, FloatType);
  path.minFilter = path.magFilter = NearestFilter;
  // Without bloom a strong glow only turns cream.
  const burn = tier === "full" ? 1 : 0.35;
  /** Thinner under strain. */
  const girth = { value: 1 };
  const span = new Float32Array(POINTS * (SIDES + 1) * 2);
  const index: number[] = [];
  for (let s = 0, o = 0; s < POINTS; s++)
    for (let r = 0; r <= SIDES; r++, o++) {
      span.set([s, (r / SIDES) * Math.PI * 2], o * 2);
      if (s < POINTS - 1 && r < SIDES) index.push(o, o + 1, o + SIDES + 1, o + 1, o + SIDES + 2, o + SIDES + 1);
    }
  const geometry = new BufferGeometry();
  geometry.setAttribute("position", new BufferAttribute(new Float32Array((span.length / 2) * 3), 3));
  geometry.setAttribute("aSpan", new BufferAttribute(span, 2));
  geometry.setIndex(index);
  const material = new MeshStandardMaterial({ roughness: 0.62 });
  material.onBeforeCompile = (shader) => {
    shader.uniforms.uPath = { value: path };
    shader.uniforms.uGirth = girth;
    shader.uniforms.uTime = tones.uTime;
    shader.vertexShader = vertexHead + shader.vertexShader
      .replace("#include <beginnormal_vertex>", vertexPlace)
      .replace("#include <begin_vertex>", "vec3 transformed = here.xyz + objectNormal * radius;");
    shader.fragmentShader = `in float vYarn, vGlow, vAlong;\nuniform float uTime;\n${shader.fragmentShader
      .replace("#include <color_fragment>", yarn).replace("#include <emissivemap_fragment>", glow)}`;
  };
  const mesh = new Mesh(geometry, material);
  mesh.frustumCulled = false;

  const v = {
    l: new Vector3(), r: new Vector3(), hem: new Vector3(), up: new Vector3(), back: new Vector3(), hand: new Vector3(), fists: new Vector3(),
    lead: new Vector3(), a: new Vector3(), b: new Vector3(),
  };

  /** Bottom edge of the cape, from the shoulders and the hips. */
  const findHem = (saga: Saga, body: HeroBody) => {
    const at = v.a.fromArray(saga.hero.at);
    v.l.fromArray(body.shoulderL);
    v.r.fromArray(body.shoulderR);
    v.hem.addVectors(v.l, v.r).multiplyScalar(0.5);
    v.up.copy(v.hem);
    v.up.y -= 0.97;
    v.up.normalize();
    v.back.subVectors(v.r, v.l).normalize().cross(v.up).normalize();
    v.hem.addScaledVector(v.up, -1.05).addScaledVector(v.back, 0.5).add(at);
  };
  const findFists = (saga: Saga, body: HeroBody) => {
    // The last two capsules are his forearms.
    const [l, r] = [body.capsules.at(-2), body.capsules.at(-1)];
    if (l && r) {
      // Between them while they are together, and in the right one while his arms are apart.
      const apart = v.fists.fromArray(l.b).distanceTo(v.b.fromArray(r.b));
      v.fists.lerp(v.b, 0.5 + 0.5 * ramp(0.3, 0.6, apart)).add(v.a.fromArray(saga.hero.at));
    }
  };
  /** Where Null holds the other end, until it tears. */
  const findHand = (act: number, saga: Saga) => {
    grab.at(saga, act, v.hand);
  };

  /** u: 0 at the cape, 1 at the far end. */
  const loose = (u: number, act: number, time: number, out: Vector3) => {
    const free = ramp(TEAR, TEAR + 0.1, act);
    // Held: a taut line to its hand.
    out.lerpVectors(v.hem, v.hand, u);
    out.y -= 4 * u * (1 - u) * (0.2 + 1.2 * (1 - ramp(2.44, 2.54, act)));
    if (free > 0) {
      // Torn: it streams on the wind and falls over whatever is below.
      const s = u * LOOSE;
      const wave = Math.sin(time * 1.6 - s * 1.5) * 0.1 * s ** 0.8;
      v.b.set(v.hem.x + s * 0.62 + wave * 0.3, v.hem.y - 0.5 * s - 0.09 * s * s + wave * 0.7, v.hem.z - s * 0.04 + Math.sin(time * 1.1 - s) * 0.09 * s);
      // The top of his key, rounded off at the edges, holds it up.
      const past = Math.max(v.b.x - 2.6, 0) ** 2 + Math.max(v.b.z - 0.75, 0) ** 2;
      const gap = v.b.y - (0.06 - 1.9 * past);
      v.b.y += (Math.sqrt(gap * gap + 0.05) - gap) / 2;
      out.lerp(v.b, free);
    }
  };

  /** Pulled by the visitor: from the cape through his fist and round Null's chest, slack at first and then taut. */
  const taut = (u: number, pull: number, { foe }: Saga, time: number, out: Vector3) => {
    if (u < PULLED.hem) return out.lerpVectors(v.hem, v.fists, u / PULLED.hem);
    const turn = NOOSE.from + foe.yaw + Math.max((u - PULLED.line) / (1 - PULLED.line), 0) * Math.PI * 2;
    const wide = CHEST.wide * Math.sin(turn - foe.yaw), deep = CHEST.ahead + CHEST.deep * Math.cos(turn - foe.yaw);
    const c = Math.cos(foe.yaw), s = Math.sin(foe.yaw);
    out.set(foe.at[0] + wide * c + deep * s, foe.at[1] + NOOSE.high + Math.sin(turn * 2) * 0.5, foe.at[2] - wide * s + deep * c);
    if (u >= PULLED.line) return out;
    const k = (u - PULLED.hem) / (PULLED.line - PULLED.hem), belly = 4 * k * (1 - k);
    out.lerpVectors(v.fists, out, k);
    out.y -= belly * 6 * (1 - ramp(0.25, 0.9, pull));
    const hum = belly * ramp(0.6, 1, pull) * 0.03;
    out.x += Math.sin(time * 61 + k * 40) * hum;
    out.y += Math.sin(time * 73 + k * 53) * hum;
    return out;
  };

  /** A point of the thread he laid at the moment `a`. */
  const laid = (a: number, act: number, saga: Saga, time: number, drop: number, out: Vector3) => {
    const k = (a - KNOT.from) / (KNOT.to - KNOT.from);
    const angle = k * KNOT.turns * Math.PI * 2;
    const age = act - a;
    const settled = ramp(0, SETTLE, age);
    const { tight } = saga.thread;
    const [x, y, z] = saga.foe.at;
    const slack = 1 - tight;
    const wobble = Math.sin(angle * 3 + time * 1.3) * 0.35 * slack + Math.sin(angle * 5 + 1) * 0.12;
    const give = 1 + (CHEST.slack - 1) * slack + drop * 0.7;
    const wide = KNOT.radius + (CHEST.wide * give + wobble - KNOT.radius) * settled;
    const deep = KNOT.radius + (CHEST.deep * give + wobble - KNOT.radius) * settled;
    const height = y + CHEST.low + (CHEST.high - CHEST.low) * k + Math.sin(angle * 2 + 0.7) * 0.5 * slack;
    const flown = 6 + 10 * ramp(3.2, 3.62, a) + 1;
    out.set(x + Math.sin(angle) * wide, flown + (height - flown) * settled - drop * drop * 26 * (0.7 + 0.5 * k), z + CHEST.ahead * settled + Math.cos(angle) * deep);
  };

  const wound = (i: number, act: number, saga: Saga, time: number, out: Vector3) => {
    const drop = ramp(3.725, 3.98, act);
    const now = Math.min(act, KNOT.to);
    const line = act > KNOT.to ? LINE : 0;
    laid(now, act, saga, time, drop, v.lead);
    // While he still circles, the thread ends in his hands.
    const held = 1 - ramp(0, SETTLE, act - now);
    v.lead.lerp(v.fists, held);
    if (i < line) {
      const u = i / line;
      const { tight } = saga.thread;
      out.lerpVectors(v.fists, v.lead, u);
      const belly = 4 * u * (1 - u);
      out.y -= belly * ((1 - tight) * 5 + drop * 16);
      const hum = belly * tight * (1 - drop) * 0.07;
      out.x += Math.sin(time * 61 + u * 19) * hum;
      out.y += Math.sin(time * 73 + u * 25) * hum;
      return;
    }
    const u = (i - line) / (POINTS - 1 - line);
    const a = now + (KNOT.from - now) * u;
    laid(a, act, saga, time, drop, out);
    out.lerp(v.b.copy(v.fists), held * (1 - ramp(0, 0.018 + 0.1 * (act - now), now - a)));
  };

  /** Rounds the bend where the straight part meets the coils. */
  const soften = (bend: number) => {
    for (let pass = 0; pass < 60; pass++)
      for (let i = bend - 22; i <= bend + 22; i++)
        for (let k = i * 4; k < i * 4 + 3; k++) beads[k] = (beads[k - 4] + beads[k] * 2 + beads[k + 4]) / 4;
  };

  return {
    mesh,
    update({ act, saga, time, bout: { pull } }: World, body: HeroBody) {
      const { thread, since } = saga;
      mesh.visible = thread.loose > 0.002;
      if (!mesh.visible) {
        tones.uLamp.value.setRGB(0, 0, 0);
        return;
      }
      findHem(saga, body);
      findFists(saga, body);
      findHand(act, saga);
      girth.value = 1 - 0.5 * pull;
      const tied = ramp(3.2, 3.26, act);
      const fade = thread.loose * (act > 3.72 ? 1 - ramp(3.86, 3.97, act) : 1);
      const flash = since[3] < 2 ? Math.exp(-since[3] * 4) * 3 : 0;
      const strain = act < TEAR ? ramp(2.46, 2.6, act) : 0;
      // Daylight drowns a glow, so it burns harder before dusk.
      const heat = (0.45 + 0.75 * (1 - ramp(3, 3.5, act)) + 2.6 * thread.tight + 2 * strain + flash + 0.9 * thread.wound + 1.7 * pull * (0.85 + 0.15 * Math.sin(time * 19))) * fade;
      for (let i = 0; i < POINTS; i++) {
        const u = i / (POINTS - 1);
        if (tied < 1) loose(u, act, time, v.a);
        // It runs out from his fist, so the far end arrives last.
        if (pull > 0 && tied < 1) v.a.lerp(taut(u, pull, saga, time, v.l), ramp(u * 0.2, u * 0.2 + 0.22, pull));
        if (tied > 0) {
          wound(i, act, saga, time, v.l);
          v.a.lerpVectors(v.a, v.l, tied);
        }
        const o = i * 4;
        beads[o] = v.a.x;
        beads[o + 1] = v.a.y;
        beads[o + 2] = v.a.z;
        // The torn end burns.
        const torn = act >= TEAR && tied < 1 ? 4.5 * Math.max((u - 0.86) / 0.14, 0) ** 2 * (1 - tied) : 0;
        beads[o + 3] = (heat + torn * fade) * burn;
      }
      if (act > KNOT.to) soften(LINE);
      path.needsUpdate = true;

      if (tied > 0) {
        tones.uLampAt.value.set(saga.foe.at[0], saga.foe.at[1] + (CHEST.low + CHEST.high) / 2, saga.foe.at[2] + CHEST.ahead + CHEST.deep);
        tones.uLampReach.value = 7;
      } else {
        const tip = (POINTS - 1) * 4;
        tones.uLampAt.value.set(beads[tip], beads[tip + 1], beads[tip + 2]);
        tones.uLampReach.value = 1.6 + 5.4 * pull;
      }
      tones.uLamp.value.setRGB(1, 0.47, 0.1).multiplyScalar(heat * 0.9);
    },
    dispose() {
      geometry.dispose();
      material.dispose();
      path.dispose();
    },
  };
}
