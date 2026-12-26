import { createSaga, type Saga } from "./saga";

/**
 * Shared scene contract. One World object exists per page. Only the driver
 * (driver.ts) writes to it, once per frame. Scene modules read it inside useFrame.
 *
 * Space: metres, y up. The hero's feet are at the origin on top of the Enter
 * keycap while a section is read, and he faces -Z, towards the sun. The camera starts at +Z.
 * The cloud sea sits around y = -14.
 */
export const ACTS = ["dawn", "story", "powers", "work", "signal"] as const;
export type Act = (typeof ACTS)[number];

/** full = laptop GPU, lite = phones and weak GPUs. "still" never mounts the canvas. */
export type Tier = "full" | "lite";
export type KeyName = "R" | "P" | "C" | "Enter";

export interface World {
  readonly tier: Tier;
  /** Continuous position in the story: 0 dawn, 1 story, 2 powers, 3 work, 4 signal. */
  act: number;
  /** Where the fight stands at this act. See saga.ts. */
  saga: Saga;
  /** Time of day: 0 dawn, 0.4 noon, 0.75 dusk, 1 night. */
  day: number;
  /** How much of the cape is woven: 0.25 at the top of the page, 1 at the end. */
  weave: number;
  /** 0 = air is still so the cloth settles and can be read, 1 = strong wind. */
  wind: number;
  /** Smoothed pointer, -1..1 on both axes, y up. */
  pointer: { x: number; y: number };
  /** Index into `projects` of the project in focus, or -1. */
  focus: number;
  /** 0..1 brightness of the signal in the night sky. */
  signal: number;
  /** 0..1 how far each live keycap is pressed down. */
  keys: Record<KeyName, number>;
  time: number;
  /** Clamped frame delta in seconds. */
  dt: number;
}

export type Command =
  | { type: "focus"; project: number }
  | { type: "press"; key: KeyName }
  | { type: "light-signal" };

export const createWorld = (tier: Tier): World => ({
  tier,
  act: 0,
  saga: createSaga(),
  day: 0,
  weave: 0.25,
  wind: 0.6,
  pointer: { x: 0, y: 0 },
  focus: -1,
  signal: 0,
  keys: { R: 0, P: 0, C: 0, Enter: 0 },
  time: 0,
  dt: 1 / 60,
});

/** Capsules the cape collides with, plus where it is pinned. Measured from the hero's place in saga.ts. */
export interface Capsule {
  a: [number, number, number];
  b: [number, number, number];
  r: number;
}
export interface HeroBody {
  shoulderL: [number, number, number];
  shoulderR: [number, number, number];
  capsules: Capsule[];
}
/** Standing pose. The hero module overwrites it every frame from the skeleton. */
export const createHeroBody = (): HeroBody => ({
  shoulderL: [-0.19, 1.52, 0.06],
  shoulderR: [0.19, 1.52, 0.06],
  capsules: [
    { a: [0, 0.95, 0], b: [0, 1.42, 0], r: 0.17 },
    { a: [-0.1, 0.1, 0], b: [-0.1, 0.92, 0], r: 0.09 },
    { a: [0.1, 0.1, 0], b: [0.1, 0.92, 0], r: 0.09 },
  ],
});

export interface SceneProps {
  world: World;
}
export interface BodyProps extends SceneProps {
  body: HeroBody;
}
