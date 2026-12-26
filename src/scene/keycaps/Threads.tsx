import { useFrame } from "@react-three/fiber";
import { useEffect, useMemo } from "react";
import {
  BufferAttribute, DynamicDrawUsage, InstancedBufferAttribute, InstancedBufferGeometry, Matrix4, MeshStandardMaterial, Vector3,
} from "three";
import type { SceneProps } from "../world";
import type { Tie } from "./layout";
import { random } from "./noise";

const SEGMENTS = 36;
const SIDES = 5;

const threadVertex = /* glsl */ `
attribute vec2 aSpan;
attribute vec3 aFrom;
attribute vec3 aTo;
attribute vec4 aThread;
uniform float uTime;
uniform float uWind;
varying float vYarn;
flat varying float vGold;

vec3 strand(float t) {
  float loose = aThread.y;
  float belly = mix(4.0 * t * (1.0 - t), t * t, loose);
  vec3 p = mix(aFrom, aTo, t);
  p.y -= aThread.x * belly * (1.0 - loose);
  float reach = distance(aFrom, aTo);
  float gust = 0.6 * sin(uTime * 1.1 + aThread.z + t * 3.0) + 0.4 * sin(uTime * 2.3 + aThread.z * 1.7 + t * 6.0);
  vec3 lean = vec3(-1.0, 0.12, 0.25);
  p += lean * belly * reach * (0.05 * uWind + (0.012 + 0.05 * uWind) * gust) * (1.0 + loose * 2.5);
  return p;
}
`;

const threadPlace = /* glsl */ `
float t = aSpan.x;
vec3 centre = strand(t);
vec3 along = normalize(strand(t + 0.01) - strand(t - 0.01));
vec3 flank = normalize(cross(along, vec3(0.13, 0.21, 0.97)));
vec3 objectNormal = cos(aSpan.y) * flank + sin(aSpan.y) * cross(along, flank);
float far = length((viewMatrix * vec4(centre, 1.0)).xyz);
float radius = max(0.011, far * 0.0012) * (1.0 - 0.6 * aThread.y * t);
vYarn = t * distance(aFrom, aTo) * 26.0 + aSpan.y / 6.2831853;
vGold = aThread.w;
`;

const yarn = /* glsl */ `
#include <color_fragment>
float ply = abs(fract(vYarn) - 0.5) * 2.0;
float detail = 1.0 - smoothstep(0.2, 0.7, fwidth(vYarn));
diffuseColor.rgb = mix(vec3(0.47, 0.012, 0.035), vec3(0.88, 0.5, 0.12), vGold) * mix(0.8, 0.45 + 0.7 * ply, detail);
`;

export interface ThreadsProps extends SceneProps {
  ties: Tie[];
  /** Live matrix of each named cap, updated before this component's frame. */
  places: Map<string, Matrix4>;
}

/** Yarn between the caps: one tube drawn once per tie and bent in the vertex shader. */
export function Threads({ world, ties, places }: ThreadsProps) {
  const { geometry, material, uniforms, ends } = useMemo(() => {
    const next = random(19);
    const span = new Float32Array((SEGMENTS + 1) * (SIDES + 1) * 2);
    const index: number[] = [];
    for (let s = 0, o = 0; s <= SEGMENTS; s++)
      for (let r = 0; r <= SIDES; r++, o++) {
        span[o * 2] = s / SEGMENTS;
        span[o * 2 + 1] = (r / SIDES) * Math.PI * 2;
        if (s < SEGMENTS && r < SIDES) index.push(o, o + 1, o + SIDES + 1, o + 1, o + SIDES + 2, o + SIDES + 1);
      }
    const geometry = new InstancedBufferGeometry();
    geometry.instanceCount = ties.length;
    geometry.setAttribute("position", new BufferAttribute(new Float32Array((span.length / 2) * 3), 3));
    geometry.setAttribute("aSpan", new BufferAttribute(span, 2));
    geometry.setIndex(index);
    const from = new InstancedBufferAttribute(new Float32Array(ties.length * 3), 3).setUsage(DynamicDrawUsage);
    const to = new InstancedBufferAttribute(new Float32Array(ties.length * 3), 3).setUsage(DynamicDrawUsage);
    geometry.setAttribute("aFrom", from);
    geometry.setAttribute("aTo", to);
    geometry.setAttribute("aThread", new InstancedBufferAttribute(
      Float32Array.from(ties.flatMap((t) => [t.sag, t.to ? 0 : 1, next() * 6.28, t.gold ? 1 : 0])), 4));

    const uniforms = { uTime: { value: 0 }, uWind: { value: 0 } };
    const material = new MeshStandardMaterial({ roughness: 0.62 });
    material.onBeforeCompile = (shader) => {
      Object.assign(shader.uniforms, uniforms);
      shader.vertexShader = threadVertex + shader.vertexShader
        .replace("#include <beginnormal_vertex>", threadPlace)
        .replace("#include <begin_vertex>", "vec3 transformed = centre + objectNormal * radius;");
      shader.fragmentShader = `varying float vYarn;\nflat varying float vGold;\n${shader.fragmentShader.replace("#include <color_fragment>", yarn)}`;
    };
    return { geometry, material, uniforms, ends: { from, to, point: new Vector3() } };
  }, [ties]);

  useEffect(() => () => {
    geometry.dispose();
    material.dispose();
  }, [geometry, material]);

  useFrame(() => {
    uniforms.uTime.value = world.time;
    uniforms.uWind.value = world.wind;
    const { from, to, point } = ends;
    for (let i = 0; i < ties.length; i++) {
      const tie = ties[i];
      const start = places.get(tie.from[0]);
      if (!start) continue;
      point.fromArray(tie.from[1]).applyMatrix4(start);
      from.setXYZ(i, point.x, point.y, point.z);
      const end = tie.to && places.get(tie.to[0]);
      if (tie.to && end) point.fromArray(tie.to[1]).applyMatrix4(end);
      else point.y -= tie.sag;
      to.setXYZ(i, point.x, point.y, point.z);
    }
    from.needsUpdate = true;
    to.needsUpdate = true;
  });

  return <mesh geometry={geometry} material={material} frustumCulled={false} receiveShadow />;
}
