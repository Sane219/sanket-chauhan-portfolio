import type { Mix, Saga, Vec3 } from "../saga";
import { type Bout, ends, stray } from "./score";

const BEATS = 0;
const { hero, foe, shot } = ends(0, BEATS);

/** A steady value in 0..1 for a whole number. */
export const chance = (n: number) => {
  const h = Math.sin(n * 91.7) * 43758.5453;
  return h - Math.floor(h);
};
/** Seconds one lull and its feint take on average. */
const LULL = 7;
/**
 * A feint every 5 to 9 seconds: 0 most of the time, and once in a while a quick rise to 1 and a slow way back.
 * `kind` tells one from the next.
 */
export const feint = (time: number, seed: number) => {
  const n = Math.floor(time / LULL) + seed * 101;
  const t = (time / LULL - Math.floor(time / LULL)) * LULL - 0.4 - 2 * chance(n);
  if (t <= 0 || t >= 3.4) return 0;
  const rise = t < 0.9 ? t / 0.9 : 1 - (t - 0.9) / 2.5;
  return rise * rise * (3 - 2 * rise) * (0.65 + 0.35 * chance(n + 0.5));
};
export const kind = (time: number, seed: number, kinds: number) => Math.floor(chance(Math.floor(time / LULL) + seed * 57 + 0.3) * kinds);

/** Moves a fist `weight` of the way to a point, on top of what already pulls at it. */
export const pullFist = (fist: Saga["foe"]["fists"]["l"], x: number, y: number, z: number, weight: number) => {
  if (weight <= 0) return;
  const share = weight / (fist.weight + weight);
  fist.at[0] += (x - fist.at[0]) * share;
  fist.at[1] += (y - fist.at[1]) * share;
  fist.at[2] += (z - fist.at[2]) * share;
  fist.weight = Math.min(fist.weight + weight, 1);
};

/** Leans a resting body into another pose. */
export const lean = <P>(mix: Mix<P>, pose: P, amount: number) => {
  if (amount <= 0) return;
  if (mix.t > 0.5) mix.from = mix.to;
  mix.to = pose;
  mix.t = amount;
};

/** Where Null has to look to see a point. */
export const facing = (from: Vec3, to: Vec3) => Math.atan2(to[0] - from[0], to[2] - from[2]);

/** Nobody strikes yet. It towers, breathes and watches the visitor's hand, and he braces whenever it comes nearer. */
export const dawn: Bout = {
  beats: BEATS,
  hero: [hero[0], hero[1]],
  foe: [foe[0], foe[1]],
  film: [shot[0], shot[1]],
  hits: [],
  moves: [],
  idle({ time, saga, pointer }, calm) {
    const { hero, foe } = saga;
    const near = calm * feint(time, 0);
    foe.at[0] += calm * (2.4 * stray(time, 0.045, 0) + 1.6 * pointer.x);
    foe.at[1] += calm * 0.55 * Math.sin(time * 0.85) - 1.2 * near;
    foe.at[2] += calm * 2.5 * stray(time, 0.036, 4) + 9 * near;
    foe.yaw += calm * (0.2 * pointer.x + 0.05 * stray(time, 0.06, 2));
    foe.heat += 0.4 * near + calm * 0.08 * Math.max(pointer.y, 0);
    // Now one hand comes up out of the clouds, now the other.
    const left = kind(time, 0, 2) === 0;
    pullFist(left ? foe.fists.l : foe.fists.r, foe.at[0] + (left ? 17 : -19), foe.at[1] + 21, foe.at[2] + 25, 0.75 * near);
    lean(hero.pose, "brace", 0.34 * near);
    hero.turn[1] -= 0.06 * calm * pointer.x;
  },
};
