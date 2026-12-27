import type { Move } from "./bouts/score";
import { createSaga, type Saga, type Vec3 } from "./saga";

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

/** A blow in a section, for dust, shake and jolts. */
export interface Clash {
  at: Vec3;
  /** 0..1 */
  power: number;
  /** Seconds since it landed, or Infinity. */
  since: number;
}
/** What happens while a section is read. See bout.ts. */
export interface BoutState {
  /** True while the page rests on a section. */
  open: boolean;
  /** The section, as a whole act. */
  act: number;
  beat: number;
  /** 0..1 how settled the page is on the section. It is 0 again before the fight goes on. */
  ease: number;
  /** The visitor's last touch, until it has played out. */
  move: { kind: Move; item: number; since: number; struck: boolean } | null;
  /** The last few blows. The oldest is written over. */
  clashes: Clash[];
  /** 0..1 how busy the visitor's hands are: typing fills it, silence empties it. */
  stir: number;
  /** Keys typed so far, for things that happen once per key. */
  strokes: number;
  /** 0..1 how far the visitor has pulled the thread of a project. */
  pull: number;
}

export interface World {
  readonly tier: Tier;
  /** Continuous position in the story: 0 dawn, 1 story, 2 powers, 3 work, 4 signal. */
  act: number;
  /** Where the fight stands at this act. See saga.ts. */
  saga: Saga;
  bout: BoutState;
  /** Goes up when the page jumps. What was in the air or in motion before a jump belongs to another place. */
  cuts: number;
  /** True when the visitor stopped motion that runs by itself. `time` stands still then. */
  paused: boolean;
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
  | { type: "light-signal" }
  /** The visitor points at or presses an item of the section. */
  | { type: "touch"; item: number }
  /** Moves the clock of a section that has no scroll of its own. */
  | { type: "step"; beat: number }
  | { type: "stroke" }
  | { type: "pull"; amount: number }
  | { type: "pause"; on: boolean };

export const createWorld = (tier: Tier): World => ({
  tier,
  act: 0,
  saga: createSaga(),
  bout: { open: false, act: 0, beat: 0, ease: 0, move: null, clashes: Array.from({ length: 3 }, () => ({ at: [0, 0, 0], power: 0, since: Infinity })), stir: 0, strokes: 0, pull: 0 },
  cuts: 0,
  paused: false,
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
