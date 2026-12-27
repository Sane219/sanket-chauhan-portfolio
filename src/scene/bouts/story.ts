import type { HeroKey, HeroPose, NullKey, NullPose, Vec3 } from "../saga";
import type { Shot } from "../shots";
import type { World } from "../world";
import { type Bout, ends, type Move, stray } from "./score";

const smooth = (from: number, to: number, x: number) => {
  const t = Math.min(Math.max((x - from) / (to - from), 0), 1);
  return t * t * (3 - 2 * t);
};

/** How far each side of a whole beat a pose is held. */
const HOLD = 0.1;
/** The two keys of an item being read. Null may drift from one place to the other. */
export const held = <K extends HeroKey | NullKey>(key: K, to: Vec3 = key.at): [K, K] => [{ ...key, p: key.p - HOLD }, { ...key, p: key.p + HOLD, at: to }];

/** A shot told by where he is in the picture. */
interface Framing {
  /** Radians the camera stands round to his right, and above him. */
  side: number;
  up: number;
  /** Metres to his chest. */
  far: number;
  fov: number;
  /** Where his chest is in a 16:10 picture, -1..1. The text has the right side. */
  x: number;
  y: number;
  roll?: number;
  /** His feet. With them the camera stands still and he moves in the picture, without them it flies along. */
  feet?: Vec3;
}
const CHEST = 1.3;
export function frame(p: number, { side, up, far, fov, x, y, roll, feet }: Framing): Shot {
  const lens = Math.tan((fov * Math.PI) / 360);
  const [ox, oy, oz] = feet ? [feet[0], feet[1] + CHEST, feet[2]] : [0, 0, 0];
  const eye: Vec3 = [ox + Math.sin(side) * Math.cos(up) * far, oy + Math.sin(up) * far, oz + Math.cos(side) * Math.cos(up) * far];
  const turn = side + Math.atan(x * 1.6 * lens);
  const tilt = -up - Math.atan(y * lens);
  const look: Vec3 = [eye[0] - Math.sin(turn) * Math.cos(tilt) * 20, eye[1] + Math.sin(tilt) * 20, eye[2] - Math.cos(turn) * Math.cos(tilt) * 20];
  return { p, eye, look, fov, roll, ride: feet ? 0 : 1, rest: !!feet };
}

/** A blow of the score. With a `hand` it is Null's, and that fist is pulled to where it lands. Without power it misses. */
export interface Blow {
  beat: number;
  at: Vec3;
  power: number;
  hand?: "l" | "r";
}
export const landed = (blows: Blow[]) => blows.filter(({ power }) => power > 0);

/** What Null pretends to do, and how he answers. */
export interface Feint {
  foe: NullPose;
  /** How far into the pose it goes before it thinks better of it, 0..1. */
  far: number;
  /** Metres it comes forward. */
  lunge: number;
  hero: HeroPose;
  by: Vec3;
}

/** One feint in every stretch of this many seconds, at a moment that moves by up to SPREAD, so they are 5 to 9 apart. */
const STRETCH = 7;
const SPREAD = 2;
const chance = (n: number) => {
  const h = Math.sin(n * 127.1) * 43758.5453;
  return h - Math.floor(h);
};
/** Seconds in which a gesture makes way for a touch, and comes back after it. */
const YIELD = 0.2;

/** Null prowls, turns to face him and feints. He shifts his weight and answers. Also puts Null's fists where its blows land. */
export function prowl({ time, saga, bout }: World, calm: number, seed: number, blows: Blow[], feints: Feint[]) {
  const { hero, foe } = saga;
  const { beat, move } = bout;
  // Between the two keys of a held pose its clip would play again.
  if (hero.pose.from === hero.pose.to) hero.pose.t = 0;
  if (foe.pose.from === foe.pose.to) foe.pose.t = 0;

  for (const { beat: when, at, hand } of blows) {
    if (!hand || Math.abs(beat - when) > 0.3) continue;
    const fist = foe.fists[hand];
    fist.weight = smooth(when - 0.2, when - 0.02, beat) * (1 - smooth(when + 0.06, when + 0.28, beat));
    for (let i = 0; i < 3; i++) fist.at[i] = at[i];
  }
  if (move?.kind.hit?.from === "hero") {
    const { after, at } = move.kind.hit;
    foe.fists.r.weight = smooth(after - 0.35, after, move.since) * (1 - smooth(after + 0.12, after + 0.55, move.since)) * bout.ease;
    for (let i = 0; i < 3; i++) foe.fists.r.at[i] = hero.at[i] + at[i];
  }
  if (calm <= 0) return;

  foe.at[0] += 3.4 * calm * stray(time, 0.05, seed);
  foe.at[2] += 2.2 * calm * stray(time, 0.037, seed + 5);
  // It wades: up and down with every step.
  foe.at[1] += 0.35 * calm * Math.sin(time * 1.1 + stray(time, 0.06, seed + 2));
  foe.yaw += (Math.atan2(hero.at[0] - foe.at[0], hero.at[2] - foe.at[2]) - foe.yaw) * 0.85 * calm;
  hero.at[0] += 0.16 * calm * stray(time, 0.09, seed + 1);
  hero.at[1] += 0.1 * calm * hero.air * stray(time, 0.13, seed + 3);
  hero.turn[0] += 0.05 * calm * stray(time, 0.11, seed + 4);
  hero.turn[1] += 0.12 * calm * stray(time, 0.07, seed + 6);
  hero.turn[2] += 0.06 * calm * hero.air * stray(time, 0.1, seed + 7);

  const free = move ? Math.max(1 - move.since / YIELD, 1 - (move.kind.lasts - move.since) / YIELD, 0) : 1;
  const settled = calm * free * Math.max(1 - Math.abs(beat - Math.round(beat)) / HOLD, 0);
  if (settled <= 0) return;
  const n = Math.floor(time / STRETCH);
  const since = time - n * STRETCH - SPREAD * chance(n + seed);
  // Never the same one twice in a row.
  const feint = feints[(n * 2 + (chance(n * 3 + seed) > 0.5 ? 1 : 0)) % feints.length];
  const threat = settled * smooth(0, 1, since) * (1 - smooth(1.35, 3, since));
  const answer = settled * smooth(0.45, 0.95, since) * (1 - smooth(1.9, 3.3, since));
  if (threat > 0) {
    foe.pose.to = feint.foe;
    foe.pose.t = feint.far * threat;
    foe.at[2] += feint.lunge * threat;
  }
  if (answer > 0) {
    hero.pose.to = feint.hero;
    hero.pose.t = 0.6 * answer;
    for (let i = 0; i < 3; i++) hero.at[i] += feint.by[i] * answer;
  }
}

const BEATS = 4;
const { hero, foe, shot } = ends(1, BEATS);

/** Where he is while each item is read. */
const LEAD: Vec3 = [-0.2, 1, 0.6];
const DEPTH: Vec3 = [0, 3.4, -1.2];
const PAIR: Vec3 = [0, 4.6, -3];
const DEGREE: Vec3 = [0, 0, 0];

const blows: Blow[] = [
  { beat: 0.62, at: [-0.4, 1.6, -3.4], power: 0.7, hand: "r" },
  { beat: 1.52, at: [-0.6, 0, -3.4], power: 0.9, hand: "l" },
  { beat: 2.5, at: [-4, 10.4, -18], power: 1 },
  { beat: 3.36, at: [-3, 11, -11], power: 0, hand: "r" },
  { beat: 3.62, at: [-4, 6, -27], power: 1 },
];
const feints: Feint[] = [
  { foe: "reach", far: 0.55, lunge: 5, hero: "block", by: [0, 0, 0.35] },
  { foe: "pound", far: 0.7, lunge: 3, hero: "brace", by: [0.3, -0.1, 0.2] },
  { foe: "swat", far: 0.5, lunge: 4, hero: "land", by: [-0.3, -0.5, 0.2] },
  { foe: "roar", far: 0.75, lunge: 4, hero: "block", by: [0, 0.1, 0.25] },
];
const moves: Move[] = [
  // Its fist comes in and stops on his guard.
  { lasts: 1.5, hero: { pose: "block", by: [0, 0.1, 0.9], turn: [-0.2, 0, 0] }, foe: { pose: "reach", by: [2, 0, 9] }, hit: { after: 0.5, from: "hero", at: [-0.4, 1.4, -2.8], power: 0.6 } },
  // He is in its face before it can lift an arm.
  { lasts: 1.6, hero: { pose: "hook", by: [-1.2, 2, -6], turn: [0.35, 0, 0.2] }, foe: { pose: "reel", by: [-3, 0, -7], yaw: -0.25 }, hit: { after: 0.5, from: "foe", at: [1, 24, 17], power: 0.8 } },
  // Over the fist.
  { lasts: 1.5, hero: { pose: "vault", by: [0.6, 2.4, 0.4], turn: [0.1, 0, 0.3] }, foe: { pose: "slam", by: [1, 0, 9] }, hit: { after: 0.55, from: "hero", at: [-0.6, -0.9, -2.6], power: 0.7 } },
  // One open hand, and it thinks again.
  { lasts: 1.7, hero: { pose: "blast", by: [0, 0.5, -1.2] }, foe: { pose: "stagger", by: [-2, 0, -8], yaw: 0.2 }, hit: { after: 0.45, from: "foe", at: [0, 20, 11], power: 0.7 } },
];

/** Null wades back between the towers for more. He takes the first blow, leaps the second and sends it away. */
export const story: Bout = {
  beats: BEATS,
  hero: [
    hero[0],
    { p: 0.34, at: [0, 0, 0], turn: [0.05, 0.1, 0], pose: "brace" },
    { p: 0.58, at: [-0.1, 0, -0.1], turn: [0.12, 0, 0], pose: "block" },
    { p: 0.72, at: [-0.2, 0.1, 1.7], turn: [-0.22, 0, 0], pose: "block" },
    ...held({ p: 1, at: LEAD, turn: [0, 0.1, 0], pose: "hover", rest: true }),
    { p: 1.3, at: [-0.2, 0.2, 0.5], turn: [0.15, 0, 0], pose: "brace" },
    { p: 1.5, at: [0.6, 5, 0.6], turn: [0.25, 0.15, 0.45], pose: "vault" },
    { p: 1.7, at: [0.5, 5.4, -1.4], turn: [-0.9, 0.1, 0.2], pose: "flip" },
    ...held({ p: 2, at: DEPTH, turn: [0.05, -0.1, 0], pose: "hover", rest: true }),
    { p: 2.24, at: [0, 3, 0.2], turn: [0.1, 0, 0], pose: "wind" },
    { p: 2.38, at: [-1.4, 6.8, -8.6], turn: [1.2, 0.15, 0.2], pose: "fly" },
    { p: 2.5, at: [-3.4, 9, -16.2], turn: [0.4, 0.15, 0.1], pose: "hook" },
    { p: 2.72, at: [-1.5, 8.2, -9.5], turn: [-1.1, 0.1, 0], pose: "flip" },
    ...held({ p: 3, at: PAIR, turn: [0.05, 0.1, 0], pose: "hover", rest: true }),
    { p: 3.36, at: [0.5, 1.2, -4.4], turn: [1.2, 0, -0.5], pose: "fly" },
    { p: 3.5, at: [-1.4, 2.6, -15], turn: [1.2, 0.1, 0.2], pose: "fly" },
    { p: 3.62, at: [-3.8, 4.4, -25], turn: [0.3, 0.1, 0], pose: "burst" },
    { p: 3.8, at: [-0.8, 3.4, -7], turn: [-0.2, 0, 0], pose: "hover" },
    ...held({ p: 4, at: DEGREE, turn: [0, 0, 0], pose: "calm", rest: true }),
    hero[1],
  ],
  foe: [
    foe[0],
    { p: 0.38, at: [-16, -14, -48], yaw: 0.3, pose: "loom" },
    { p: 0.62, at: [-6, -14, -35], yaw: 0.15, pose: "reach", rest: true },
    ...held({ p: 1, at: [-13, -14, -45], yaw: 0.25, pose: "loom" }, [-12, -14, -44]),
    { p: 1.34, at: [-4, -14, -37], yaw: 0.1, pose: "pound" },
    { p: 1.52, at: [-3, -14, -33], yaw: 0.05, pose: "slam", rest: true },
    ...held({ p: 2, at: [-9, -14, -44], yaw: 0.2, pose: "watch" }, [-8.5, -14, -43]),
    { p: 2.4, at: [-3, -14, -35], yaw: 0.05, pose: "watch", rest: true },
    { p: 2.64, at: [-6, -14, -44], yaw: 0.3, pose: "reel" },
    ...held({ p: 3, at: [-4, -14, -50], yaw: 0.1, pose: "stagger" }, [-3.5, -14, -49]),
    { p: 3.36, at: [-5, -14, -44], yaw: 0, pose: "swat" },
    { p: 3.58, at: [-4, -14, -40], yaw: 0, pose: "pound", rest: true },
    { p: 3.78, at: [-9, -14, -48], yaw: 0.2, pose: "reel" },
    ...held({ p: 4, at: [-26, -14, -58], yaw: 0.4, pose: "guard" }, [-26, -14, -60]),
    foe[1],
  ],
  film: [
    shot[0],
    frame(0.12, { side: 0.55, up: -0.03, far: 8.4, fov: 32, x: -0.6, y: -0.2 }),
    frame(0.34, { side: 0.65, up: -0.05, far: 7, fov: 36, x: -0.55, y: -0.3, roll: -0.04 }),
    frame(0.6, { side: 0.35, up: -0.12, far: 5.4, fov: 54, x: -0.5, y: -0.35, roll: 0.12 }),
    frame(1, { side: 0.2, up: 0.02, far: 7, fov: 42, x: -0.6, y: -0.25, feet: LEAD }),
    frame(1.32, { side: 0.1, up: -0.14, far: 5.6, fov: 54, x: -0.5, y: -0.1, roll: -0.08 }),
    frame(1.52, { side: 0.5, up: 0.2, far: 7.5, fov: 56, x: -0.45, y: 0.15, roll: 0.16 }),
    frame(2, { side: 0.4, up: -0.24, far: 6.6, fov: 46, x: -0.6, y: -0.15, feet: DEPTH }),
    frame(2.26, { side: 0.15, up: -0.05, far: 5, fov: 50, x: -0.5, y: -0.2, roll: -0.12 }),
    frame(2.38, { side: 0.25, up: 0.12, far: 5.4, fov: 60, x: -0.45, y: -0.15, roll: 0.24 }),
    frame(2.52, { side: 0.75, up: -0.1, far: 5.6, fov: 52, x: -0.4, y: -0.15, roll: -0.1 }),
    frame(2.74, { side: 0.5, up: 0.1, far: 7, fov: 48, x: -0.55, y: -0.05, roll: 0.05 }),
    frame(3, { side: -0.05, up: 0.24, far: 8, fov: 46, x: -0.62, y: -0.3, feet: PAIR }),
    frame(3.34, { side: -0.1, up: -0.1, far: 5, fov: 58, x: -0.5, y: -0.45, roll: 0.2 }),
    frame(3.5, { side: 0.2, up: 0.1, far: 5, fov: 62, x: -0.45, y: -0.2, roll: -0.24 }),
    frame(3.64, { side: 0.6, up: -0.08, far: 6, fov: 52, x: -0.4, y: -0.2, roll: 0.08 }),
    frame(3.8, { side: 0.55, up: 0.05, far: 7, fov: 44, x: -0.55, y: -0.15 }),
    frame(4, { side: 0.5, up: 0.02, far: 7.4, fov: 38, x: -0.6, y: -0.3, feet: DEGREE }),
    frame(4.5, { side: 0.55, up: -0.02, far: 8.4, fov: 32, x: -0.6, y: -0.2 }),
    shot[1],
  ],
  hits: landed(blows),
  moves,
  idle: (world, calm) => prowl(world, calm, 1, blows, feints),
};
