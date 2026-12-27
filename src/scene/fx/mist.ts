import { InstancedBufferAttribute, InstancedBufferGeometry, Mesh, PlaneGeometry, ShaderMaterial, Vector3 } from "three";
import { random } from "../keycaps/noise";
import { premultiplied } from "../sky/rig";
import type { Tier, World } from "../world";
import { PUFF_FRAG, type PuffLook } from "./puffs";
import type { Tones } from "./tones";

const VERT = /* glsl */ `
in vec4 aSpot, aLook;
uniform vec3 uBase;
uniform float uTime;
out vec2 vAt;
out vec3 vWorld;
flat out float vLife, vAge, vTurn, vTone;
out float vFar;
void main() {
  float turn = aSpot.x + uTime * aLook.y;
  vec3 p = uBase + vec3(cos(turn) * aSpot.y, aSpot.z + 0.5 * sin(uTime * 0.17 + aSpot.x * 3.0), sin(turn) * aSpot.y * 0.8);
  vTurn = 0.35 * sin(uTime * 0.05 + aSpot.x * 5.0);
  float c = cos(vTurn), s = sin(vTurn);
  vec4 view = viewMatrix * vec4(p, 1.0);
  view.xy += mat2(c, s, -s, c) * position.xy * vec2(1.5, 0.8) * aSpot.w;
  vAt = vec2(aLook.z > 0.5 ? position.x : -position.x, position.y) + 0.5;
  vWorld = (inverse(viewMatrix) * view).xyz;
  /* The clouds of the sheet that are wide and worn, back and forth. */
  vLife = 0.52 + 0.14 * sin(uTime * 0.11 + aLook.x);
  vAge = 0.0;
  vTone = aLook.w;
  vFar = -view.z;
  gl_Position = projectionMatrix * view;
}`;

/** Cloud that gathers where Null stands in the sea, so it wades and does not end in a line. One call. */
export function createMist(tier: Tier, tones: Tones, look: PuffLook) {
  const count = tier === "full" ? 20 : 8;
  const next = random(52);
  const quad = new PlaneGeometry();
  const geometry = new InstancedBufferGeometry();
  geometry.index = quad.index;
  geometry.setAttribute("position", quad.getAttribute("position"));
  const spots = Array.from({ length: count }, (_, i) => [((i + next() * 0.7) / count) * Math.PI * 2, 7 + 8 * next(), 0.2 + 2.6 * next(), 9 + 7 * next()]);
  geometry.setAttribute("aSpot", new InstancedBufferAttribute(Float32Array.from(spots.flat()), 4));
  geometry.setAttribute("aLook", new InstancedBufferAttribute(Float32Array.from(spots.flatMap(() => [next() * 6.3, 0.008 + 0.01 * next(), next(), next()])), 4));
  geometry.instanceCount = count;
  const base = new Vector3();
  const uniforms = { ...tones, ...look, uBase: { value: base }, uFire: { value: 0 }, uFireAt: { value: base } };
  const material = new ShaderMaterial({ vertexShader: VERT, fragmentShader: PUFF_FRAG, uniforms, defines: { MIST: "" }, transparent: true, depthWrite: false, ...premultiplied });
  const mesh = new Mesh(geometry, material);
  mesh.frustumCulled = false;
  mesh.renderOrder = 12;
  return {
    mesh,
    update({ saga }: World) {
      base.fromArray(saga.foe.at).y = -14;
    },
    dispose() {
      quad.dispose();
      geometry.dispose();
      material.dispose();
    },
  };
}
