import { useFrame } from "@react-three/fiber";
import { useEffect, useMemo, useRef } from "react";
import { BufferAttribute, BufferGeometry, Color, type Matrix4, type Points, ShaderMaterial, UniformsLib, UniformsUtils } from "three";
import type { KeyName, SceneProps } from "../world";
import type { CapShape } from "./carve";
import { random } from "./noise";

const LIFE = 2.6;

const vertex = /* glsl */ `
attribute vec4 aSeed;
uniform float uAge;
uniform float uPixels;
varying float vFade;
#include <fog_pars_vertex>
void main() {
  float age = uAge - aSeed.x * 0.5;
  float life = clamp(age / (${LIFE.toFixed(1)} - 0.5), 0.0, 1.0);
  vec3 p = (modelMatrix * vec4(position, 1.0)).xyz;
  float heavy = aSeed.y;
  p.y -= mix(0.25 * life, 1.9 * life * life + 0.3 * life, heavy);
  p.xz += (vec2(aSeed.z, aSeed.w) - 0.5) * (0.25 + 0.7 * life) * (1.0 - 0.6 * heavy);
  vec4 mvPosition = viewMatrix * vec4(p, 1.0);
  gl_Position = projectionMatrix * mvPosition;
  float size = mix(0.16 + 0.5 * life, 0.055, step(0.72, heavy));
  gl_PointSize = size * uPixels / -mvPosition.z;
  vFade = age < 0.0 ? 0.0 : (1.0 - life) * smoothstep(0.0, 0.08, life) * mix(0.55, 1.0, step(0.72, heavy));
  #include <fog_vertex>
}`;

const fragment = /* glsl */ `
uniform vec3 uColor;
varying float vFade;
#include <common>
#include <fog_pars_fragment>
void main() {
  float r = length(gl_PointCoord - 0.5) * 2.0;
  gl_FragColor = vec4(uColor, vFade * smoothstep(1.0, 0.1, r));
  #include <tonemapping_fragment>
  #include <colorspace_fragment>
  #include <fog_fragment>
}`;

/** Dust in the light of each part of the day: dawn, noon, dusk, night. */
const LIGHT: [number, Color][] = [
  [0, new Color("#94705e")], [0.4, new Color("#9c8f7c")], [0.75, new Color("#6b3f44")], [1, new Color("#5a659c")],
];

export interface DustProps extends SceneProps {
  name: KeyName;
  shape: CapShape;
  place: Matrix4;
}

/** Falls from the rim of one live key for a moment after it is struck. */
export function Dust({ world, name, shape, place }: DustProps) {
  const points = useRef<Points>(null);
  const struck = useRef({ at: -Infinity, down: false });
  const { geometry, material } = useMemo(() => {
    const next = random(name.charCodeAt(0));
    const count = Math.round((world.tier === "full" ? 130 : 50) * (name === "Enter" ? 2.2 : 1));
    const position = new Float32Array(count * 3);
    const seed = Float32Array.from({ length: count * 4 }, next);
    for (let i = 0; i < count; i++) {
      const [cx, cz, hx, hz] = shape.rects[Math.floor(next() * shape.rects.length)];
      const along = next() * 2 - 1, side = next() < 0.5 ? -1 : 1, onX = next() < hx / (hx + hz);
      const low = next();
      const out = 0.03 + shape.flare * low;
      position[i * 3] = cx + (onX ? along * hx : side * (hx + out));
      position[i * 3 + 1] = -0.06 - low * shape.height;
      position[i * 3 + 2] = cz + (onX ? side * (hz + out) : along * hz);
    }
    const geometry = new BufferGeometry();
    geometry.setAttribute("position", new BufferAttribute(position, 3));
    geometry.setAttribute("aSeed", new BufferAttribute(seed, 4));
    const material = new ShaderMaterial({
      vertexShader: vertex,
      fragmentShader: fragment,
      uniforms: UniformsUtils.merge([UniformsLib.fog, { uAge: { value: 0 }, uPixels: { value: 1 }, uColor: { value: new Color() } }]),
      transparent: true,
      depthWrite: false,
      fog: true,
    });
    return { geometry, material };
  }, [name, shape, world.tier]);

  useEffect(() => () => {
    geometry.dispose();
    material.dispose();
  }, [geometry, material]);

  useFrame(({ size, viewport, camera }) => {
    const p = points.current;
    if (!p) return;
    const pressed = world.keys[name];
    if (pressed > 0.5 && !struck.current.down) struck.current = { at: world.time, down: true };
    if (pressed < 0.2) struck.current.down = false;
    const age = world.time - struck.current.at;
    p.visible = age < LIFE;
    if (!p.visible) return;
    p.matrix.copy(place);
    p.matrixWorldNeedsUpdate = true;
    material.uniforms.uAge.value = age;
    material.uniforms.uPixels.value = size.height * viewport.dpr * 0.5 * camera.projectionMatrix.elements[5];
    let i = 0;
    while (i < LIGHT.length - 2 && world.day > LIGHT[i + 1][0]) i++;
    const [a, from] = LIGHT[i], [b, to] = LIGHT[i + 1];
    material.uniforms.uColor.value.lerpColors(from, to, Math.min((world.day - a) / (b - a), 1));
  });

  return <points ref={points} geometry={geometry} material={material} matrixAutoUpdate={false} frustumCulled={false} visible={false} />;
}
