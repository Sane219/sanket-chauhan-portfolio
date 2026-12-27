import type { Vector3 } from "three";
import { HITS, type Mix, type NullPose, type Saga } from "../saga";

const ramp = (a: number, b: number, x: number) => {
  const t = Math.min(Math.max((x - a) / (b - a), 0), 1);
  return t * t * (3 - 2 * t);
};
/** Rises over a..b and falls over c..d. */
const window = (a: number, b: number, c: number, d: number, x: number) => ramp(a, b, x) * (1 - ramp(c, d, x));

/*
 * Where the clips must be nudged so that every blow lands. All of it is a function of the act, so scrolling back
 * takes it back.
 */

/** Its left fist, on the edge of his key. */
export const slam = {
  weight: (act: number) => window(0.49, 0.565, 0.63, 0.8, act),
  at: (_: Saga, act: number, out: Vector3) => {
    out.fromArray(HITS[0].at);
    // Dragged off the stone as it wades past.
    const off = ramp(0.6, 0.8, act);
    return out.set(out.x - 7 * off, out.y + 5 * off, out.z - 9 * off);
  },
};

/** Its right hand from the moment it closes on him until the thread tears. */
export const grab = {
  weight: (act: number) => window(2.2, 2.36, 2.68, 2.84, act),
  at: (saga: Saga, act: number, out: Vector3) => {
    const { at } = saga.foe;
    const pull = ramp(2.4, 2.52, act), swing = ramp(2.52, 2.66, act);
    // Behind him, where the cape is.
    const { hero } = saga;
    out.set(hero.at[0] - 1.6, hero.at[1] + 0.8, hero.at[2] - 3.4);
    out.x += (at[0] - 5 - out.x) * pull;
    out.y += (at[1] + 25 - out.y) * pull;
    out.z += (at[2] + 11 - out.z) * pull;
    out.x += (at[0] - 7 - out.x) * swing;
    out.y += (at[1] + 17 - out.y) * swing;
    out.z += (at[2] + 13 - out.z) * swing;
    return out;
  },
};

/** Its jaw, under his fist. The whole body leans into it. */
export const chin = {
  weight: (act: number) => window(1.3, 1.46, 1.57, 1.7, act),
  at: (out: Vector3) => out.fromArray(HITS[1].at),
};

/** Its guard is torn open just before that, so the fist has a way in. */
export const open = (act: number) => window(1.26, 1.43, 1.6, 1.74, act);

/** Its other arm stays out of the picture while it holds him. */
export const aside = (act: number) => window(2.18, 2.32, 2.7, 2.86, act);

/** The thread pins its arms and pulls it straight. */
export const bound = (act: number) => window(3.34, 3.56, 3.72, 3.78, act);

/** How far the fingers are closed: 0 flat, 1 a fist. */
const CURL: Record<NullPose, number> = {
  loom: 0.72, reach: 0.4, slam: 1.05, watch: 0.6, guard: 1, reel: 0.45, grasp: 0.5, yank: 1, gloat: 0.55, bound: 1, break: 0.3, sunk: 0.5,
  swat: 0.9, pound: 1.05, roar: 0.35, stagger: 0.4, scratch: 0.3, crouch: 0.6,
};
export const curl = ({ from, to, t }: Mix<NullPose>) => CURL[from] + (CURL[to] - CURL[from]) * t ** (to === "grasp" ? 3 : 1);
