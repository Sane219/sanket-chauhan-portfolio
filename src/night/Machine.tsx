import { Canvas, useFrame, useThree } from "@react-three/fiber";
import { Bloom, EffectComposer, SMAA, ToneMapping } from "@react-three/postprocessing";
import { BlendFunction, Effect, ToneMappingMode } from "postprocessing";
import { useEffect, useMemo, useRef } from "react";
import {
  AgXToneMapping,
  BackSide,
  BoxGeometry,
  Color,
  DynamicDrawUsage,
  Euler,
  FogExp2,
  Group,
  HalfFloatType,
  InstancedBufferAttribute,
  InstancedBufferGeometry,
  Mesh,
  MeshBasicMaterial,
  MeshStandardMaterial,
  PMREMGenerator,
  PerspectiveCamera,
  Plane,
  PlaneGeometry,
  Raycaster,
  Scene,
  ShaderMaterial,
  SphereGeometry,
  Uniform,
  Vector2,
  Vector3,
  type WebGLRenderer,
} from "three";
import { RoundedBoxGeometry } from "three/examples/jsm/geometries/RoundedBoxGeometry.js";
import { createFormations, SECTORS, type Formation } from "./formations";
import type { NightWorld } from "./world";

const AMBER = new Color("#ff8a1e");
/** Seconds for a whole rebuild, and the share of it that separates the first plate from the last. */
export const REBUILD = 1.25;
const STAGGER = 0.42;

const PLATE_HEAD = /* glsl */ `
attribute vec4 aFrom, aTo, aFromTurn, aToTurn;
attribute vec3 aFromSize, aToSize;
attribute vec4 aLot;
uniform float uP, uTime, uFlip, uPick, uSectors;
uniform vec3 uTouch, uSweep;
varying float vHeat, vSeed;
varying vec3 vPlate;
vec3 spun(vec3 v, vec4 q) { return v + 2.0 * cross(q.xyz, cross(q.xyz, v) + q.w * v); }
vec2 swung(vec2 v, float a) { float c = cos(a), s = sin(a); return vec2(c * v.x - s * v.y, s * v.x + c * v.y); }
vec3 gCentre; vec4 gTurn; vec3 gSize; float gSwing;
void place() {
  float late = 0.75 * clamp(dot(aTo.xyz, uSweep) * 0.2 + 0.5, 0.0, 1.0) + 0.25 * aLot.x;
  float t = clamp((uP - late * ${STAGGER}) / (1.0 - ${STAGGER}), 0.0, 1.0);
  /* Fast out, then a hard stop with a hair of overshoot, like a latch. */
  float e = 1.0 - pow(1.0 - t, 4.0);
  e += sin(t * 3.14159) * 0.05 * t;
  vec4 to = aToTurn * (dot(aFromTurn, aToTurn) < 0.0 ? -1.0 : 1.0);
  gTurn = normalize(mix(aFromTurn, to, e));
  /* Plates travel in a few dozen blocks: each block bows out along its own arc. */
  float block = floor(aLot.y * 26.0);
  float a = block * 2.399963;
  vec3 bow = vec3(cos(a), sin(a * 1.7) * 0.7, 0.55 + 0.5 * sin(a * 3.1)) * (0.9 + 0.7 * fract(block * 0.618));
  float air = sin(3.14159 * smoothstep(0.0, 1.0, t));
  gCentre = mix(aFrom.xyz, aTo.xyz, e) + bow * air * uFlip;
  float roll = air * (aLot.z - 0.5) * 5.0 * uFlip;
  gTurn = normalize(vec4(gTurn.xyz + gTurn.w * vec3(0.0, sin(roll * 0.5), 0.0), gTurn.w * cos(roll * 0.5)));
  gSize = mix(aFromSize, aToSize, e);
  gSwing = aLot.w * uTime * 6.28318;
  vHeat = mix(aFrom.w, aTo.w, smoothstep(0.75, 1.0, t)) + air * 0.22 * step(0.82, aLot.z) * uFlip;
  if (uPick >= 0.0) {
    float sector = floor(fract(atan(aTo.y, aTo.x) / 6.28318) * uSectors);
    float mine = 1.0 - step(0.5, abs(sector - uPick));
    float far = length(aTo.xy);
    gCentre.z += mine * 0.32 * step(0.8, far);
    vHeat += mine * 0.55 * step(1.3, far) * step(far, 1.6);
  }
}
`;

function createPlateMaterial(uniforms: Record<string, Uniform>) {
  const material = new MeshStandardMaterial({ color: "#4b4f55", metalness: 0.88, roughness: 0.42 });
  material.onBeforeCompile = (shader) => {
    Object.assign(shader.uniforms, uniforms);
    shader.vertexShader = PLATE_HEAD + shader.vertexShader
      .replace("#include <beginnormal_vertex>", "place();\nvec3 objectNormal = spun(normal / max(gSize, vec3(0.02)), gTurn);\nobjectNormal.xy = swung(objectNormal.xy, gSwing);\nobjectNormal = normalize(objectNormal);")
      .replace("#include <begin_vertex>", `
        vPlate = position; vSeed = aLot.z;
        vec3 transformed = spun(position * gSize, gTurn) + gCentre;
        transformed.xy = swung(transformed.xy, gSwing);
        vec3 gap = transformed - uTouch;
        float near = exp(-dot(gap.xy, gap.xy) * 5.5);
        transformed += (objectNormal * 0.16 + vec3(gap.xy * 0.18, 0.0)) * near;
        vHeat += near * 0.1;`);
    shader.fragmentShader = `
      uniform vec3 uAmber;
      uniform float uBurn;
      varying float vHeat, vSeed;
      varying vec3 vPlate;
      ${shader.fragmentShader}`
      .replace("#include <color_fragment>", `
        vec2 rim = abs(vPlate.xy) * 2.0;
        float worn = smoothstep(0.8, 0.98, max(rim.x, rim.y));
        diffuseColor.rgb *= 0.55 + 0.6 * vSeed;
        diffuseColor.rgb = mix(diffuseColor.rgb, vec3(0.62, 0.6, 0.57), worn * 0.45);`)
      .replace("#include <roughnessmap_fragment>", `
        float brushed = fract(sin(dot(floor(vPlate.xy * vec2(9.0, 90.0)) + vSeed * 50.0, vec2(12.9898, 78.233))) * 43758.5453);
        float roughnessFactor = clamp(roughness + (vSeed - 0.5) * 0.3 + (brushed - 0.5) * 0.14 - worn * 0.12, 0.12, 1.0);`)
      .replace("#include <emissivemap_fragment>", "totalEmissiveRadiance += uAmber * vHeat * vHeat * 5.0 * uBurn;");
  };
  return material;
}

/** Soft boxes and one warm lamp. Metal is only as good as what it reflects. */
function createStudio(gl: WebGLRenderer) {
  const scene = new Scene();
  const parts: { dispose: () => void }[] = [];
  const box = new BoxGeometry();
  parts.push(box);
  const panel = (at: [number, number, number], size: [number, number, number], color: string, power: number) => {
    const paint = new MeshBasicMaterial({ color: new Color(color).multiplyScalar(power) });
    const mesh = new Mesh(box, paint);
    mesh.position.set(...at);
    mesh.scale.set(...size);
    mesh.lookAt(0, 0, 0);
    parts.push(paint);
    scene.add(mesh);
  };
  const dome = new SphereGeometry(20);
  const dark = new MeshBasicMaterial({ color: "#05070b", side: BackSide });
  scene.add(new Mesh(dome, dark));
  parts.push(dome, dark);
  panel([-9, 5, 3], [1.2, 9, 0.1], "#c3dcf2", 4);
  panel([-7, 1, -8], [3, 6, 0.1], "#93b4cf", 2.6);
  panel([9, 3, 5], [2.4, 4, 0.1], "#ffb878", 4.4);
  panel([2, 10, -2], [9, 0.8, 0.1], "#dfe9f5", 4);
  panel([0, -8, 4], [12, 1, 0.1], "#1d2a3a", 2);
  const maker = new PMREMGenerator(gl);
  const target = maker.fromScene(scene, 0.03);
  maker.dispose();
  for (const p of parts) p.dispose();
  return target;
}

/** Rain, a wet floor that catches the light, and a city far behind. */
const RAIN_VERT = /* glsl */ `
attribute vec4 aDrop;
uniform float uTime;
varying float vFade;
varying vec2 vAt;
void main() {
  float fall = fract(aDrop.y - uTime * (0.75 + 0.5 * aDrop.w));
  vec3 at = vec3((aDrop.x - 0.5) * 17.0 + fall * 0.5, fall * 11.0 - 4.0, (aDrop.z - 0.5) * 11.0 - 0.5);
  vec4 view = viewMatrix * vec4(at, 1.0);
  view.xy += position.xy * vec2(0.0075, 0.3 + 0.24 * aDrop.w);
  vAt = position.xy;
  vFade = 0.25 + 0.75 * smoothstep(4.0, 0.0, length(at.xz - vec2(2.0, 0.0)));
  gl_Position = projectionMatrix * view;
}`;
const RAIN_FRAG = /* glsl */ `
varying float vFade;
varying vec2 vAt;
void main() {
  float a = (1.0 - abs(vAt.x)) * smoothstep(-1.0, 0.6, vAt.y) * smoothstep(1.0, 0.85, vAt.y);
  gl_FragColor = vec4(vec3(0.42, 0.55, 0.7) * a * vFade * 0.34, 1.0);
}`;

const BACK_VERT = /* glsl */ `
varying vec2 vUv;
void main() { vUv = position.xy * 0.5 + 0.5; gl_Position = vec4(position.xy, 0.9999, 1.0); }`;
const BACK_FRAG = /* glsl */ `
varying vec2 vUv;
uniform float uTime, uAspect, uFlare;
uniform vec2 uLean;
float hash(vec2 p) { return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453); }
float noise(vec2 p) {
  vec2 i = floor(p), f = fract(p); f = f * f * (3.0 - 2.0 * f);
  return mix(mix(hash(i), hash(i + vec2(1, 0)), f.x), mix(hash(i + vec2(0, 1)), hash(i + vec2(1, 1)), f.x), f.y);
}
float fog(vec2 p) { return noise(p) * 0.5 + noise(p * 2.1 + 7.0) * 0.28 + noise(p * 4.3 + 3.0) * 0.14 + noise(p * 9.1) * 0.08; }
void main() {
  vec2 p = vec2((vUv.x - 0.5) * uAspect, vUv.y - 0.5) + uLean;
  float mist = fog(p * 1.7 + vec2(uTime * 0.018, -uTime * 0.007));
  vec3 c = mix(vec3(0.0032, 0.0048, 0.0085), vec3(0.018, 0.028, 0.045), smoothstep(0.55, -0.2, p.y) * (0.35 + 0.9 * mist));
  /* Three rows of towers in wet air. The far rows are paler, and a street glow rises behind each. */
  for (int row = 0; row < 3; row++) {
    float k = float(row);
    float x = p.x + uLean.x * k * 1.6 + k * 3.7;
    float lots = 11.0 - k * 3.0;
    float lot = floor(x * lots);
    float across = fract(x * lots);
    float tall = -0.13 - k * 0.1 + 0.3 * pow(hash(vec2(lot, k * 9.0)), 2.2) - 0.05 * step(0.62, abs(across - 0.5) * 2.0) * hash(vec2(lot, 4.0));
    float soft = 0.004 + 0.003 * k;
    float tower = smoothstep(soft, -soft, p.y - tall) * smoothstep(0.0, 0.03, across) * smoothstep(1.0, 0.97, across);
    vec3 wall = mix(vec3(0.014, 0.021, 0.034), vec3(0.0035, 0.005, 0.008), k * 0.5) * (0.7 + 0.8 * mist);
    c += vec3(1.0, 0.46, 0.15) * 0.018 * exp(-abs(p.y + 0.26 + k * 0.06) * 9.0) * (0.4 + mist);
    c = mix(c, wall, tower);
    vec2 grid = vec2(across * (7.0 - k), p.y * (95.0 - 18.0 * k));
    vec2 pane = floor(grid);
    vec2 in01 = abs(fract(grid) - 0.5);
    float lit = step(0.86, hash(pane + lot * 17.0 + k * 5.0)) * step(0.3, hash(vec2(lot, pane.y * 0.13)));
    float glass = smoothstep(0.42, 0.2, in01.x) * smoothstep(0.42, 0.16, in01.y);
    vec3 lamp = hash(pane + lot) > 0.3 ? vec3(1.0, 0.56, 0.22) : vec3(0.5, 0.74, 1.0);
    c += lamp * lit * glass * tower * (0.05 + 0.09 * hash(pane + 2.0)) * (0.6 - 0.16 * k) * smoothstep(-0.52, -0.2, p.y);
  }
  /* A searchlight climbs behind the machine when a message goes out. */
  float beam = exp(-pow(abs(p.x - 0.36 - (p.y + 0.5) * 0.05) / (0.05 + (p.y + 0.5) * 0.16), 2.0));
  c += vec3(1.0, 0.56, 0.2) * beam * (0.012 + 0.4 * uFlare) * (0.5 + mist);
  gl_FragColor = vec4(c, 1.0);
}`;

const FILM = /* glsl */ `
uniform float clock;
float speck(vec2 p) { return fract(sin(dot(p, vec2(12.9898, 78.233))) * 43758.5453); }
void mainImage(const in vec4 inputColor, const in vec2 uv, out vec4 outputColor) {
  vec3 c = pow(clamp(inputColor.rgb, 0.0, 1.0), vec3(0.4545));
  c = pow(mix(c, c * c * (3.0 - 2.0 * c), 0.55), vec3(2.2));
  float grey = dot(c, vec3(0.2126, 0.7152, 0.0722));
  c = max(mix(vec3(grey), c, 1.32), 0.0);
  c *= 1.0 - 0.5 * smoothstep(0.3, 0.95, length((uv - vec2(0.56, 0.5)) * vec2(1.0, 0.9)));
  float grain = speck(floor(gl_FragCoord.xy) + clock) - 0.5;
  outputColor = vec4(max(c + c * grain * 0.13 + grain * 0.0022, 0.0), 1.0);
}`;
class Film extends Effect {
  private readonly clock = new Uniform(0);
  constructor() {
    super("Film", FILM, { blendFunction: BlendFunction.SET });
    this.uniforms.set("clock", this.clock);
  }
  roll(seconds: number) {
    this.clock.value = (Math.floor(seconds * 24) % 97) * 1.37;
  }
}

/** How the machine stands in each formation: turn, then size, then height. */
const POSE: Record<string, { turn: [number, number]; scale: number; y: number }> = {
  intro: { turn: [0.02, -0.42], scale: 1.06, y: -0.12 },
  experience: { turn: [0.42, -0.5], scale: 0.94, y: -0.2 },
  skills: { turn: [-0.08, -0.5], scale: 0.76, y: 0 },
  "projects:0": { turn: [0.38, -0.6], scale: 0.74, y: 0 },
  "projects:1": { turn: [0.3, -0.5], scale: 0.84, y: -0.05 },
  "projects:2": { turn: [0.12, -0.4], scale: 0.92, y: 0 },
  "projects:3": { turn: [0.24, -0.3], scale: 0.95, y: 0 },
  contact: { turn: [0.02, -0.34], scale: 0.78, y: 0.05 },
};

function Rig({ world }: { world: NightWorld }) {
  const gl = useThree((s) => s.gl);
  const scene = useThree((s) => s.scene);
  const holder = useRef<Group>(null);

  const machine = useMemo(() => {
    const count = world.tier === "full" ? 3000 : 1300;
    const formation = createFormations(count);
    const cube = new RoundedBoxGeometry(1, 1, 1, 1, 0.09);
    const shape = new InstancedBufferGeometry();
    shape.index = cube.index;
    shape.setAttribute("position", cube.getAttribute("position"));
    shape.setAttribute("normal", cube.getAttribute("normal"));
    const attribute = (name: string, items: number) => {
      const a = new InstancedBufferAttribute(new Float32Array(count * items), items);
      a.setUsage(DynamicDrawUsage);
      shape.setAttribute(name, a);
      return a;
    };
    const from = { place: attribute("aFrom", 4), turn: attribute("aFromTurn", 4), size: attribute("aFromSize", 3) };
    const to = { place: attribute("aTo", 4), turn: attribute("aToTurn", 4), size: attribute("aToSize", 3) };
    const lot = attribute("aLot", 4);
    for (let i = 0; i < count; i++) lot.setXYZW(i, (i * 0.7548777) % 1, i / count, (i * 0.5698403) % 1, 0);
    shape.instanceCount = count;

    const uniforms = {
      uP: new Uniform(1),
      uTime: new Uniform(0),
      uFlip: new Uniform(1),
      uPick: new Uniform(-1),
      uSectors: new Uniform(SECTORS),
      uTouch: new Uniform(new Vector3(99, 99, 0)),
      uSweep: new Uniform(new Vector3(0, 1, 0)),
      uAmber: new Uniform(AMBER),
      uBurn: new Uniform(1),
    };
    const paint = createPlateMaterial(uniforms);
    const body = new Mesh(shape, paint);
    body.frustumCulled = false;
    const copy = (target: typeof to, f: Formation) => {
      (target.place.array as Float32Array).set(f.place);
      (target.turn.array as Float32Array).set(f.turn);
      (target.size.array as Float32Array).set(f.size);
      for (const a of Object.values(target)) a.needsUpdate = true;
    };
    return {
      count, uniforms, body,
      now: "",
      show(name: string) {
        const next = formation(name);
        // The first shape assembles out of the dark, wide apart.
        const before = this.now ? formation(this.now) : next;
        copy(from, before);
        if (!this.now) {
          const a = from.place.array as Float32Array;
          for (let i = 0; i < count; i++) {
            a[i * 4] *= 3.2;
            a[i * 4 + 1] = a[i * 4 + 1] * 2.6 - 1;
            a[i * 4 + 2] = a[i * 4 + 2] * 3 - 4;
            a[i * 4 + 3] = 0;
          }
        }
        copy(to, next);
        for (let i = 0; i < count; i++) lot.setW(i, next.spin[i]);
        lot.needsUpdate = true;
        this.now = name;
      },
      dispose() {
        cube.dispose();
        shape.dispose();
        paint.dispose();
      },
    };
  }, [world]);

  const setting = useMemo(() => {
    const quad = new PlaneGeometry(2, 2);
    const back = new ShaderMaterial({
      vertexShader: BACK_VERT,
      fragmentShader: BACK_FRAG,
      depthWrite: false,
      depthTest: false,
      uniforms: { uTime: { value: 0 }, uAspect: { value: 1 }, uFlare: { value: 0 }, uLean: { value: new Vector2() } },
    });
    const wall = new Mesh(quad, back);
    wall.renderOrder = -10;
    const drops = world.tier === "full" ? 620 : 200;
    const dropShape = new InstancedBufferGeometry();
    dropShape.index = quad.index;
    dropShape.setAttribute("position", quad.getAttribute("position"));
    dropShape.setAttribute("aDrop", new InstancedBufferAttribute(Float32Array.from({ length: drops * 4 }, (_, i) => (i * 0.618034 + Math.sin(i * 12.9898) * 43758.5453) % 1).map(Math.abs), 4));
    dropShape.instanceCount = drops;
    const dropPaint = new ShaderMaterial({ vertexShader: RAIN_VERT, fragmentShader: RAIN_FRAG, uniforms: { uTime: { value: 0 } }, transparent: true, depthWrite: false, blending: 2 });
    const rain = new Mesh(dropShape, dropPaint);
    wall.frustumCulled = rain.frustumCulled = false;
    rain.visible = world.moving;
    return { wall, rain, back, dropPaint, dispose: () => [quad, back, dropShape, dropPaint].forEach((r) => r.dispose()) };
  }, [world]);

  useEffect(() => {
    const studio = createStudio(gl);
    const fog = new FogExp2(0x070a10, 0.045);
    scene.environment = studio.texture;
    scene.environmentIntensity = 0.9;
    scene.fog = fog;
    return () => {
      scene.environment = null;
      scene.fog = null;
      studio.dispose();
    };
  }, [gl, scene]);
  useEffect(() => () => machine.dispose(), [machine]);
  useEffect(() => () => setting.dispose(), [setting]);

  const hand = useMemo(() => ({ ray: new Raycaster(), wall: new Plane(), hit: new Vector3(), aim: new Vector3(), lean: new Vector2(), turn: new Euler(), burn: 1 }), []);

  useFrame((state, delta) => {
    const group = holder.current;
    if (!group) return;
    const dt = Math.min(delta, 0.05);
    const time = state.clock.elapsedTime;
    const { uniforms } = machine;
    if (world.formation !== machine.now && uniforms.uP.value >= 0.999) {
      // Rebuilds never queue: when one lands, the next goes straight to where the visitor is now.
      machine.show(world.formation);
      uniforms.uP.value = world.moving ? 0 : 1;
      uniforms.uTime.value = 0;
      const turn = time * 1.7;
      uniforms.uSweep.value.set(Math.cos(turn), Math.sin(turn), 0.2).normalize();
    }
    uniforms.uP.value = Math.min(uniforms.uP.value + dt / REBUILD, 1);
    if (world.moving) uniforms.uTime.value += dt;
    uniforms.uPick.value = machine.now === "skills" ? world.skill : -1;

    const ease = 1 - Math.exp(-4.5 * dt);
    hand.lean.lerp(world.moving ? state.pointer : hand.lean, ease);
    const pose = POSE[machine.now];
    const camera = state.camera as PerspectiveCamera;
    const wide = state.viewport.aspect;
    const side = world.beside ? Math.min(wide * 1.3, 2.2) : 0;
    const fit = world.beside ? 1 : Math.min(wide * 0.95, 0.8);
    group.position.x += (side - group.position.x) * ease;
    group.position.y += (pose.y + (world.beside ? 0 : 0.95) - group.position.y) * ease;
    const scale = group.scale.x + (pose.scale * fit - group.scale.x) * ease;
    group.scale.setScalar(scale);
    const drift = world.moving ? Math.sin(time * 0.32) * 0.1 : 0;
    hand.turn.set(pose.turn[0] - hand.lean.y * 0.12, pose.turn[1] + hand.lean.x * 0.3 + drift, 0);
    group.rotation.x += (hand.turn.x - group.rotation.x) * ease;
    group.rotation.y += (hand.turn.y - group.rotation.y) * ease;
    camera.position.set(hand.lean.x * 0.2, 0.25 + hand.lean.y * 0.1, 7.4);
    camera.lookAt(0, 0, 0);

    // Plates lift under the pointer.
    hand.ray.setFromCamera(state.pointer, camera);
    hand.wall.setFromNormalAndCoplanarPoint(camera.getWorldDirection(hand.aim), group.position);
    const touched = world.moving && world.beside && hand.ray.ray.intersectPlane(hand.wall, hand.hit);
    if (touched) uniforms.uTouch.value.lerp(group.worldToLocal(hand.hit), 1 - Math.exp(-9 * dt));
    else uniforms.uTouch.value.set(99, 99, 0);

    world.flare = Math.max(world.flare - dt * 0.28, 0);
    const breath = world.moving ? 0.92 + 0.08 * Math.sin(time * 1.6) : 1;
    hand.burn += ((machine.now === "contact" ? 0.7 : 1) * breath + world.flare * 3.2 - hand.burn) * ease;
    uniforms.uBurn.value = hand.burn;
    setting.back.uniforms.uTime.value = setting.dropPaint.uniforms.uTime.value = world.moving ? time : 3;
    setting.back.uniforms.uAspect.value = wide;
    setting.back.uniforms.uFlare.value = world.flare;
    setting.back.uniforms.uLean.value.copy(hand.lean).multiplyScalar(0.012);
  });

  return (
    <>
      <primitive object={setting.wall} />
      <primitive object={setting.rain} />
      <group ref={holder}>
        <primitive object={machine.body} />
      </group>
      <directionalLight position={[-6, 5, -3]} intensity={3} color="#b4d0ee" />
      <directionalLight position={[6, 3.5, 5]} intensity={1.5} color="#ffc68e" />
      <pointLight position={[2.2, -2.6, 2.4]} intensity={9} distance={9} color="#ff8a1e" />
    </>
  );
}

function Lens() {
  const film = useMemo(() => new Film(), []);
  useEffect(() => () => film.dispose(), [film]);
  useFrame(({ clock }) => film.roll(clock.elapsedTime));
  return (
    <EffectComposer multisampling={0} frameBufferType={HalfFloatType}>
      <Bloom mipmapBlur luminanceThreshold={1} luminanceSmoothing={0.5} intensity={0.75} radius={0.78} />
      <ToneMapping mode={ToneMappingMode.AGX} />
      <primitive object={film} dispose={null} />
      <SMAA />
    </EffectComposer>
  );
}

/** Tells the page the first frame is on screen. */
function Ready({ onReady }: { onReady: () => void }) {
  const told = useRef(0);
  useFrame(() => {
    if (++told.current === 3) onReady();
  });
  return null;
}

export default function Machine({ world, onReady, onLost }: { world: NightWorld; onReady: () => void; onLost: () => void }) {
  return (
    <Canvas
      eventSource={document.documentElement}
      eventPrefix="client"
      dpr={world.tier === "full" ? [1, 1.5] : [1, 1.25]}
      camera={{ fov: 36, near: 0.1, far: 60, position: [0, 0.25, 7.4] }}
      gl={{ antialias: world.tier === "lite", powerPreference: "high-performance", toneMapping: AgXToneMapping }}
      onCreated={({ gl }) =>
        gl.domElement.addEventListener("webglcontextlost", (e) => {
          e.preventDefault();
          onLost();
        })
      }
    >
      <Rig world={world} />
      <Ready onReady={onReady} />
      {world.tier === "full" && <Lens />}
    </Canvas>
  );
}
