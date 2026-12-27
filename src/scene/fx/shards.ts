import { BufferAttribute, BufferGeometry, Matrix4, Mesh, MeshStandardMaterial, type Texture, Vector3, Vector4 } from "three";
import { ConvexGeometry } from "three/examples/jsm/geometries/ConvexGeometry.js";
import { random } from "../keycaps/noise";
import type { Tier } from "../world";
import { type Chip, DOOMED, GRAVITY } from "./bursts";
import { GOLD_GLSL, type Tones } from "./tones";

/** One mesh of many loose stones. The vertex shader throws them, so a frame costs one uniform. */
class Heap {
  private readonly position: number[] = [];
  private readonly normal: number[] = [];
  private readonly rest: number[] = [];
  private readonly home: number[] = [];
  private readonly fly: number[] = [];
  private readonly spin: number[] = [];
  private readonly a = new Vector3();
  private readonly b = new Vector3();
  private readonly c = new Vector3();
  private readonly n = new Vector3();
  /** `corners`: triangles around the middle of the stone. `rest`: where the rock was cut from, for its texture. */
  add(corners: Vector3[], rest: Vector3[], home: Vector3, chip: Pick<Chip, "fly" | "delay" | "spin">) {
    for (let i = 0; i < corners.length; i += 3) {
      this.a.subVectors(corners[i + 1], corners[i]);
      this.b.subVectors(corners[i + 2], corners[i]);
      this.n.crossVectors(this.a, this.b).normalize();
      // Convex, so a normal points away from the middle.
      if (this.n.dot(this.c.copy(corners[i]).add(corners[i + 1]).add(corners[i + 2])) < 0) this.n.negate();
      for (let k = i; k < i + 3; k++) {
        this.position.push(...corners[k]);
        this.normal.push(...this.n);
        this.rest.push(...rest[k]);
        this.home.push(...home);
        this.fly.push(...chip.fly, chip.delay);
        this.spin.push(...chip.spin);
      }
    }
  }
  build() {
    const geometry = new BufferGeometry();
    const put = (name: string, data: number[], size: number) => geometry.setAttribute(name, new BufferAttribute(Float32Array.from(data), size));
    put("position", this.position, 3);
    put("normal", this.normal, 3);
    put("aRest", this.rest, 3);
    put("aHome", this.home, 3);
    put("aFly", this.fly, 4);
    put("aSpin", this.spin, 3);
    return geometry;
  }
}

const corners = (geometry: BufferGeometry) => {
  const at = geometry.getAttribute("position");
  const out = Array.from({ length: at.count }, (_, i) => new Vector3().fromBufferAttribute(at, i));
  geometry.dispose();
  return out;
};

/** Rough lumps with flat broken faces. */
function lumps(count: number) {
  const next = random(12);
  return Array.from({ length: count }, () =>
    corners(new ConvexGeometry(Array.from({ length: 13 }, () => {
      const y = next() * 2 - 1, a = next() * Math.PI * 2, r = Math.sqrt(1 - y * y);
      return new Vector3(Math.cos(a) * r, y, Math.sin(a) * r).multiplyScalar(0.72 + 0.28 * next());
    }))));
}

export function heapOf(chips: Chip[], tier: Tier): BufferGeometry {
  const heap = new Heap();
  const shapes = lumps(9);
  const next = random(chips.length);
  const size = new Vector3(), shift = new Vector3(), home = new Vector3();
  chips.forEach((chip, i) => {
    if (tier === "lite" && i % 5 > 1) return;
    size.fromArray(chip.size);
    shift.set(next() * 9, next() * 9, next() * 9);
    const cut = shapes[i % shapes.length].map((v) => v.clone().multiply(size));
    heap.add(cut, cut.map((v) => v.clone().add(shift)), home.fromArray(chip.home), chip);
  });
  return heap.build();
}

interface Plane {
  n: Vector3;
  d: number;
}
/** Corners of the solid behind every plane. */
function solid(planes: Plane[]): Vector3[] {
  const out: Vector3[] = [];
  const bc = new Vector3(), ca = new Vector3(), ab = new Vector3();
  for (let i = 0; i < planes.length; i++)
    for (let j = i + 1; j < planes.length; j++) {
      ab.crossVectors(planes[i].n, planes[j].n);
      if (ab.lengthSq() < 1e-8) continue;
      for (let k = j + 1; k < planes.length; k++) {
        const det = ab.dot(planes[k].n);
        if (Math.abs(det) < 1e-6) continue;
        bc.crossVectors(planes[j].n, planes[k].n).multiplyScalar(planes[i].d);
        ca.crossVectors(planes[k].n, planes[i].n).multiplyScalar(planes[j].d);
        const p = ab.clone().multiplyScalar(planes[k].d).add(bc).add(ca).divideScalar(det);
        if (planes.every(({ n, d }) => n.dot(p) <= d + 1e-5) && !out.some((q) => q.distanceToSquared(p) < 1e-8)) out.push(p);
      }
    }
  return out;
}

/** The keycap he crashes through, already cracked into the pieces it will burst into. */
export function doomedKey(): BufferGeometry {
  const { top, base, height, pieces } = DOOMED;
  const next = random(88);
  const plane = (x: number, y: number, z: number, d: number): Plane => {
    const n = new Vector3(x, y, z);
    const long = n.length();
    return { n: n.divideScalar(long), d: d / long };
  };
  const lean = (base - top) / height;
  const wall = (base + top) / 2;
  const shell: Plane[] = [plane(0, 1, 0, height / 2), plane(0, -1, 0, height / 2)];
  // Walls, worn edges round the top, worn corners.
  for (const [x, z] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) shell.push(plane(x, lean, z, wall), plane(x, 1.1, z, top + 1.1 * (height / 2) - 0.1));
  for (const [x, z] of [[1, 1], [-1, 1], [1, -1], [-1, -1]]) shell.push(plane(x, 2 * lean, z, wall * 2 - (x > 0 && z > 0 ? 0.62 : 0.24)));
  const seeds = Array.from({ length: pieces }, () => new Vector3((next() * 2 - 1) * wall, (next() - 0.5) * height, (next() * 2 - 1) * wall));
  const turn = new Matrix4().makeRotationFromEuler(DOOMED.turn);
  const at = new Vector3(...DOOMED.at);
  const heap = new Heap();
  seeds.forEach((seed, i) => {
    const cuts = seeds.flatMap((other, j) => {
      if (i === j) return [];
      const n = new Vector3().subVectors(other, seed);
      const long = n.length();
      return [{ n: n.divideScalar(long), d: n.dot(seed) + long / 2 }];
    });
    const points = solid([...shell, ...cuts]);
    if (points.length < 4) return;
    const rest = corners(new ConvexGeometry(points));
    const middle = points.reduce((sum, p) => sum.add(p), new Vector3()).divideScalar(points.length);
    const cut = rest.map((v) => v.clone().sub(middle).applyMatrix4(turn));
    const home = middle.clone().applyMatrix4(turn);
    // Away from the middle, and along with him as he falls towards the lens.
    const v = 3.2 + 5 * next();
    const out = home.clone().normalize().multiplyScalar(v);
    heap.add(cut, rest, home.add(at), {
      fly: [out.x - 0.8, out.y + 0.6, out.z + 3.4], delay: 0, spin: [(next() - 0.5) * 11, (next() - 0.5) * 11, (next() - 0.5) * 11],
    });
  });
  return heap.build();
}

const vertexHead = /* glsl */ `
in vec3 aRest, aHome, aSpin;
in vec4 aFly;
uniform float uSince, uHold, uRise, uShow, uTime, uGone;
uniform vec4 uFrom;
out vec3 vRest, vPlace;
/** Turns v by the angle |w| about w. */
vec3 whirl(vec3 v, vec3 w) {
  float a = length(w);
  if (a < 1e-5) return v;
  vec3 k = w / a;
  return v * cos(a) + cross(k, v) * sin(a) + k * dot(k, v) * (1.0 - cos(a));
}
`;
const vertexPlace = /* glsl */ `
#ifdef DRIFT
vec3 swing = aSpin * uTime;
#else
float age = max(uSince - aFly.w, 0.0);
vec3 swing = aSpin * age;
#endif
vec3 objectNormal = whirl(normal, swing);
`;
const vertexBody = /* glsl */ `
#ifdef DRIFT
/* Chips hang in a box of air around the lens and stay in the world while the camera moves. */
vec3 there = mod(aHome + aFly.xyz * uTime - cameraPosition, 9.0) - 4.5;
float near = length(there);
float grow = uShow * smoothstep(4.4, 3.4, near) * smoothstep(1.0, 1.7, near);
there += cameraPosition;
#else
float grow = uSince < 0.0 ? uHold : 1.0 - smoothstep(uGone, uGone + 0.9, age);
vec3 there = aHome + aFly.xyz * (1.0 - exp(-0.35 * age)) / 0.35 - vec3(0.0, ${(GRAVITY / 2).toFixed(2)} * age * age + uRise, 0.0);
grow *= uFrom.w;
there = uFrom.xyz + there * uFrom.w;
#endif
vec3 transformed = whirl(position, swing) * grow + there;
vRest = aRest;
vPlace = transformed;
`;
const fragmentHead = /* glsl */ `
in vec3 vRest, vPlace;
uniform sampler2D uRock, uRockRelief;
uniform vec3 uLampAt, uLamp;
uniform float uLampReach, uHeat;
`;
const fragmentBody = /* glsl */ `
#include <normal_fragment_maps>
{
  vec3 q = vRest * 0.5, qx = dFdx(q), qy = dFdy(q);
  vec3 face = normalize(cross(qx, qy) + 1e-9), side = abs(face);
  vec2 at, dx, dy;
  if (side.y > side.x && side.y > side.z) { at = q.xz; dx = qx.xz; dy = qy.xz; }
  else if (side.x > side.z) { at = q.zy; dx = qx.zy; dy = qy.zy; }
  else { at = q.xy; dx = qx.xy; dy = qy.xy; }
  vec3 rock = textureGrad(uRock, at, dx, dy).rgb, relief = textureGrad(uRockRelief, at, dx, dy).rgb;
  float light = dot(rock, vec3(0.2126, 0.7152, 0.0722));
  diffuseColor.rgb = mix(rock, light * vec3(0.86, 0.92, 1.0), 0.35) * mix(0.55, 1.15, relief.b);
  /* Lean the flat face along the screen by the slope of the rock. */
  vec2 slope = (relief.rg * 2.0 - 1.0) * 1.1;
  vec3 px = dFdx(-vViewPosition), py = dFdy(-vViewPosition);
  normal = normalize(normal + normalize(px) * slope.x * 0.8 + normalize(py) * slope.y * 0.8);
#ifdef CAP
  /* The top of the keycap: worn moss-dark rim and a gilt chevron. */
  if (vRest.y > ${(DOOMED.height / 2 - 0.004).toFixed(3)}) {
    vec2 c = vec2(abs(vRest.x), vRest.z);
    vec2 a = vec2(0.0, -0.36), b = vec2(0.4, 0.2), ab = b - a;
    float line = length(c - a - ab * clamp(dot(c - a, ab) / dot(ab, ab), 0.0, 1.0)) - 0.085;
    float gilt = smoothstep(0.012, -0.012, line);
    diffuseColor.rgb = mix(diffuseColor.rgb * (1.0 - 0.45 * smoothstep(0.07, 0.0, abs(line))), vec3(0.95, 0.52, 0.15) * (0.6 + light), gilt);
    totalEmissiveRadiance += vec3(0.6, 0.27, 0.06) * gilt * 0.16;
    roughnessFactor = mix(roughnessFactor, 0.4, gilt);
  }
#endif
  vec3 lamp = vPlace - uLampAt;
  totalEmissiveRadiance += diffuseColor.rgb * uLamp * 0.6 / (1.0 + dot(lamp, lamp) / (uLampReach * uLampReach));
  totalEmissiveRadiance += ${GOLD_GLSL} * uHeat * (0.12 + 1.6 * smoothstep(0.62, 0.3, relief.b));
}
`;

export interface Rock {
  uRock: { value: Texture };
  uRockRelief: { value: Texture };
}

/** Kind of heap: thrown by a blow, thrown but first standing as a whole keycap, or drifting past the lens. */
export type HeapKind = "thrown" | "cap" | "drift";

export function createShards(geometry: BufferGeometry, kind: HeapKind, tones: Tones, rock: Rock) {
  const uniforms = {
    uSince: { value: -1 }, uHold: { value: 0 }, uRise: { value: 0 }, uShow: { value: 0 }, uHeat: { value: 0 },
    /** Seconds until the stones shrink away. */
    uGone: { value: 2.4 },
    /** Place and scale of a burst that can land anywhere. */
    uFrom: { value: new Vector4(0, 0, 0, 1) },
    uTime: tones.uTime, uLampAt: tones.uLampAt, uLamp: tones.uLamp, uLampReach: tones.uLampReach, ...rock,
  };
  const material = new MeshStandardMaterial({ roughness: 0.94 });
  material.defines = { ...material.defines, ...(kind === "cap" ? { CAP: "" } : kind === "drift" ? { DRIFT: "" } : {}) };
  material.onBeforeCompile = (shader) => {
    Object.assign(shader.uniforms, uniforms);
    shader.vertexShader = vertexHead + shader.vertexShader.replace("#include <beginnormal_vertex>", vertexPlace).replace("#include <begin_vertex>", vertexBody);
    shader.fragmentShader = fragmentHead + shader.fragmentShader.replace("#include <normal_fragment_maps>", fragmentBody);
  };
  const mesh = new Mesh(geometry, material);
  mesh.frustumCulled = false;
  return {
    mesh,
    uniforms,
    dispose() {
      geometry.dispose();
      material.dispose();
    },
  };
}

/** Loose chips spread through the box of air round the lens. */
export function driftingChips(count: number): Chip[] {
  const next = random(5);
  return Array.from({ length: count }, () => {
    const s = 0.012 + 0.05 * next() ** 2.5;
    return {
      home: [next() * 9, next() * 9, next() * 9], fly: [0.25 + 0.2 * next(), (next() - 0.5) * 0.12, 0.1 * next()],
      size: [s, s * 0.7, s * 0.9], delay: 0, spin: [(next() - 0.5) * 1.6, (next() - 0.5) * 1.6, (next() - 0.5) * 1.6],
    };
  });
}
