import { curve, spanAt, type Key } from "./track";

/**
 * The fight, as data. `act` is the only clock: whole numbers are the five sections, where they part so
 * the page can be read, and the stretch between two of them is one scene of the fight. What they do while a section is read is in bout.ts. The scrollbar plays it in
 * either direction, so every value here is a pure function of `act`. Only hits run on real time.
 *
 * Null is a colossus of broken keyboard stone. It wrecked the keyboard the hero stands on.
 *   0 to 1  rise    It wades in and brings a fist down on his key.
 *   1 to 2  strike  He flies up and hits it in the jaw.
 *   2 to 3  thread  It catches the cape, pulls a gold thread loose and throws him through a key.
 *   3 to 4  knot    He circles it with that thread, pulls it tight, and Null breaks apart into the clouds.
 *
 * Space: metres, y up, the hero faces -Z when his turn is 0. The cloud sea is at y = -14.
 */
export type Vec3 = [number, number, number];

export type HeroPose = "stand" | "brace" | "leap" | "land" | "fly" | "wind" | "punch" | "flip" | "calm" | "caught" | "tumble" | "hover" | "haul" | "behold" | "jab" | "hook" | "block" | "glide" | "vault" | "throw" | "blast" | "burst";
export type NullPose = "loom" | "reach" | "slam" | "watch" | "guard" | "reel" | "grasp" | "yank" | "gloat" | "bound" | "break" | "sunk" | "swat" | "pound" | "roar" | "stagger" | "scratch" | "crouch";

export interface HeroKey extends Key {
  /** Feet when upright. */
  at: Vec3;
  /** Pitch forward, yaw to his left, roll to his right, radians, about his hips. */
  turn: Vec3;
  pose: HeroPose;
}
export interface NullKey extends Key {
  /** The point under its chest at cloud level. */
  at: Vec3;
  /** Yaw. 0 faces +Z, towards the hero. */
  yaw: number;
  pose: NullPose;
}

export const HERO_KEYS: HeroKey[] = [
  { p: 0, at: [0, 0, 0], turn: [0, 0, 0], pose: "stand", rest: true },
  { p: 0.3, at: [0, 0, 0], turn: [0, 0, 0], pose: "brace", rest: true },
  { p: 0.5, at: [0.2, 0.1, -0.2], turn: [0.1, 0, 0], pose: "brace" },
  { p: 0.62, at: [1.5, 3.4, 1.6], turn: [-0.35, 0.3, 0.25], pose: "leap" },
  { p: 0.78, at: [0.9, 0, 0.9], turn: [0, 0.25, 0], pose: "land", rest: true },
  { p: 1, at: [0, 0, 0], turn: [0, 0, 0], pose: "stand", rest: true },

  { p: 1.1, at: [0, 0, 0], turn: [0.05, 0.2, 0], pose: "brace", rest: true },
  { p: 1.22, at: [-2, 6, -7], turn: [0.95, 0.35, 0], pose: "fly" },
  { p: 1.38, at: [-9, 15, -18], turn: [1.3, 0.5, 0.5], pose: "fly" },
  { p: 1.5, at: [-12.2, 17.2, -23.6], turn: [0.9, 0.35, -0.2], pose: "wind" },
  { p: 1.56, at: [-13.9, 19.2, -27.7], turn: [0.6, 0.3, 0.1], pose: "punch" },
  { p: 1.68, at: [-9, 21, -19], turn: [-1.5, 0.2, 0], pose: "flip" },
  { p: 1.84, at: [-2, 6, -5], turn: [0.25, 0.1, 0], pose: "hover" },
  { p: 2, at: [0, 0, 0], turn: [0, 0, 0], pose: "calm", rest: true },

  { p: 2.14, at: [0, 0, 0], turn: [0.05, 0, 0], pose: "brace", rest: true },
  { p: 2.26, at: [1.5, 6, -7], turn: [1, -0.2, 0], pose: "fly" },
  { p: 2.38, at: [2.5, 9, -13], turn: [0.2, -0.1, 0.1], pose: "caught", rest: true },
  // Hauled back and up by the cape, then thrown.
  { p: 2.49, at: [-2, 13, -11.5], turn: [-0.7, 0.4, 0.6], pose: "caught", rest: true },
  { p: 2.57, at: [1.6, 11, -11], turn: [0.5, 0.6, 1], pose: "caught" },
  { p: 2.62, at: [5.6, 7.5, -10], turn: [-1.6, 0.9, 1.4], pose: "tumble" },
  { p: 2.76, at: [4, 4, -3], turn: [-0.5, 0.3, 0.3], pose: "tumble" },
  { p: 3, at: [0, 1.05, 0], turn: [0, 0, 0], pose: "hover", rest: true },

  // The circles are added on top, see KNOT.
  { p: 3.12, at: [0, 2.5, -3], turn: [0.9, 0, 0], pose: "fly" },
  { p: 3.24, at: [0, 6, -14], turn: [1.35, 0, 0], pose: "fly" },
  { p: 3.58, at: [0, 16, -14], turn: [1.35, 0, 0], pose: "fly" },
  { p: 3.66, at: [0, 11, -10], turn: [-0.45, 0, 0], pose: "haul", rest: true },
  { p: 3.76, at: [0, 11, -9], turn: [-0.6, 0, 0], pose: "haul", rest: true },
  { p: 3.9, at: [0, 1.2, -0.4], turn: [0.05, 0, 0], pose: "hover" },
  { p: 4, at: [0, 0, 0], turn: [0, 0, 0], pose: "behold", rest: true },
];

export const NULL_KEYS: NullKey[] = [
  { p: 0, at: [0, -14, -58], yaw: 0, pose: "loom", rest: true },
  { p: 0.3, at: [-1, -14, -44], yaw: 0.05, pose: "reach" },
  { p: 0.48, at: [-2, -14, -34], yaw: 0.05, pose: "reach", rest: true },
  { p: 0.58, at: [-3, -14, -33], yaw: 0, pose: "slam", rest: true },
  { p: 0.72, at: [-6, -14, -34], yaw: 0, pose: "slam" },
  { p: 1, at: [-26, -14, -72], yaw: 0.34, pose: "watch", rest: true },

  { p: 1.2, at: [-26, -14, -40], yaw: 0.55, pose: "guard" },
  { p: 1.5, at: [-16, -14, -36], yaw: 0.3, pose: "guard", rest: true },
  { p: 1.62, at: [-17, -14, -41], yaw: 0.5, pose: "reel" },
  { p: 2, at: [-12, -14, -62], yaw: 0.2, pose: "watch", rest: true },

  { p: 2.2, at: [-2, -14, -40], yaw: 0, pose: "reach" },
  { p: 2.36, at: [0, -14, -34], yaw: 0, pose: "grasp", rest: true },
  // It bends far over when it pulls, so it steps back to leave him room.
  { p: 2.46, at: [2, -14, -46], yaw: 0, pose: "yank" },
  { p: 2.7, at: [2, -14, -47], yaw: -0.1, pose: "yank", rest: true },
  { p: 3, at: [-20, -14, -74], yaw: 0.26, pose: "gloat", rest: true },

  { p: 3.2, at: [3, -14, -46], yaw: 0, pose: "guard" },
  { p: 3.58, at: [0, -14, -44], yaw: 0, pose: "bound", rest: true },
  { p: 3.7, at: [0, -14, -44], yaw: 0, pose: "bound", rest: true },
  { p: 3.82, at: [0, -20, -46], yaw: 0.05, pose: "break" },
  { p: 4, at: [18, -14, -64], yaw: -0.3, pose: "sunk", rest: true },
];

/** While he ties the knot he circles Null: turns, distance from it, metres climbed. */
export const KNOT = { from: 3.22, to: 3.6, turns: 2, radius: 24 };

export type HitKind = "stone" | "jaw" | "key" | "knot";
export interface Hit {
  act: number;
  at: Vec3;
  /** 0..1, drives shake, flash and debris. */
  power: number;
  kind: HitKind;
}
export const HITS: Hit[] = [
  { act: 0.58, at: [-3.2, 0.2, -4.2], power: 0.8, kind: "stone" },
  { act: 1.56, at: [-14.8, 19, -30], power: 1, kind: "jaw" },
  { act: 2.64, at: [5.4, 7, -9.4], power: 0.7, kind: "key" },
  { act: 3.72, at: [0, 8, -44], power: 1, kind: "knot" },
];

export interface Mix<P> {
  from: P;
  to: P;
  /** 0..1, already eased. */
  t: number;
}
export interface Saga {
  hero: { at: Vec3; turn: Vec3; pose: Mix<HeroPose>; /** 0 on stone, 1 in the air. */ air: number };
  foe: {
    at: Vec3;
    yaw: number;
    pose: Mix<NullPose>;
    /** Heat in its eyes and cracks, 0..1. */
    heat: number;
    /** 0 whole, 1 in pieces. */
    broken: number;
    /** Where its fists are pulled to, over whatever its pose does with them. Weight 0 leaves the pose alone. */
    fists: Record<"l" | "r", { at: Vec3; weight: number }>;
  };
  thread: {
    /** 0..1 how far the gold thread has been pulled from the cape. */
    loose: number;
    /** 0..1 how much of the knot is wound round Null. */
    wound: number;
    /** 0..1 how tight it is. */
    tight: number;
  };
  /** Seconds since each hit in HITS, or Infinity before it lands. Written by the driver. */
  since: number[];
}
export const createSaga = (): Saga => ({
  hero: { at: [0, 0, 0], turn: [0, 0, 0], pose: { from: "stand", to: "stand", t: 0 }, air: 0 },
  foe: { at: [...NULL_KEYS[0].at], yaw: 0, pose: { from: "loom", to: "loom", t: 0 }, heat: 0.5, broken: 0, fists: { l: { at: [0, 0, 0], weight: 0 }, r: { at: [0, 0, 0], weight: 0 } } },
  thread: { loose: 0, wound: 0, tight: 0 },
  since: HITS.map(() => Infinity),
});

const ramp = (a: number, b: number, x: number) => {
  const t = Math.min(Math.max((x - a) / (b - a), 0), 1);
  return t * t * (3 - 2 * t);
};
const X = <K extends { at: Vec3 }>(k: K) => k.at[0];
const Y = <K extends { at: Vec3 }>(k: K) => k.at[1];
const Z = <K extends { at: Vec3 }>(k: K) => k.at[2];
const PITCH = (k: HeroKey) => k.turn[0];
const YAW = (k: HeroKey) => k.turn[1];
const ROLL = (k: HeroKey) => k.turn[2];
const TURN = (k: NullKey) => k.yaw;

function mix<P>(keys: (Key & { pose: P })[], i: number, act: number, out: Mix<P>) {
  out.from = keys[i].pose;
  out.to = keys[i + 1].pose;
  out.t = ramp(keys[i].p, keys[i + 1].p, act);
}

const lift = (y: number) => Math.min(Math.max(y / 0.8, 0), 1);

export function sampleHero(keys: HeroKey[], p: number, { hero }: Saga) {
  const i = spanAt(keys, p);
  hero.at[0] = curve(keys, i, p, X);
  hero.at[1] = curve(keys, i, p, Y);
  hero.at[2] = curve(keys, i, p, Z);
  hero.turn[0] = curve(keys, i, p, PITCH);
  hero.turn[1] = curve(keys, i, p, YAW);
  hero.turn[2] = curve(keys, i, p, ROLL);
  hero.air = lift(hero.at[1]);
  mix(keys, i, p, hero.pose);
}
export function sampleNull(keys: NullKey[], p: number, { foe }: Saga) {
  const i = spanAt(keys, p);
  foe.at[0] = curve(keys, i, p, X);
  foe.at[1] = curve(keys, i, p, Y);
  foe.at[2] = curve(keys, i, p, Z);
  foe.yaw = curve(keys, i, p, TURN);
  mix(keys, i, p, foe.pose);
}

/** Fills `out` for one moment. Allocation-free. Leaves `since` alone. */
export function sampleSaga(act: number, out: Saga): Saga {
  const { hero, foe, thread } = out;
  sampleHero(HERO_KEYS, act, out);
  sampleNull(NULL_KEYS, act, out);
  foe.fists.l.weight = foe.fists.r.weight = 0;

  const round = ramp(KNOT.from, KNOT.from + 0.05, act) * (1 - ramp(KNOT.to - 0.04, KNOT.to + 0.04, act));
  if (round > 0) {
    // From in front of it, round behind and back, always looking along the circle.
    const angle = ((act - KNOT.from) / (KNOT.to - KNOT.from)) * KNOT.turns * Math.PI * 2;
    hero.at[0] += (foe.at[0] + Math.sin(angle) * KNOT.radius - hero.at[0]) * round;
    hero.at[2] += (foe.at[2] + Math.cos(angle) * KNOT.radius - hero.at[2]) * round;
    hero.turn[1] += (angle - Math.PI / 2) * round;
    hero.turn[2] -= 0.7 * round;
  }
  hero.air = lift(hero.at[1]);

  foe.heat = 0.45 + 0.55 * ramp(0.05, 0.3, act) - 0.4 * (ramp(0.8, 1, act) - ramp(1.05, 1.2, act)) - 0.4 * (ramp(1.7, 2, act) - ramp(2.05, 2.2, act)) + 0.5 * ramp(3.6, 3.74, act) - 1.1 * ramp(3.76, 3.95, act);
  foe.heat = Math.min(Math.max(foe.heat, 0), 1);
  foe.broken = ramp(3.72, 3.96, act);
  thread.loose = ramp(2.4, 2.6, act) * (1 - ramp(3.8, 3.98, act));
  thread.wound = ramp(KNOT.from, KNOT.to, act) * (1 - ramp(3.74, 3.84, act));
  thread.tight = ramp(3.6, 3.7, act);
  return out;
}
