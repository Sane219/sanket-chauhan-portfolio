import type { HeroKey, NullKey } from "../saga";
import { curve, type Key, spanAt } from "../track";
import { chance, feint, lean, pullFist } from "./dawn";
import { type Bout, ends, stray } from "./score";

const BEATS = 3;
const { hero, foe, shot } = ends(4, BEATS);

/*
 * Null is down, but it keeps trying to gather itself. Each field the visitor fills in puts it down once more.
 *   0 to 1  the name     An arm rises out of the rubble. He breaks it.
 *   1 to 2  the address  The head comes up and the eye lights. He puts it out.
 *   2 to 3  the message  All of it stands up one last time. He goes through it, and on, up towards the moon.
 */
const HERO: HeroKey[] = [
  hero[0],
  { p: 0.12, at: [0, 0, 0], turn: [0, 0, 0], pose: "behold", rest: true },
  { p: 0.34, at: [0, 0, 0.2], turn: [0.05, 0, 0], pose: "brace", rest: true },
  { p: 0.5, at: [2, 5, -11], turn: [1, -0.1, 0], pose: "fly" },
  { p: 0.6, at: [3.6, 6.6, -20], turn: [0.6, -0.1, 0], pose: "punch", rest: true },
  { p: 0.84, at: [0.8, 3, -4], turn: [-0.8, 0, 0], pose: "flip" },
  { p: 1, at: [0, 0, 0], turn: [0, 0, 0], pose: "stand", rest: true },
  { p: 1.12, at: [0, 0, 0], turn: [0, 0, 0], pose: "stand", rest: true },

  { p: 1.3, at: [0, 0.6, -0.4], turn: [0.3, 0, 0], pose: "leap" },
  { p: 1.46, at: [1.6, 9, -14], turn: [0.9, 0, 0.3], pose: "wind" },
  { p: 1.58, at: [4, 7, -25], turn: [0.6, 0, 0], pose: "punch", rest: true },
  { p: 1.82, at: [1, 4.5, -6], turn: [-0.5, 0, 0], pose: "glide" },
  { p: 2, at: [-0.2, 0.8, 0], turn: [0, 0, 0], pose: "hover", rest: true },
  { p: 2.12, at: [-0.2, 0.8, 0], turn: [0, 0, 0], pose: "hover", rest: true },

  { p: 2.34, at: [0.6, 3.4, -2], turn: [0.5, 0, 0], pose: "wind", rest: true },
  { p: 2.5, at: [3, 9, -22], turn: [1.3, 0, 0.4], pose: "fly" },
  { p: 2.58, at: [4, 8, -30], turn: [1.2, 0, 0], pose: "punch" },
  { p: 2.76, at: [1.4, 13, -22], turn: [-0.2, 0, -0.3], pose: "fly" },
  { p: 3, at: [-1, 5, -1], turn: [0, 0, 0], pose: "behold", rest: true },
  hero[1],
];
const NULL: NullKey[] = [
  foe[0],
  { p: 0.12, at: [18, -14, -64], yaw: -0.3, pose: "sunk", rest: true },
  { p: 0.44, at: [9, -14, -44], yaw: -0.15, pose: "reach", rest: true },
  { p: 0.62, at: [9, -14, -44], yaw: -0.15, pose: "reach", rest: true },
  { p: 1, at: [16, -14, -57], yaw: -0.25, pose: "sunk", rest: true },
  { p: 1.12, at: [16, -14, -57], yaw: -0.25, pose: "sunk", rest: true },
  { p: 1.44, at: [6, -14, -46], yaw: -0.1, pose: "roar", rest: true },
  { p: 1.6, at: [6, -14, -46], yaw: -0.1, pose: "roar", rest: true },
  { p: 2, at: [16, -15, -57], yaw: -0.25, pose: "sunk", rest: true },
  { p: 2.12, at: [16, -15, -57], yaw: -0.25, pose: "sunk", rest: true },
  { p: 2.44, at: [5, -14, -48], yaw: -0.1, pose: "loom", rest: true },
  { p: 2.62, at: [5, -14, -48], yaw: -0.1, pose: "loom", rest: true },
  { p: 3, at: [16, -19, -60], yaw: -0.25, pose: "sunk", rest: true },
  foe[1],
];

/** How far it has come apart. Every time it stands up a little further, and falls for good. */
interface Wreck extends Key {
  broken: number;
}
const WRECK: Wreck[] = [
  { p: 0, broken: 1, rest: true },
  { p: 0.12, broken: 1, rest: true },
  { p: 0.46, broken: 0.1, rest: true },
  { p: 0.6, broken: 0.1 },
  { p: 1, broken: 1, rest: true },
  { p: 1.12, broken: 1, rest: true },
  { p: 1.44, broken: 0.06, rest: true },
  { p: 1.58, broken: 0.06 },
  { p: 2, broken: 1, rest: true },
  { p: 2.12, broken: 1, rest: true },
  { p: 2.44, broken: 0, rest: true },
  { p: 2.58, broken: 0.02 },
  { p: 3, broken: 1, rest: true },
  { p: 4, broken: 1, rest: true },
];

export const signal: Bout = {
  beats: BEATS,
  hero: HERO,
  foe: NULL,
  film: [
    shot[0],
    { p: 0.32, eye: [-1.6, 0.5, 6.4], look: [-0.6, 3.4, -8], fov: 50, roll: 0.04 },
    { p: 0.5, eye: [-2.4, -0.6, 5.6], look: [-0.6, 1, -7], fov: 54, ride: 1, roll: 0.12 },
    { p: 0.64, eye: [-3.4, 0.2, 7], look: [-0.5, 1, -6], fov: 52, ride: 1, roll: -0.06 },
    { p: 1, eye: [-0.9, 2.6, 8], look: [-1.9, 3.8, -11.8], fov: 51, rest: true },
    { p: 1.32, eye: [-1.4, 0.2, 6], look: [-0.8, 1.6, -8], fov: 54, ride: 1, roll: -0.08 },
    { p: 1.52, eye: [-2.8, 0.8, 5.4], look: [-0.6, 0.4, -7], fov: 54, ride: 1, roll: 0.12 },
    { p: 1.66, eye: [-3, 0.4, 5.8], look: [-0.6, 0.6, -6], fov: 52, ride: 1, roll: 0.04 },
    { p: 2, eye: [0.1, 3, 8.2], look: [-2.8, 4.4, -11.6], fov: 52, rest: true },
    { p: 2.32, eye: [-1.8, -0.6, 6.4], look: [-0.6, 1.4, -8], fov: 52, ride: 1, roll: 0.06 },
    { p: 2.5, eye: [-2.6, -0.9, 6], look: [-0.5, 0.8, -7], fov: 58, ride: 1, roll: -0.12 },
    { p: 2.64, eye: [-2.4, -1.4, 7], look: [-0.6, 1.6, -6], fov: 56, ride: 1, roll: 0.06 },
    { p: 3, eye: [-0.4, 2.2, 8], look: [-2.9, 6.5, -11.4], fov: 52, rest: true },
    shot[1],
  ],
  hits: [
    { beat: 0.6, at: [4, 7.4, -22], power: 0.8 },
    { beat: 1.58, at: [4.6, 7.6, -27.4], power: 0.9 },
    { beat: 2.58, at: [4.6, 8, -33], power: 1 },
  ],
  moves: [
    { lasts: 1.6, hero: { pose: "brace", by: [0, 0, 0.3] }, foe: { pose: "reach", by: [0, 3, 6] }, hit: { after: 0.6, from: "foe", at: [0, 14, 12], power: 0.45 } },
    { lasts: 1.8, hero: { pose: "hover", by: [0, 1.1, 0] }, foe: { pose: "sunk", by: [0, 2.5, 0], yaw: 0.1 }, hit: { after: 1.1, from: "foe", at: [4, 13, 10], power: 0.4 } },
    { lasts: 1.6, hero: { pose: "blast", by: [0, 0.4, 0] }, foe: { pose: "sunk", by: [2, -2, -5], yaw: -0.15 }, hit: { after: 0.5, from: "foe", at: [-2, 14, 12], power: 0.6 } },
  ],
  idle({ time, saga, bout }, calm) {
    const { hero, foe } = saga;
    const { beat, stir, strokes } = bout;
    const i = spanAt(WRECK, beat);
    foe.broken = curve(WRECK, i, beat, (k) => k.broken);
    // Its strength goes with every field, and after the last one nothing stirs of its own accord.
    const will = calm * Math.max(1 - beat / BEATS, 0);
    const rise = will * feint(time, 5);
    // Every key goes through the rubble like a knock on a table: all of it lies a little differently afterwards.
    const knock = calm * stir * chance(strokes);
    foe.broken -= will * (0.05 + 0.05 * stray(time, 0.11, 2)) + 0.5 * rise + 0.035 * knock;
    foe.heat = Math.max(foe.heat, 1 - foe.broken) * (foe.broken < 0.9 ? 0.72 + 0.28 * Math.sin(time * 19) * Math.sin(time * 7.3) : 1);
    foe.at[1] += 2 * rise + 0.5 * knock;
    foe.at[2] += 5 * rise;
    pullFist(foe.fists.l, foe.at[0] + 6, foe.at[1] + 26, foe.at[2] + 22, 0.8 * rise);

    // The arm he breaks, in the first exchange.
    const arm = 1 - Math.min(Math.abs(beat - 0.52) / 0.2, 1);
    pullFist(foe.fists.r, 4, 9, -24, Math.min(arm * 2.5, 1));

    const free = calm * hero.air;
    lean(hero.pose, "brace", 0.3 * rise * (1 - hero.air));
    hero.at[0] += free * 0.3 * stray(time, 0.07, 1);
    hero.at[1] += free * (0.28 * stray(time, 0.09, 3) + 0.12 * stir);
    hero.at[2] += free * 0.3 * stray(time, 0.06, 4);
    hero.turn[1] += calm * 0.1 * stray(time, 0.05, 6);
    hero.turn[2] += free * 0.05 * stray(time, 0.08, 7);
  },
};
