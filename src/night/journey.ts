import { MathUtils, Vector3 } from "three";
import { curve, spanAt } from "@/scene/track";
import layout from "./layout.json";

/** The three places the flight passes through. Each has its own scale, so each is a scene of its own. */
export type Place = "machine" | "die" | "gate";

interface Key {
  /** Position along the journey. Whole numbers are the rooms, where the camera rests. */
  p: number;
  at: Vector3;
  look: Vector3;
  fov: number;
  /** Degrees the camera leans into a turn. */
  roll?: number;
  /** Speed along the curve is zero here, so text can be read. */
  rest?: boolean;
}
interface Leg {
  place: Place;
  from: number;
  to: number;
  keys: Key[];
}

/** Layout data has Z up; three.js has Y up. */
export const up = (x: number, y: number, z: number) => new Vector3(x, z, -y);
const [cx, cy] = layout.cpu;
const [sx, sy] = layout.supply;

const key = (p: number, at: Vector3, look: Vector3, fov: number, more: Partial<Key> = {}): Key => ({ p, at, look, fov, ...more });

/** The bare chip is 1.9 by 1.1 cm; the die scene draws the same thing 40 units long. */
export const DIE = { w: 1.9, d: 1.1 };
export const DIE_SCALE = 40 / DIE.w;
export const DIE_TOP = 0.402;

export const LEGS: Leg[] = [
  {
    place: "machine",
    from: 0,
    to: 2.66,
    keys: [
      key(0, up(sx + 9.9, sy - 4.4, 5.0), up(sx, sy, 2.7), 32, { rest: true }),
key(0.24, up(sx + 4.2, sy - 0.7, 3.1), up(sx - 2, sy, 2.7), 38, { roll: 5 }),
      // Through the bore, close enough for the wire to pass the lens on every side.
      key(0.36, up(sx, sy, 2.72), up(sx - 8, sy, 2.5), 60),
      key(0.5, up(sx - 6, sy - 0.2, 2.5), up(sx - 16, sy + 1.6, 2.0), 54, { roll: 6 }),
      key(0.68, up(14.9, 1.4, 4.9), up(6, 4.8, 1.4), 42, { roll: 12 }),
      key(0.84, up(12.2, -1.6, 7.4), up(5, 5.6, 1.9), 40, { roll: 5 }),
      key(1, up(9.6, -3.2, 6.6), up(4.5, 5.4, 2.3), 33, { rest: true }),
      key(1.2, up(4.38, -1.6, 2.4), up(4.38, 8, 1.9), 52),
      key(1.42, up(4.38, 9, 1.95), up(4, 18, 2.4), 64),
      key(1.485, up(4.38, 14.1, 2.5), up(1.6, 21, 4.2), 62, { roll: -6 }),
      // Clear of the last slot, banked round in front of the fans in the wall.
      key(1.54, up(3.6, 16.2, 3.5), up(-2.6, 21.6, 5.8), 58, { roll: -13 }),
      key(1.68, up(0.6, 16.9, 4.3), up(-6.4, 12.6, 1.2), 50, { roll: -16 }),
      key(1.84, up(-2.2, 16.6, 4), up(-7.4, 10, 0.8), 40, { roll: -7 }),
      key(2, up(-5.0, 14.9, 3.5), up(-7.5, 7.6, 0.4), 34, { rest: true }),
      key(2.22, up(-3.4, 13.6, 9.5), up(cx, cy, 1.5), 42, { roll: 12 }),
      key(2.4, up(cx - 2.2, cy + 1.2, 7), up(cx, cy, 0.5), 36),
      key(2.54, up(cx - 0.5, cy + 0.12, 3), up(cx, cy, DIE_TOP), 34),
      // Straight down on the chip, which already shows the die drawn below. Both poses frame the same picture.
      key(2.66, up(cx - 0.012, cy, DIE_TOP + 1), up(cx, cy, DIE_TOP), 34),
    ],
  },
  {
    place: "die",
    from: 2.66,
    to: 3.3,
    keys: [
      key(2.66, up(-0.012 * DIE_SCALE, 0, DIE_SCALE), up(0, 0, 0), 34),
      key(2.8, up(-24, 0.4, 7.4), up(-6, 0, 1), 52, { roll: -13 }),
      // This one is moved beside the chosen project every frame.
      key(3, up(-18.6, -1.7, 3.3), up(-12, 3.6, 1.1), 36, { rest: true }),
      key(3.16, up(6, 0, 1.7), up(20, 0, 0.7), 62, { roll: 9 }),
      key(3.3, up(15.6, 0, 0.7), up(16.6, 0, -0.6), 46),
    ],
  },
  {
    place: "gate",
    from: 3.3,
    to: 3.56,
    keys: [
      // In at the cut edge, then level with the gate tops, between the plugs and under the wires.
      key(3.3, up(-22, 0.75, 5.2), up(-6, 0.75, 2.6), 46),
      key(3.43, up(-7, 0.75, 4.15), up(4, 0.75, 3.2), 52, { roll: -6 }),
      key(3.56, up(10, 0.75, 4.15), up(22, 0.75, 3.8), 60),
    ],
  },
  {
    place: "machine",
    from: 3.56,
    to: 4,
    keys: [
      key(3.56, up(-2.2, 1.9, 1.0), up(-8, 2.2, 0.7), 60),
      key(3.68, up(-7.6, 2.2, 0.8), up(-13, 2.2, 0.72), 56),
      // Out through the network port, then round to look back at it.
key(3.785, up(-12.4, 2.2, 0.8), up(-16.4, 2.4, 0.8), 64),
      // Out past the waiting plug, then round to look back at the port.
      key(3.83, up(-13.7, 0.9, 1.5), up(-15.6, 2.4, 0.8), 58, { roll: -12 }),
      key(3.89, up(-16.6, -1.4, 2.7), up(-13.6, 2.4, 0.9), 46, { roll: -8 }),
      key(4, up(-18.2, -3.4, 3.7), up(-13.1, 2.7, 1.35), 34, { rest: true }),
    ],
  },
];

/** How the first room is framed. A tall screen gets a picture of its own: the machine above, the words below. */
export interface StartPose {
  at: Vector3;
  look: Vector3;
  fov: number;
  /** How far the picture slides sideways and up without turning the camera, in frames. */
  shift: number;
  lift: number;
  /** Where the name stands: 1 is beside the coil, less is nearer to the camera. */
  name: number;
  /** Where the work lamp throws its light from. */
  lamp: Vector3;
}
const WIDE: StartPose = { at: up(sx + 9.9, sy - 4.4, 5.0), look: up(sx, sy, 2.7), fov: 32, shift: 0.3, lift: 0.05, name: 1, lamp: up(sx + 3.4, sy - 5.6, 9.6) };
const TALL: StartPose = { at: up(sx + 9.6, sy - 4.4, 4.4), look: up(sx, sy, 2.75), fov: 46, shift: 0, lift: 0.24, name: 0.52, lamp: up(sx + 7.4, sy - 6.4, 9.4) };
export const startPose = (width: number, height: number) => (width < height ? TALL : WIDE);
export function frameStart({ at, look, fov }: StartPose) {
  Object.assign(LEGS[0].keys[0], { at, look, fov });
}

/** Project blocks stand beside the corridor on the chip, on alternate sides. This is where the camera rests for each. */
export const BLOCKS = [-12, -4, 4, 12].map((x, i) => {
  const side = i % 2 ? -1 : 1;
  return { at: new Vector3(x - 6.6, 3.3, side * 1.7), look: new Vector3(x, 1.1, -side * 3.6) };
});
/** Middle of the memory sticks, which stand side by side. */
export const MEMORY_Y = layout.places.find(([part]) => part === "memory")![2] as number;

export interface Pose {
  place: Place;
  at: Vector3;
  look: Vector3;
  fov: number;
  roll: number;
  /** 0..1 while one scale dissolves into the next. */
  veil: number;
}
export const createPose = (): Pose => ({ place: "machine", at: new Vector3(), look: new Vector3(), fov: 32, roll: 0, veil: 0 });

/** The first change of scale is seamless; the others pass through light. */
const SEAMS = LEGS.slice(2).map((leg) => leg.from);

/** Where the camera is at `p`. `project` may be fractional while it travels between two blocks. */
export function sampleJourney(p: number, project: number, out: Pose): Pose {
  const at = MathUtils.clamp(p, 0, 4);
  const leg = LEGS.find((l) => at < l.to) ?? LEGS[LEGS.length - 1];
  const { keys } = leg;
  if (leg.place === "die") {
    const i = Math.min(Math.floor(project), BLOCKS.length - 2);
    keys[2].at.lerpVectors(BLOCKS[i].at, BLOCKS[i + 1].at, project - i);
    keys[2].look.lerpVectors(BLOCKS[i].look, BLOCKS[i + 1].look, project - i);
  }
  const i = spanAt(keys, at);
  for (const axis of ["x", "y", "z"] as const) {
    out.at[axis] = curve(keys, i, at, (k) => k.at[axis]);
    out.look[axis] = curve(keys, i, at, (k) => k.look[axis]);
  }
  out.place = leg.place;
  out.fov = curve(keys, i, at, (k) => k.fov);
  out.roll = curve(keys, i, at, (k) => k.roll ?? 0);
  out.veil = Math.max(...SEAMS.map((s) => 1 - MathUtils.smoothstep(Math.abs(at - s), 0.004, 0.045)));
  return out;
}

/** When the camera first comes near a point of the machine, so each part can lock in just before that. */
export function createArrivals() {
  const steps = 400;
  const pose = createPose();
  const path = Array.from({ length: steps + 1 }, (_, i) => {
    const p = (i / steps) * 2.6;
    sampleJourney(p, 0, pose);
    return { p, at: pose.at.clone(), look: pose.look.clone().sub(pose.at).normalize() };
  });
  const gap = new Vector3();
  return (point: Vector3) => {
    let first = 2.6;
    for (const { p, at, look } of path) {
      const far = gap.copy(point).sub(at).length();
      if (far < 6 || (far < 19 && gap.dot(look) / far > 0.7)) {
        first = p;
        break;
      }
    }
    return first;
  };
}
