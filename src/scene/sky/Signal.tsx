import {
  BufferAttribute,
  BufferGeometry,
  CylinderGeometry,
  DoubleSide,
  Group,
  Mesh,
  ShaderMaterial,
  Vector3,
} from "three";
import type { SceneProps } from "../world";
import { chance } from "../bouts/dawn";
import { createAir, sampleAir } from "./air";
import { EMBLEM, ignition, THREADS } from "./emblem";
import { premultiplied, RigMount, type CreateRig } from "./rig";

/** Among the keycap ruins, down and to the left of the hero. */
const LAMP = new Vector3(-9.6, -3.6, -16);

/** It is sewn as he lands for the last time, and burns this bright until the message is sent. */
const GLOW = 0.35;

const THREAD_VERT = /* glsl */ `
in vec3 stitch;
in float order;
out vec2 vAt;
out float vHalf, vOrder;
void main() {
  vAt = stitch.xy;
  vHalf = stitch.z;
  vOrder = order;
  gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
}`;
const THREAD_FRAG = /* glsl */ `
in vec2 vAt;
in float vHalf, vOrder;
uniform float uSewn, uFlare, uNight, uTime;
void main() {
  float across = abs(vAt.y), px = fwidth(vAt.y);
  float run = step(vHalf, 0.02);
  float pitch = mix(0.066, 0.1, run);
  float lay = fract((vAt.x + vAt.y * vHalf * mix(0.9, 0.0, run)) / pitch);
  float dash = mix(1.0, smoothstep(0.0, 0.06, lay) * smoothstep(0.72, 0.66, lay), run);
  float strand = mix(0.5 + 0.5 * sqrt(max(sin(lay * 3.14159), 0.0)), 1.0, run);
  float round = sqrt(max(1.0 - across * across * 0.8, 0.0));
  float edge = smoothstep(1.0, 1.0 - max(px * 1.5, 0.08), across) * dash;

  float drawn = smoothstep(uSewn + 0.004, uSewn - 0.004, vOrder);
  float head = drawn * exp(-(uSewn - vOrder) * 26.0) * step(uSewn, 0.999);
  float shimmer = 0.94 + 0.06 * sin(uTime * 1.3 + vAt.x * 5.0);
  vec3 gold = mix(vec3(0.85, 0.36, 0.07), vec3(1.0, 0.68, 0.27), strand * round);
  vec3 c = mix(vec3(0.10, 0.11, 0.2) * strand, gold * (0.42 + 1.5 * uFlare * shimmer) * mix(0.55, 1.0, strand * round), drawn);
  c += vec3(1.0, 0.7, 0.32) * head * 3.0;
  float a = edge * mix(0.34, 0.96, drawn) * smoothstep(0.8, 1.0, uNight) * smoothstep(0.0, 1.1, vAt.x + step(vHalf, 0.02) + step(0.03, vHalf));
  gl_FragColor = vec4(c, 1.0);
  #include <tonemapping_fragment>
  #include <colorspace_fragment>
  gl_FragColor = vec4(gl_FragColor.rgb * a, a);
}`;

const BEAM_VERT = /* glsl */ `
out vec3 vNormalV, vView;
out vec2 vAt;
void main() {
  vec4 view = modelViewMatrix * vec4(position, 1.0);
  vNormalV = normalMatrix * normal;
  vView = view.xyz;
  vAt = uv;
  gl_Position = projectionMatrix * view;
}`;
const BEAM_FRAG = /* glsl */ `
in vec3 vNormalV, vView;
in vec2 vAt;
uniform float uSewn, uFlare, uNight, uTime;
void main() {
  float face = abs(dot(normalize(vNormalV), normalize(vView)));
  float body = pow(face, 2.4);
  float along = vAt.y;
  float reach = smoothstep(uSewn * 1.5, uSewn * 1.5 - 0.3, along);
  float dust = 0.82 + 0.18 * sin(along * 23.0 - uTime * 0.9 + sin(along * 9.0 + uTime * 0.4) * 2.0);
  float fall = smoothstep(0.0, 0.12, along) * smoothstep(1.0, 0.72, along) * mix(1.0, 0.45, along);
  float power = (0.05 * uSewn + 0.8 * uFlare) * uNight;
  float a = min(body * reach * fall * dust * power, 1.0);
  gl_FragColor = vec4(1.0, 0.68, 0.32, 1.0);
  #include <tonemapping_fragment>
  #include <colorspace_fragment>
  gl_FragColor = vec4(gl_FragColor.rgb * a, a * 0.3);
}`;

const createThreads = () => {
  const position: number[] = [];
  const stitch: number[] = [];
  const order: number[] = [];
  const index: number[] = [];
  for (const { points, length, half, strokes, from, to } of THREADS) {
    const last = points.length - 1;
    const start = position.length / 3;
    points.forEach((p, i) => {
      const a = points[Math.max(i - 1, 0)];
      const b = points[Math.min(i + 1, last)];
      const run = Math.hypot(b.x - a.x, b.y - a.y) || 1;
      const swell = strokes ? 0.34 + 0.66 * Math.abs(Math.sin((Math.PI * strokes * i) / last)) ** 0.8 : 1;
      const taper = half * swell * Math.min(1, 0.25 + Math.min(i, last - i) / 9);
      for (const side of [-1, 1]) {
        position.push(p.x - ((b.y - a.y) / run) * taper * side, p.y + ((b.x - a.x) / run) * taper * side, 0);
        stitch.push((i / last) * length, side, half);
        order.push(from + (to - from) * (i / last));
      }
      if (i < last) {
        const v = start + i * 2;
        index.push(v, v + 1, v + 2, v + 1, v + 3, v + 2);
      }
    });
  }
  const geometry = new BufferGeometry();
  geometry.setAttribute("position", new BufferAttribute(new Float32Array(position), 3));
  geometry.setAttribute("stitch", new BufferAttribute(new Float32Array(stitch), 3));
  geometry.setAttribute("order", new BufferAttribute(new Float32Array(order), 1));
  geometry.setIndex(index);
  return geometry;
};

const createSignal: CreateRig = () => {
  const air = createAir();
  const uniforms = { uSewn: { value: 0 }, uFlare: { value: 0 }, uNight: { value: 0 }, uTime: { value: 0 } };
  const threadShape = createThreads();
  const threadPaint = new ShaderMaterial({
    vertexShader: THREAD_VERT,
    fragmentShader: THREAD_FRAG,
    uniforms,
    transparent: true,
    depthWrite: false,
    side: DoubleSide,
    ...premultiplied,
  });
  const threads = new Mesh(threadShape, threadPaint);
  threads.position.set(EMBLEM.x, EMBLEM.y, EMBLEM.z);
  threads.scale.setScalar(EMBLEM.half);

  const target = threads.position;
  const span = LAMP.distanceTo(target);
  const beamShape = new CylinderGeometry(EMBLEM.half * 0.95, 0.7, span, 48, 1, true);
  const beamPaint = new ShaderMaterial({
    vertexShader: BEAM_VERT,
    fragmentShader: BEAM_FRAG,
    uniforms,
    transparent: true,
    depthWrite: false,
    ...premultiplied,
  });
  const beam = new Mesh(beamShape, beamPaint);
  beam.position.copy(LAMP).lerp(target, 0.5);
  beam.quaternion.setFromUnitVectors(new Vector3(0, 1, 0), target.clone().sub(LAMP).normalize());
  beam.renderOrder = 1;
  const object = new Group().add(beam, threads);

  return {
    object,
    update(world) {
      sampleAir(world.day, air);
      object.visible = air.night > 0.01;
      const { sewn, flare } = ignition(world.signal);
      const { act, bout } = world;
      const landed = Math.min(Math.max((act - 3.8) / 0.19, 0), 1);
      // Every filled field feeds it, and it flickers with every key. In a blow the beam would lie across the lens.
      const read = bout.open ? Math.max(1 - Math.abs(bout.beat - Math.round(bout.beat)) / 0.3, 0.15) : 1;
      const fed = bout.act === 4 && bout.open ? bout.ease * (0.1 * Math.min(bout.beat, 3) + 0.3 * bout.stir * chance(bout.strokes)) : 0;
      uniforms.uSewn.value = Math.max(sewn, landed);
      uniforms.uFlare.value = Math.max(flare, (landed * landed * GLOW + fed) * read);
      uniforms.uNight.value = air.night;
      uniforms.uTime.value = world.time;
    },
    dispose() {
      for (const r of [threadShape, threadPaint, beamShape, beamPaint]) r.dispose();
    },
  };
};

export const Signal = ({ world }: SceneProps) => <RigMount world={world} create={createSignal} />;
