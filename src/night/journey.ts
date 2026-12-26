import { MathUtils, Vector3 } from "three";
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
      key(0, up(sx + 8.6, sy - 3.4, 4.3), up(sx, sy, 2.5), 32, { rest: true }),
      key(0.24, up(sx + 4.4, sy - 0.5, 3.0), up(sx - 2, sy, 2.7), 40),
      key(0.36, up(sx, sy, 2.72), up(sx - 8, sy, 2.5), 52),
      key(0.5, up(sx - 6, sy, 2.7), up(sx - 16, sy + 1.4, 2.0), 50, { roll: 4 }),
      key(0.68, up(14.6, 2.2, 4.8), up(6, 4.5, 1.2), 44, { roll: 7 }),
      key(1, up(8.6, -3.1, 4.6), up(4.35, 5.4, 1.8), 34, { rest: true }),
      key(1.2, up(4.38, -1.6, 2.4), up(4.38, 8, 1.9), 50),
      key(1.42, up(4.38, 9, 1.95), up(4, 18, 1.6), 58),
      // Clear of the last slot before it turns.
      key(1.53, up(4.3, 15.4, 2.7), up(2.6, 22, 1.4), 54, { roll: -6 }),
      key(1.66, up(2.4, 16.6, 3.9), up(-4.4, 12.4, 0.6), 50, { roll: -10 }),
      key(1.84, up(-1.8, 16.6, 4), up(-7.4, 10, 0.8), 42, { roll: -5 }),
      key(2, up(-5.0, 14.9, 3.5), up(-7.5, 7.6, 0.4), 34, { rest: true }),
      key(2.22, up(-3.4, 13.6, 9.5), up(cx, cy, 1.5), 40, { roll: 6 }),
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
      key(2.8, up(-24, 0.4, 7.4), up(-6, 0, 1), 50, { roll: -5 }),
      // This one is moved beside the chosen project every frame.
      key(3, up(-18.6, -1.7, 3.3), up(-12, 3.6, 1.1), 36, { rest: true }),
      key(3.16, up(6, 0, 1.7), up(20, 0, 0.7), 58, { roll: 4 }),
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
      key(3.79, up(-12.8, 2.2, 0.72), up(-16.4, 3.4, 0.8), 62),
      key(3.815, up(-14.4, 1.7, 1.1), up(-15, 4.9, 0.9), 58, { roll: -8 }),
      key(3.87, up(-16.8, 0, 2.9), up(-11.8, 5, 1), 50, { roll: -7 }),
      key(4, up(-20.4, -6.4, 7.6), up(-9.4, 2.4, 0.4), 32, { rest: true }),
    ],
  },
];

/** Project blocks stand beside the corridor on the chip, on alternate sides. */
const BLOCK_X = [-12, -4, 4, 12];
const sideOf = (project: number) => (project % 2 ? -1 : 1);

/** Speed at each key, from its neighbours. Rooms get none, so the flight settles there and leaves gently. */
function slope(keys: Key[], i: number, read: (k: Key) => number) {
  if (keys[i].rest || i === 0 || i === keys.length - 1) {
    if (keys[i].rest) return 0;
    const j = i === 0 ? 1 : i - 1;
    return (read(keys[j]) - read(keys[i])) / (keys[j].p - keys[i].p);
  }
  const [a, b, c] = [keys[i - 1], keys[i], keys[i + 1]];
  const before = (read(b) - read(a)) / (b.p - a.p);
  const after = (read(c) - read(b)) / (c.p - b.p);
  // Opposite signs mean a turning point: stop there, or the camera would swing past it.
  return before * after <= 0 ? 0 : (2 * before * after) / (before + after);
}
function curve(keys: Key[], i: number, p: number, read: (k: Key) => number) {
  const [a, b] = [keys[i], keys[i + 1]];
  const span = b.p - a.p;
  const t = (p - a.p) / span;
  const t2 = t * t;
  const t3 = t2 * t;
  return (
    (2 * t3 - 3 * t2 + 1) * read(a) + (t3 - 2 * t2 + t) * span * slope(keys, i, read) +
    (3 * t2 - 2 * t3) * read(b) + (t3 - t2) * span * slope(keys, i + 1, read)
  );
}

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
    const i = Math.min(Math.floor(project), BLOCK_X.length - 2);
    const x = MathUtils.lerp(BLOCK_X[i], BLOCK_X[i + 1], project - i);
    const side = MathUtils.lerp(sideOf(i), sideOf(i + 1), project - i);
    keys[2].at.set(x - 6.6, 3.3, side * 1.7);
    keys[2].look.set(x, 1.1, -side * 3.6);
  }
  let i = 0;
  while (i < keys.length - 2 && at > keys[i + 1].p) i++;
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
      if (far < 6 || (far < 19 && gap.dot(look) / far > 0.82)) {
        first = p;
        break;
      }
    }
    return first;
  };
}
