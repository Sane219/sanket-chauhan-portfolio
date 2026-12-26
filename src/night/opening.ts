import {
  AdditiveBlending, BufferAttribute, BufferGeometry, CircleGeometry, Color, ConeGeometry, DoubleSide, Group, LineSegments, MathUtils, Matrix4, Mesh, PerspectiveCamera, Quaternion,
  ShaderMaterial, Vector3, type Material,
} from "three";
import { createRibbons, type Trace } from "./copper";
import type { Batch } from "./build";
import { startPose, up } from "./journey";
import layout from "./layout.json";
import type { Letter } from "./world";

const [sx, sy] = layout.supply;
const near = (x: number, y: number, z: number) => up(sx + x, sy + y, z);
const Y = new Vector3(0, 1, 0);
const X = new Vector3(1, 0, 0);
const ONE = new Vector3(1, 1, 1);
const turnTo = (degrees: number, about = Y) => new Quaternion().setFromAxisAngle(about, MathUtils.degToRad(degrees));

/** Seconds from the first dark frame until everything stands and the current runs. */
export const OPENING = 3.5;
const FALL = 0.34;
/** The fuse closes the circuit, and that wakes the current. */
const CLOSED = 2.36;

export interface Seat {
  part: string;
  home: Matrix4;
  at: Vector3;
  turn: Quaternion;
  /** Where it hangs before it falls, measured from its place. */
  hang: Vector3;
  /** How it leans while it hangs. */
  lean: Quaternion;
  /** The second it lands. 0 means it was always there. */
  land: number;
  /** 0..1. Heavy parts throw more sparks and shake the camera. */
  heft: number;
}
const seat = (part: string, at: Vector3, turn: Quaternion, hang: [number, number, number] = [0, 0, 0], land = 0, heft = 0, lean = 0): Seat => ({
  part, at, turn, land, heft,
  hang: up(...hang),
  lean: new Quaternion().setFromAxisAngle(new Vector3(Math.sin(land * 9), Math.cos(land * 5), Math.sin(land * 23)).normalize(), lean),
  home: new Matrix4().compose(at, turn, ONE),
});

/** The coil is wound lying down and stands on its rim, facing the flight. */
const ON_RIM = new Quaternion().setFromAxisAngle(new Vector3(0, 0, 1), Math.PI / 2);
const COIL = 2.75;
/** The bars run from the foot of the coil towards the first camera and out under the picture. */
const BARS = { x: 1.5, y: -0.75, turn: -27, gap: 0.86 };

/** Parts of the power supply that only the first room shows. The rest come from layout.json. */
export const EXTRA: Seat[] = [
  seat("coil_cradle", near(0, 0, 0), turnTo(0)),
  ...[-62, 58].map((a, i) => seat("coil_strap", near(0, 0, COIL), turnTo(a, X), [0.9, a / 26, 2.4], 1.78 + i * 0.13, 0.4, 0.5)),
  seat("coil_terminals", near(0, 0, COIL), turnTo(0), [0.6, 0.3, 2.6], 2.04, 0.35, 0.3),
  seat("braid", near(0.42, 0, COIL + 2.95), turnTo(0), [0.6, 0.5, 3], 2.04, 0, 0.1),
  seat("supply_sink", near(-7.3, -6.3, 0), turnTo(0), [-0.6, 0.4, 3.2], 0.98, 0.7, 0.35),
  seat("fuse_clip", near(1.0, -2.95, 0), turnTo(-23)),
  seat("fuse", near(1.0, -2.95, 0.78), turnTo(-23), [1.4, 1.3, 1.5], CLOSED, 0.8, 0.9),
  ...[0, 1, 2].map((i) => seat("busbar", near(BARS.x, BARS.y + (i - 1) * BARS.gap, 0), turnTo(BARS.turn), [0, 0, 0.35 + i * 0.15], 1.28 + i * 0.09, 0.3, 0.12)),
];

/** Big parts of the supply that layout.json places hang too, each a little differently. */
export function hangFromLayout(part: string, x: number, y: number, z: number, degrees: number, i: number): Seat {
  const at = up(x, y, z);
  const turn = turnTo(degrees);
  if (part === "toroid") return seat(part, at, turn.multiply(ON_RIM), [0.5, 0.1, 2.1], 1.62, 1, 0.22);
  const odd = (i * 0.618034 + part.length * 0.37) % 1;
  // Between the camera and the name parts hang low, so the name can always be read.
  const front = 0.92 * (x - sx) - 0.4 * (y - sy) > 0;
  const big = part === "transformer" || part === "bulk";
  return seat(part, at, turn, [(odd - 0.5) * 1.6, ((odd * 7) % 1) - 0.5, big ? 2 + odd * 1.4 : front ? 0.4 + odd * 0.7 : 1.2 + odd * 2.4], (big ? 0.82 : 1.0) + odd * (big ? 0.4 : 0.8), big ? 0.5 : 0.12, 0.3 + odd * 0.7);
}

const FAN = { at: near(-9.6, 6.6, 4.7), turn: turnTo(78), scale: 0.74 };
const LAMP = { at: near(-2.3, -1.7, 4.75), scale: 0.5 };

export interface Beat {
  /** Lamp strength, 0..1, with the stutter of a cold tube. */
  lamp: number;
  /** Current in the copper, 0..1. */
  power: number;
  /** How far along a trace the first current has got. */
  front: number;
  /** Camera answer to the last blow, in radians. */
  kick: number;
  /** Light of the last contact, and where it was. */
  flash: number;
  spot: Vector3;
}

function createSparks(seats: Seat[], scale: number) {
  const place: number[] = [];
  const speed: number[] = [];
  const birth: number[] = [];
  for (const { at, land, heft, part } of seats) {
    const reach = part === "toroid" ? 1.7 : part === "transformer" ? 1.5 : part === "fuse" ? 0.2 : 0.6;
    const foot = part === "fuse" ? 0.78 : part.startsWith("coil") ? at.y + 0.6 : part === "toroid" ? 0.7 : 0.08;
    for (let i = 0; i < heft * scale; i++) {
      const a = Math.random() * Math.PI * 2;
      const push = (1.5 + Math.random() ** 2 * 8) * (0.5 + heft * 0.6);
      const o = [at.x + Math.cos(a) * reach * Math.random(), foot, at.z + Math.sin(a) * reach];
      const v = [Math.cos(a) * push, 1.5 + Math.random() * 6.5 * heft, Math.sin(a) * push];
      const born = land + Math.random() * 0.03;
      const life = 0.22 + Math.random() * 0.55;
      for (const tail of [0, 1]) {
        place.push(...o);
        speed.push(...v);
        birth.push(born, life, tail);
      }
    }
  }
  const shape = new BufferGeometry();
  shape.setAttribute("position", new BufferAttribute(new Float32Array(place), 3));
  shape.setAttribute("aSpeed", new BufferAttribute(new Float32Array(speed), 3));
  shape.setAttribute("aBirth", new BufferAttribute(new Float32Array(birth), 3));
  const paint = new ShaderMaterial({
    uniforms: { uAt: { value: 0 } },
    vertexShader: `attribute vec3 aSpeed, aBirth; uniform float uAt; varying float vHeat;
      void main() {
        float age = uAt - aBirth.x - aBirth.z * 0.028;
        vHeat = (1.0 - age / aBirth.y) * step(0.0, uAt - aBirth.x - 0.028) * step(age, aBirth.y);
        age = max(age, 0.0);
        vec3 p = position + aSpeed * age * (1.0 - age * 0.45);
        p.y = position.y + aSpeed.y * age - 13.0 * age * age;
        p.y = max(p.y, 0.03 + abs(sin(p.y * 2.0)) * 0.25 * step(p.y, 0.0));
        gl_Position = vHeat > 0.0 ? projectionMatrix * viewMatrix * vec4(p, 1.0) : vec4(2.0, 2.0, 2.0, 1.0);
      }`,
    fragmentShader: `varying float vHeat; void main() { gl_FragColor = vec4(mix(vec3(2.4, 0.5, 0.08), vec3(9.0, 5.6, 2.8), vHeat * vHeat) * smoothstep(0.0, 0.35, vHeat), 1.0); }`,
    transparent: true, depthWrite: false, blending: AdditiveBlending,
  });
  const lines = new LineSegments(shape, paint);
  lines.frustumCulled = false;
  return { lines, paint, dispose: () => { shape.dispose(); paint.dispose(); } };
}

/** Light you can see: the shaft under the lamp and the cold glow behind the fan. */
function createGlow() {
  const cone = new ConeGeometry(3.9, 7.2, 48, 1, true).translate(0, -3.6, 0);
  const disc = new CircleGeometry(4.9, 48);
  const paint = (shade: string, color: string) =>
    new ShaderMaterial({
      uniforms: { uLight: { value: 0 }, uColor: { value: new Color(color) } },
      vertexShader: `varying vec3 vAt, vNormalV, vView; void main() { vAt = position; vec4 v = modelViewMatrix * vec4(position, 1.0); vView = normalize(-v.xyz); vNormalV = normalize(normalMatrix * normal); gl_Position = projectionMatrix * v; }`,
      fragmentShader: `uniform float uLight; uniform vec3 uColor; varying vec3 vAt, vNormalV, vView; void main() { ${shade} gl_FragColor = vec4(uColor * uLight * a, 1.0); }`,
      transparent: true, depthWrite: false, blending: AdditiveBlending, side: DoubleSide,
    });
  const shaft = paint("float a = pow(abs(dot(normalize(vNormalV), normalize(vView))), 2.0) * smoothstep(-7.2, -1.0, vAt.y) * smoothstep(0.0, -0.9, vAt.y);", "#ffd9a8");
  const back = paint("float a = smoothstep(4.9, 0.6, length(vAt.xy));", "#5d9fc4");
  const beam = new Mesh(cone, shaft);
  const halo = new Mesh(disc, back);
  return { beam, halo, shaft, back, dispose: () => { cone.dispose(); disc.dispose(); shaft.dispose(); back.dispose(); } };
}

type MakeBatch = (part: string, spots: Matrix4[]) => Batch;

export function createOpening(make: MakeBatch, placed: Seat[], copper: Material, tier: "full" | "lite") {
  const group = new Group();
  const seats = [...EXTRA, ...placed];
  const trash: { dispose: () => void }[] = [];
  const byPart = new Map<string, Seat[]>();
  for (const s of seats) byPart.set(s.part, [...(byPart.get(s.part) ?? []), s]);
  const crowds = [...byPart].map(([part, list]) => {
    const batch = make(part, list.map((s) => s.home));
    group.add(batch.group);
    return { batch, list, still: list.every((s) => s.land === 0) };
  });

  const fanAt = new Matrix4().compose(FAN.at, FAN.turn, ONE.clone().multiplyScalar(FAN.scale));
  // Blender's fan spins on Z, which is up here, so it is tipped to face the room.
  const tip = new Matrix4().makeRotationX(Math.PI / 2);
  fanAt.multiply(tip);
  const rotor = make("fan_rotor", [fanAt]);
  const lampAt = new Matrix4().compose(LAMP.at, turnTo(-20).multiply(turnTo(-9, X)), ONE.clone().multiplyScalar(LAMP.scale));
  group.add(make("fan_frame", [fanAt]).group, make("fan_guard", [fanAt]).group, rotor.group, make("work_lamp", [lampAt]).group);

  const glow = createGlow();
  glow.beam.applyMatrix4(lampAt);
  glow.beam.translateY(0.8);
  glow.halo.position.copy(FAN.at).add(new Vector3(-1.6, 0, 0));
  glow.halo.quaternion.copy(FAN.turn);
  group.add(glow.halo, glow.beam);
  trash.push(glow);

  // The bars carry the current on their upper face.
  const way = MathUtils.degToRad(BARS.turn);
  const lines = [0, 1, 2].map((i): Trace => {
    const [x, y] = [sx + BARS.x, sy + BARS.y + (i - 1) * BARS.gap];
    return { w: 0.17, k: 3, p: [[x + 0.1 * Math.cos(way), y + 0.1 * Math.sin(way)], [x + 7.9 * Math.cos(way), y + 7.9 * Math.sin(way)]] };
  });
  const shape = createRibbons(lines, 0.1207);
  const run = new Mesh(shape, copper);
  run.frustumCulled = false;
  group.add(run);
  trash.push(shape);

  const sparks = createSparks(seats, tier === "full" ? 90 : 40);
  group.add(sparks.lines);
  trash.push(sparks);

  // The letters of the name stand in the room, exactly where the page set them.
  const glyphs = new Map<string, { batch: Batch; count: number }>();
  const setName = (letters: Letter[], width: number, height: number) => {
    const { at, look, fov, shift, lift, name } = startPose(width, height);
    const camera = new PerspectiveCamera(fov, width / height);
    camera.position.copy(at);
    camera.lookAt(look);
    camera.updateMatrixWorld();
    const depth = at.distanceTo(look) * name;
    const tall = 2 * depth * Math.tan(MathUtils.degToRad(fov) / 2);
    const unit = tall / height;
    const groups = new Map<string, Matrix4[]>();
    for (const { char, x, base, em } of letters) {
      const spot = new Vector3((x - width / 2 - shift * width) * unit, (height / 2 - base - lift * height) * unit, -depth).applyMatrix4(camera.matrixWorld);
      const m = new Matrix4().compose(spot, camera.quaternion, new Vector3(em * unit, em * unit, em * unit));
      groups.set(char, [...(groups.get(char) ?? []), m]);
    }
    for (const [char, spots] of groups) {
      let made = glyphs.get(char);
      if (!made) {
        made = { batch: make(`glyph_${char}`, spots), count: spots.length };
        glyphs.set(char, made);
        group.add(made.batch.group);
      }
      spots.forEach((m, i) => made.batch.move(i, m));
      made.batch.touch();
    }
  };

  const m = new Matrix4();
  const q = new Quaternion();
  const none = new Quaternion();
  const v = new Vector3();
  const spin = new Matrix4();
  const beat: Beat = { lamp: 0, power: 0, front: 0, kick: 0, flash: 0, spot: new Vector3() };
  let settled = false;

  /** Everything here follows from the clock alone, so it can be hurried along at any speed. */
  const play = (clock: number, time: number): Beat => {
    const done = clock >= OPENING;
    beat.kick = beat.flash = 0;
    if (!done || !settled) {
      for (const { batch, list, still } of crowds) {
        if (still) continue;
        list.forEach((s, i) => {
          const t = MathUtils.clamp((clock - s.land + FALL) / FALL, 0, 1);
          // It falls the way weight falls: slow at first, fastest at the end, and then it stops.
          const left = 1 - t * t;
          const since = clock - s.land;
          const hop = since > 0 && since < 0.24 ? Math.abs(Math.sin((since * Math.PI) / 0.12)) * Math.exp(-since * 16) * 0.09 * s.heft : 0;
          const float = Math.sin(clock * 1.7 + s.land * 20) * 0.05;
          v.copy(s.at).addScaledVector(s.hang, left);
          v.y += hop + float * left;
          batch.move(i, m.compose(v, q.slerpQuaternions(none, s.lean, left).multiply(s.turn), ONE));
          if (since > 0 && since < 0.7) {
            beat.kick += Math.sin(since * 52) * Math.exp(-since * 10) * s.heft * s.heft * 0.0042;
            const light = Math.exp(-since * 17) * s.heft;
            if (light > beat.flash) {
              beat.flash = light;
              beat.spot.copy(s.at);
            }
          }
        });
        batch.touch();
      }
      settled = done;
    }
    const t = clock - 0.42;
    beat.lamp = t < 0 ? 0 : t < 0.07 ? 0.7 : t < 0.14 ? 0.08 : t < 0.2 ? 0.85 : t < 0.27 ? 0.3 : MathUtils.lerp(0.75, 1, MathUtils.smoothstep(t, 0.27, 0.9));
    beat.power = MathUtils.smoothstep(clock, CLOSED + 0.02, OPENING);
    beat.front = Math.max(clock - CLOSED, 0) * 11;
    sparks.lines.visible = !done;
    sparks.paint.uniforms.uAt.value = clock;
    glow.shaft.uniforms.uLight.value = beat.lamp * 0.1;
    glow.back.uniforms.uLight.value = 0.35 + 0.65 * beat.power;
    rotor.move(0, m.copy(fanAt).multiply(spin.makeRotationY(time * 2.2)));
    rotor.touch();
    return beat;
  };

  return { group, play, setName, dispose: () => trash.forEach((d) => d.dispose()) };
}
export type Opening = ReturnType<typeof createOpening>;
