import { HERO_KEYS, type HeroKey, type HeroPose, NULL_KEYS, type NullKey, type NullPose, type Vec3 } from "../saga";
import { restShot, type Shot } from "../shots";
import type { World } from "../world";

/**
 * What the two of them do while a section is read. `act` stands still there, so each section has a clock of its own:
 * `beat`. Whole beats are items of the section (a job, a power, a project, a filled field): one exchange is over and
 * the text can be read. Beat 0 and beat `beats + 1` are the section's place in saga.ts, where the fight takes over.
 * Scrolling moves the clock both ways, and a clock left between two items runs on to the nearest one by itself.
 */
export interface Bout {
  /** Items in the section. Each one is an element with `data-beat` in the page, or a step the page dispatches. */
  beats: number;
  hero: HeroKey[];
  foe: NullKey[];
  film: Shot[];
  /** Blows, by beat. They only land while the clock runs forwards. */
  hits: { beat: number; at: Vec3; power: number }[];
  /** What happens when the visitor points at or presses an item. Taken in turn, by item. */
  moves: Move[];
  /**
   * Everything that never stops: circling, breathing, feints, looks. Changes `world.saga` in place, every frame, without
   * allocating. `calm` is 1 on a whole beat and 0 in an exchange or on the way out. At 0 it must change nothing, so
   * multiply by it, or the figures jump.
   */
  idle: (world: World, calm: number) => void;
}
/** Seconds a move waits while whatever idles lets go of the figures. */
export const YIELD = 0.2;
export interface Move {
  /** Seconds from start to rest. */
  lasts: number;
  hero?: { pose: HeroPose; /** Metres he goes at the height of the move. */ by: Vec3; turn?: Vec3 };
  foe?: { pose: NullPose; by: Vec3; yaw?: number };
  /** The blow, seconds after the start. `at` is measured from the hero or from Null's place. */
  hit?: { after: number; from: "hero" | "foe"; at: Vec3; power: number };
}

/** The first and last key of a score, so that a section starts and ends exactly where the fight left them. */
export const ends = (act: number, beats: number) => {
  const hero = HERO_KEYS.find((k) => k.p === act)!;
  const foe = NULL_KEYS.find((k) => k.p === act)!;
  const shot = restShot(act);
  const both = <K extends { p: number }>(key: K): [K, K] => [{ ...key, p: 0 }, { ...key, p: beats + 1 }];
  return { hero: both(hero), foe: both(foe), shot: both(shot) };
};

/** Slow noise between -1 and 1 that never repeats in a visit. `pace` in changes per second. */
export const stray = (time: number, pace: number, seed: number) => {
  const t = time * pace * Math.PI * 2 + seed * 17.3;
  return (Math.sin(t) + 0.6 * Math.sin(t * 0.618 + seed) + 0.4 * Math.sin(t * 1.414 + seed * 2.7)) / 2;
};
