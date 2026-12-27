import { InstancedBufferAttribute, InstancedBufferGeometry, Mesh, PlaneGeometry, ShaderMaterial, type Texture, Vector4 } from "three";
import { random } from "../keycaps/noise";
import { premultiplied } from "../sky/rig";
import type { Tier } from "../world";
import type { Burst } from "./bursts";
import { FINISH, type Tones } from "./tones";

const VERT = /* glsl */ `
in vec3 aHome, aFly;
in vec4 aSize, aTime;
uniform float uSince;
/* Place and scale of a burst that can land anywhere. */
uniform vec4 uFrom;
out vec2 vAt;
out vec3 vWorld;
flat out float vLife, vAge, vTurn, vTone;
out float vFar;
void main() {
  float age = max(uSince - aTime.x, 0.0), life = age / aTime.y;
  vec3 p = aHome + aFly * (1.0 - exp(-aTime.z * age)) / aTime.z;
  p.y += aTime.w * age;
  p = uFrom.xyz + p * uFrom.w;
  float size = mix(aSize.x, aSize.y, 1.0 - exp(-3.2 * life)) * (uSince < aTime.x || life >= 1.0 ? 0.0 : 1.35) * uFrom.w;
  vTurn = aSize.z + aSize.w * (1.0 - exp(-1.5 * age));
  float c = cos(vTurn), s = sin(vTurn);
  vec4 view = viewMatrix * vec4(p, 1.0);
  view.xy += mat2(c, s, -s, c) * position.xy * vec2(0.8 + 0.5 * fract(aSize.z * 3.7), 0.8 + 0.5 * fract(aSize.z * 5.3)) * size;
  vAt = position.xy + 0.5;
  vWorld = (inverse(viewMatrix) * view).xyz;
  vLife = life;
  vAge = age;
  vTone = fract(aSize.z * 7.13);
  vFar = -view.z;
  gl_Position = projectionMatrix * view;
}`;

/** Six-way lit dust. With MIST it is white cloud. */
export const PUFF_FRAG = /* glsl */ `
in vec2 vAt;
in vec3 vWorld;
flat in float vLife, vAge, vTurn, vTone;
in float vFar;
/* Metres from the lens where dust is gone. Close by, a puff is only a blur. */
#ifdef FLOOR
#define CLOSE 1.5
#else
#define CLOSE 0.6
#endif
#ifdef MIST
#define LAMP 0.35
#else
#define LAMP 1.6
#endif
#ifdef CLASH
#define DUST 0.68
#else
#define DUST 0.9
#endif
uniform sampler2D uSide, uBody;
uniform vec3 uLight, uCloudSun, uCloudSky, uCloudGround, uHorizon, uLampAt, uLamp, uFireAt, uHero;
uniform float uFire, uLampReach;
${FINISH}
/* Six-way light: how bright the puff is when lit from the right, the top, the left, below and behind. */
vec2 cell(float i) { return (clamp(vAt, 0.006, 0.994) + vec2(mod(i, 4.0), 3.0 - floor(i / 4.0))) / 4.0; }
float lit(vec3 side, vec3 body, vec3 way) {
  float c = cos(vTurn), s = sin(vTurn);
  vec3 v = mat3(viewMatrix) * way;
  v.xy = mat2(c, -s, s, c) * v.xy;
  vec3 w = v * v;
  float front = dot(vec4(side, body.r), vec4(0.3)) + 0.1;
  return w.x * (v.x > 0.0 ? side.r : side.b) + w.y * (v.y > 0.0 ? side.g : body.r) + w.z * (v.z > 0.0 ? front : body.b * 0.95);
}
void main() {
  if (vLife >= 1.0) discard;
  float t = pow(vLife, 0.75) * 14.99, i = floor(t), k = t - i;
  vec2 a = cell(i), b = cell(min(i + 1.0, 15.0));
  vec3 body = mix(texture(uBody, a).rgb, texture(uBody, b).rgb, k);
  vec2 rim = abs(vAt - 0.5);
  float alpha = body.g * smoothstep(0.5, 0.43, max(rim.x, rim.y)) * smoothstep(CLOSE, CLOSE * 4.0, vFar) * (1.0 - smoothstep(0.75, 1.0, vLife));
#ifdef FLOOR
  /* The dust lies on the stone, so it thins out where it would cut into it. */
  float over = smoothstep(-4.6, -3.8, vWorld.x) * smoothstep(3.6, 2.8, vWorld.x) * smoothstep(1.8, 0.9, vWorld.z);
  alpha *= mix(1.0, smoothstep(-0.02, 0.4, vWorld.y), over);
#endif
  /* He is never buried, and the dust has no hard edge where it would cut through him. */
#ifdef CLASH
  alpha *= smoothstep(0.25, 0.8, distance(vWorld, uHero));
#else
  alpha *= smoothstep(0.7, 2.1, distance(vWorld, uHero));
#endif
#ifndef MIST
  /* Nor hidden behind it: what hangs between him and the lens thins out. */
  vec3 ray = normalize(vWorld - cameraPosition), him = uHero - cameraPosition;
  float along = dot(him, ray);
  alpha *= mix(1.0, smoothstep(0.4, 2.4, length(him - ray * along)), 0.8 * smoothstep(0.0, 1.0, along - distance(vWorld, cameraPosition)));
#endif
  if (alpha < 0.004) discard;
  vec3 side = mix(texture(uSide, a).rgb, texture(uSide, b).rgb, k);
#ifdef MIST
  vec3 stone = vec3(0.92 + 0.08 * vTone);
  alpha *= 0.62;
#else
  vec3 stone = mix(vec3(0.55, 0.47, 0.39), vec3(0.75, 0.69, 0.60), vTone);
#endif
  vec3 c = uCloudSun * lit(side, body, uLight) * 2.1;
  c += mix(uCloudGround, uCloudSky, side.g) * (0.35 + 0.75 * side.g);
  c *= stone;
  vec3 lamp = uLampAt - vWorld;
  c += stone * uLamp * lit(side, body, normalize(lamp)) * LAMP / (1.0 + dot(lamp, lamp) / (uLampReach * uLampReach));
  /* The fire lights the dust from inside, so near puffs show it round their edges and far ones face it. */
  if (uFire > 0.0) {
    vec3 fire = uFireAt - vWorld;
    float reach = 1.0 / (1.0 + dot(fire, fire) / 70.0);
    c += mix(vec3(1.0, 0.24, 0.04), vec3(1.0, 0.56, 0.18), reach) * uFire * reach * pow(lit(side, body, normalize(fire)), 1.5);
  }
  finish(c, alpha * DUST, vFar);
}`;

export interface PuffLook {
  uSide: { value: Texture };
  uBody: { value: Texture };
}

/** The dust of one blow, in one call. `ground`: it lies on his key, or it is a blow of a section and may come close to him. */
export function createPuffs(burst: Burst, at: [number, number, number], ground: "FLOOR" | "CLASH" | null, tier: Tier, tones: Tones, look: PuffLook) {
  const { eye } = burst;
  // Where a puff is after a moment decides who is in front.
  const depth = (p: Burst["puffs"][number]) => Math.hypot(...p.home.map((h, k) => h + (p.fly[k] / p.drag) * 0.7 - eye[k]));
  const puffs = burst.puffs.filter((_, i) => tier === "full" || i % 5 < 2).sort((a, b) => depth(b) - depth(a));
  const next = random(puffs.length);
  const quad = new PlaneGeometry();
  const geometry = new InstancedBufferGeometry();
  geometry.index = quad.index;
  geometry.setAttribute("position", quad.getAttribute("position"));
  const add = (name: string, size: number, read: (p: Burst["puffs"][number]) => number[]) =>
    geometry.setAttribute(name, new InstancedBufferAttribute(Float32Array.from(puffs.flatMap(read)), size));
  add("aHome", 3, (p) => p.home);
  add("aFly", 3, (p) => p.fly);
  add("aSize", 4, (p) => [...p.size, next() * 6.283, (next() - 0.5) * 1.6]);
  add("aTime", 4, (p) => [p.delay, p.life, p.drag, p.rise]);
  geometry.instanceCount = puffs.length;
  const uniforms = { ...tones, ...look, uSince: { value: -1 }, uFire: { value: 0 }, uFireAt: { value: at }, uFrom: { value: new Vector4(0, 0, 0, 1) } };
  const material = new ShaderMaterial({
    vertexShader: VERT, fragmentShader: PUFF_FRAG, uniforms, defines: ground ? { [ground]: "" } : {}, transparent: true, depthWrite: false, ...premultiplied,
  });
  const mesh = new Mesh(geometry, material);
  mesh.frustumCulled = false;
  mesh.renderOrder = 14;
  return {
    mesh,
    from: uniforms.uFrom.value,
    update(since: number) {
      uniforms.uSince.value = since;
      uniforms.uFire.value = since < 0 ? 0 : burst.fire * 13 * Math.exp(-since * 1.5);
    },
    dispose() {
      quad.dispose();
      geometry.dispose();
      material.dispose();
    },
  };
}
