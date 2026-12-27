import type { HeroKey, NullKey, Vec3 } from "../saga";
import { curve, type Key, spanAt } from "../track";
import { facing, feint, kind, lean, pullFist } from "./dawn";
import { type Bout, ends, stray } from "./score";

const BEATS = 5;
const { hero, foe, shot } = ends(3, BEATS);

/*
 * One exchange per project.
 *   0 to 1  legoOS      It brings a block down on his key, and he smashes the block.
 *   1 to 2  Klypup      It strikes and misses. He has read it: three blows from three sources, one answer.
 *   2 to 3  OmniVault   He goes from stone to stone like from node to node, and its hand is always one node behind.
 *   3 to 4  LexisLocal  Nothing gets in: he takes two blows on his guard without leaving the spot, and bursts out.
 *   4 to 5  the rest    It charges. He goes over the fist and up under the jaw.
 *   5 to 6              One more shove, and it wades back to gloat.
 * Every pose arrives a little before the whole beat and leaves a little after it, so the rest is a real rest.
 */
const HERO: HeroKey[] = [
  hero[0],
  { p: 0.14, at: [0, 1.05, 0], turn: [0, 0, 0], pose: "hover", rest: true },
  { p: 0.36, at: [0, 0, 0.3], turn: [0.05, 0, 0], pose: "brace", rest: true },
  { p: 0.52, at: [-2, 2.2, 0.6], turn: [-0.3, 0.2, 0.35], pose: "vault" },
  { p: 0.64, at: [-0.9, 2.9, 0.2], turn: [0.3, -0.5, 0], pose: "wind" },
  { p: 0.73, at: [0.3, 1.7, -1.4], turn: [0.4, -0.9, 0], pose: "punch", rest: true },
  { p: 0.87, at: [0, 0, 0], turn: [0, 0, 0], pose: "jab", rest: true },
  { p: 1, at: [0, 0, 0], turn: [0, 0, 0], pose: "jab", rest: true },
  { p: 1.14, at: [0, 0, 0], turn: [0, 0, 0], pose: "jab", rest: true },

  { p: 1.32, at: [-2.2, 1.6, 0.8], turn: [0.1, 0.2, 0.55], pose: "glide" },
  { p: 1.44, at: [0, 6.5, -13], turn: [1.1, -0.2, 0.2], pose: "fly" },
  { p: 1.54, at: [1.7, 8.6, -24.4], turn: [0.3, -0.5, 0.1], pose: "jab" },
  { p: 1.63, at: [5.4, 8.8, -24.6], turn: [0.2, 0.5, -0.2], pose: "hook" },
  { p: 1.73, at: [3.4, 7.6, -25], turn: [0.5, 0, 0], pose: "punch" },
  { p: 1.86, at: [1.4, 5.4, -7], turn: [-1.1, 0, 0], pose: "flip" },
  { p: 2, at: [1, 3, -1], turn: [0, 0, 0], pose: "hover", rest: true },
  { p: 2.14, at: [1, 3, -1], turn: [0, 0, 0], pose: "hover", rest: true },

  { p: 2.3, at: [3.6, 4.6, -7], turn: [0.9, -0.3, 0.3], pose: "fly" },
  { p: 2.4, at: [5.6, 10.2, -16], turn: [0.8, -0.2, -0.4], pose: "vault" },
  { p: 2.52, at: [7.4, 9.4, -25], turn: [0.9, 0.3, 0.5], pose: "fly" },
  { p: 2.64, at: [9.6, 12, -31.5], turn: [0.3, 0.2, 0], pose: "wind" },
  { p: 2.71, at: [11.2, 11.4, -34.2], turn: [0.6, -0.2, 0], pose: "punch" },
  { p: 2.86, at: [2, 5, -7], turn: [-0.4, 0.1, 0], pose: "glide" },
  { p: 3, at: [-0.4, 1.8, 0], turn: [0, 0, 0], pose: "hover", rest: true },
  { p: 3.14, at: [-0.4, 1.8, 0], turn: [0, 0, 0], pose: "hover", rest: true },

  { p: 3.3, at: [0, 0, 0], turn: [0, 0, 0], pose: "block", rest: true },
  { p: 3.38, at: [0, 0, 0.35], turn: [-0.1, 0, 0], pose: "block", rest: true },
  { p: 3.55, at: [0, 0, 0.7], turn: [-0.14, 0, 0], pose: "block", rest: true },
  { p: 3.68, at: [0, 0.9, -0.4], turn: [0.1, 0, 0], pose: "burst", rest: true },
  { p: 3.86, at: [0, 0, 0], turn: [0, 0, 0], pose: "stand", rest: true },
  { p: 4, at: [0, 0, 0], turn: [0, 0, 0], pose: "stand", rest: true },
  { p: 4.14, at: [0, 0, 0], turn: [0, 0, 0], pose: "stand", rest: true },

  { p: 4.32, at: [0.4, 1.2, -0.6], turn: [0.1, -0.2, 0], pose: "brace" },
  { p: 4.46, at: [3, 8, -9], turn: [-1.2, -0.3, 0.3], pose: "flip" },
  { p: 4.58, at: [8.6, 5.5, -23], turn: [1, -0.4, 0], pose: "wind" },
  { p: 4.68, at: [13, 7, -30.5], turn: [-0.2, -0.3, 0], pose: "hook" },
  { p: 4.84, at: [6, 7, -12], turn: [-1.1, 0, 0], pose: "flip" },
  { p: 5, at: [2.5, 1.6, 0], turn: [0, 0, 0], pose: "hover", rest: true },
  { p: 5.14, at: [2.5, 1.6, 0], turn: [0, 0, 0], pose: "hover", rest: true },
  { p: 5.42, at: [2.2, 2.6, -1.6], turn: [0.2, -0.3, 0], pose: "blast", rest: true },
  { p: 5.7, at: [0.8, 1.6, -0.2], turn: [0, 0, 0], pose: "hover" },
  hero[1],
];

const NULL: NullKey[] = [
  foe[0],
  { p: 0.14, at: [-18, -14, -71], yaw: 0.24, pose: "gloat" },
  { p: 0.38, at: [1, -14, -45], yaw: 0, pose: "pound" },
  { p: 0.52, at: [6, -14, -37], yaw: -0.05, pose: "slam", rest: true },
  { p: 0.7, at: [6, -14, -37], yaw: -0.05, pose: "slam", rest: true },
  { p: 0.86, at: [6, -14, -53], yaw: -0.1, pose: "guard" },
  { p: 1, at: [5, -14, -54], yaw: -0.1, pose: "guard", rest: true },
  { p: 1.14, at: [5, -14, -54], yaw: -0.1, pose: "guard", rest: true },

  { p: 1.33, at: [11, -14, -41], yaw: -0.15, pose: "swat" },
  { p: 1.5, at: [12, -14, -45], yaw: -0.3, pose: "stagger", rest: true },
  { p: 1.73, at: [12, -14, -45], yaw: -0.3, pose: "stagger", rest: true },
  { p: 1.87, at: [14, -14, -54], yaw: -0.3, pose: "reel" },
  { p: 2, at: [13, -14, -52], yaw: -0.25, pose: "loom", rest: true },
  { p: 2.14, at: [13, -14, -52], yaw: -0.25, pose: "loom", rest: true },

  { p: 2.32, at: [15, -14, -42], yaw: -0.3, pose: "reach" },
  { p: 2.6, at: [15, -14, -50], yaw: -0.1, pose: "grasp", rest: true },
  { p: 2.71, at: [15, -14, -50], yaw: -0.1, pose: "grasp", rest: true },
  { p: 2.86, at: [-3, -14, -60], yaw: 0, pose: "reel" },
  { p: 3, at: [-9, -14, -58], yaw: 0.14, pose: "stagger", rest: true },
  { p: 3.14, at: [-9, -14, -58], yaw: 0.14, pose: "stagger", rest: true },

  { p: 3.3, at: [6, -14, -38], yaw: -0.1, pose: "pound" },
  { p: 3.4, at: [4, -14, -36], yaw: -0.05, pose: "slam", rest: true },
  { p: 3.62, at: [4, -14, -36], yaw: -0.05, pose: "slam", rest: true },
  { p: 3.78, at: [24, -14, -44], yaw: -0.6, pose: "reel" },
  { p: 3.9, at: [36, -14, -36], yaw: -0.85, pose: "crouch" },
  { p: 4, at: [37, -14, -35], yaw: -0.85, pose: "watch", rest: true },
  { p: 4.14, at: [37, -14, -35], yaw: -0.85, pose: "watch", rest: true },

  { p: 4.3, at: [26, -14, -42], yaw: -0.6, pose: "roar" },
  { p: 4.45, at: [18, -14, -42], yaw: -0.4, pose: "swat" },
  { p: 4.58, at: [18, -14, -46], yaw: -0.3, pose: "loom", rest: true },
  { p: 4.68, at: [18, -14, -46], yaw: -0.3, pose: "loom", rest: true },
  { p: 4.84, at: [31, -14, -62], yaw: -0.4, pose: "reel" },
  { p: 5, at: [32, -14, -62], yaw: -0.45, pose: "stagger", rest: true },
  { p: 5.14, at: [32, -14, -62], yaw: -0.45, pose: "stagger", rest: true },
  { p: 5.5, at: [12, -14, -72], yaw: -0.15, pose: "reel" },
  foe[1],
];

/** Where its fists go in an exchange, so that every blow lands where it is seen to land. */
interface Grip extends Key {
  at: Vec3;
  weight: number;
}
const LEFT: Grip[] = [
  { p: 0.36, at: [8, 16, -16], weight: 0 },
  { p: 0.44, at: [5, 13, -10], weight: 1 },
  { p: 0.52, at: [2.4, 0, -4.4], weight: 1, rest: true },
  { p: 0.74, at: [2.4, 0, -4.4], weight: 1, rest: true },
  { p: 0.84, at: [10, 9, -22], weight: 0 },
  { p: 3.36, at: [6, 15, -12], weight: 0 },
  { p: 3.44, at: [4, 13, -8], weight: 1 },
  { p: 3.52, at: [0.9, 2.7, -3.6], weight: 1, rest: true },
  { p: 3.62, at: [0.9, 2.7, -3.6], weight: 1, rest: true },
  { p: 3.74, at: [18, 16, -20], weight: 0 },
  { p: 4.32, at: [20, 9, -20], weight: 0 },
  { p: 4.4, at: [10, 7, -13], weight: 1 },
  { p: 4.47, at: [3.6, 4, -9.5], weight: 1 },
  { p: 4.58, at: [-4, 2, -18], weight: 0 },
];
const RIGHT: Grip[] = [
  { p: 1.18, at: [-9, 8, -20], weight: 0 },
  { p: 1.27, at: [-5, 5, -12], weight: 1 },
  { p: 1.34, at: [3, 3, -9.5], weight: 1 },
  { p: 1.46, at: [9, 5, -18], weight: 0 },
  // One node behind him, all the way.
  { p: 2.2, at: [-1, 6, -16], weight: 0 },
  { p: 2.33, at: [3.6, 2.8, -11], weight: 1 },
  { p: 2.46, at: [6.6, 9.4, -22.6], weight: 1 },
  { p: 2.59, at: [8.2, 6.8, -31], weight: 1 },
  { p: 2.72, at: [4, 5, -30], weight: 0 },
  { p: 3.24, at: [-6, 14, -14], weight: 0 },
  { p: 3.32, at: [-3, 12, -8], weight: 1 },
  { p: 3.38, at: [-0.9, 2.7, -3.6], weight: 1, rest: true },
  { p: 3.5, at: [-0.9, 2.9, -3.8], weight: 1, rest: true },
  { p: 3.72, at: [0, 16, -20], weight: 0 },
];
const reachFor = (grips: Grip[], beat: number, fist: { at: Vec3; weight: number }) => {
  if (beat <= grips[0].p || beat >= grips[grips.length - 1].p) return;
  const i = spanAt(grips, beat);
  const weight = curve(grips, i, beat, (k) => k.weight);
  pullFist(fist, curve(grips, i, beat, (k) => k.at[0]), curve(grips, i, beat, (k) => k.at[1]), curve(grips, i, beat, (k) => k.at[2]), weight);
};

/** The rest after a move is a real one, so the pull and the feints wait for it. */
const settled = (calm: number) => Math.min(Math.max((calm - 0.5) / 0.5, 0), 1);

export const work: Bout = {
  beats: BEATS,
  hero: HERO,
  foe: NULL,
  film: [
    shot[0],
    { p: 0.3, eye: [-3.2, 0.6, 7], look: [-0.6, 3.2, -10], fov: 52, roll: 0.06 },
    { p: 0.52, eye: [-4.4, 0.5, 6], look: [0.4, 3.6, -8], fov: 58, roll: 0.12 },
    { p: 0.74, eye: [-3.4, 0.5, 4.6], look: [-0.1, 3, -9], fov: 50, roll: -0.05 },
    { p: 1, eye: [-1.2, 0.7, 6.9], look: [-4.7, 3.5, -12.8], fov: 40, rest: true },

    { p: 1.3, eye: [-3.4, 0.4, 5], look: [-0.4, 0.8, -8], fov: 54, ride: 1, roll: -0.12 },
    { p: 1.46, eye: [-2.4, -0.8, 5], look: [-0.4, 0.9, -7], fov: 58, ride: 1, roll: 0.16 },
    { p: 1.63, eye: [-4.4, -0.6, 3.4], look: [-0.6, 0.5, -3], fov: 48, ride: 1, roll: -0.08 },
    { p: 1.8, eye: [-3.4, 0.2, 5.6], look: [-0.6, 0.8, -7], fov: 50, ride: 1, roll: 0.06 },
    { p: 2, eye: [-1.6, 1.6, 6.2], look: [-1.9, 5.6, -13.8], fov: 40, roll: 0.03, rest: true },

    { p: 2.28, eye: [-2.8, 0.8, 5.6], look: [-0.7, 0.4, -7], fov: 56, ride: 1, roll: 0.18 },
    { p: 2.44, eye: [-3.4, 2, 5], look: [-0.5, -0.4, -7], fov: 60, ride: 1, roll: -0.2 },
    { p: 2.58, eye: [-3.6, -0.6, 4.8], look: [-0.6, 0.6, -7], fov: 58, ride: 1, roll: 0.16 },
    { p: 2.72, eye: [-4, 0.6, 3.8], look: [-0.6, 0.6, -4], fov: 48, ride: 1, roll: -0.06 },
    { p: 3, eye: [1, 4.2, 8.8], look: [-8.8, 2.6, -8.6], fov: 40, rest: true },

    { p: 3.32, eye: [-3, 0.6, 4.9], look: [-0.7, 2.6, -8], fov: 54, roll: -0.06 },
    { p: 3.54, eye: [-2.6, 0.45, 4.4], look: [-0.9, 2.4, -8], fov: 48, roll: 0.05 },
    { p: 3.72, eye: [-4.4, 0.5, 5.6], look: [0.6, 3.2, -9], fov: 56, roll: 0.1 },
    { p: 4, eye: [-5, 0.8, 5], look: [3.8, 3.7, -13], fov: 40, rest: true },

    { p: 4.28, eye: [-4.4, 0.5, 5], look: [-0.2, 1.4, -8], fov: 52, ride: 1, roll: 0.08 },
    { p: 4.46, eye: [-3.4, -1.2, 5.4], look: [-0.6, 0.9, -8], fov: 60, ride: 1, roll: -0.18 },
    { p: 4.6, eye: [-3, -0.8, 4.4], look: [-0.6, 1.2, -7], fov: 56, ride: 1, roll: 0.14 },
    { p: 4.72, eye: [-4.6, -0.6, 4], look: [-1, 0.9, -5], fov: 50, ride: 1, roll: 0.05 },
    { p: 5, eye: [-2, 2.2, 8.5], look: [-1.3, 3.5, -11.5], fov: 40, rest: true },
    { p: 5.5, eye: [-1, 2.4, 9.4], look: [-3.8, 3.2, -10], fov: 42 },
    shot[1],
  ],
  hits: [
    { beat: 0.52, at: [2.2, 0.3, -4.2], power: 0.9 },
    { beat: 0.73, at: [1.5, 2.6, -2.8], power: 0.7 },
    { beat: 1.34, at: [4.1, 2.4, -8.6], power: 0.5 },
    { beat: 1.54, at: [2.2, 9.6, -26.6], power: 0.45 },
    { beat: 1.63, at: [4.6, 9.8, -26.8], power: 0.55 },
    { beat: 1.73, at: [3.6, 9.2, -27.2], power: 1 },
    { beat: 2.33, at: [4.1, 2.2, -9.4], power: 0.45 },
    { beat: 2.46, at: [7, 9.4, -21], power: 0.5 },
    { beat: 2.59, at: [8.4, 6.8, -30], power: 0.55 },
    { beat: 2.71, at: [11.6, 12.4, -36.5], power: 1 },
    { beat: 3.38, at: [-0.4, 2.2, -1.6], power: 0.8 },
    { beat: 3.52, at: [0.4, 2.2, -1.4], power: 0.9 },
    { beat: 3.65, at: [0, 2, -2.6], power: 1 },
    { beat: 4.47, at: [4, 3, -9], power: 0.6 },
    { beat: 4.68, at: [13.6, 8.4, -32.6], power: 1 },
    { beat: 5.42, at: [17, 11, -62], power: 0.6 },
  ],
  moves: [
    // A block comes down beside him, and he takes it on his arms.
    { lasts: 1.9, hero: { pose: "block", by: [-0.5, 0, 0.8] }, foe: { pose: "pound", by: [-9, 0, 17], yaw: 0.1 }, hit: { after: 0.7, from: "hero", at: [1.1, 2.1, -1.9], power: 0.8 } },
    // Fist against fist.
    { lasts: 1.8, hero: { pose: "punch", by: [1.6, 0.5, -2.2], turn: [0.4, -0.2, 0] }, foe: { pose: "pound", by: [-3, 0, 16] }, hit: { after: 0.62, from: "hero", at: [0.4, 1.5, -1.4], power: 0.9 } },
    // Its hand closes on the air he was in.
    { lasts: 1.7, hero: { pose: "vault", by: [0.5, 1.4, 0.6], turn: [-0.2, 0, -0.5] }, foe: { pose: "grasp", by: [-8, 0, 16] }, hit: { after: 0.66, from: "hero", at: [-0.6, -0.6, -3.2], power: 0.6 } },
    { lasts: 1.6, hero: { pose: "blast", by: [0, 0.5, -0.8], turn: [0.1, -0.3, 0] }, foe: { pose: "stagger", by: [4, 0, -9], yaw: -0.2 }, hit: { after: 0.5, from: "foe", at: [-3, 21, 12], power: 0.7 } },
    { lasts: 1.9, hero: { pose: "hook", by: [1.5, 1.2, -0.8], turn: [-0.2, -0.4, 0] }, foe: { pose: "swat", by: [-9, 0, 9] }, hit: { after: 0.7, from: "hero", at: [0.5, 2.2, -1.2], power: 0.8 } },
    { lasts: 1.6, hero: { pose: "throw", by: [-0.3, 0.8, 0.4], turn: [0, -0.2, 0] }, foe: { pose: "swat", by: [2, 0, -5], yaw: 0.2 }, hit: { after: 0.75, from: "foe", at: [-6, 24, 14], power: 0.6 } },
    { lasts: 1.8, hero: { pose: "flip", by: [-0.4, 1.1, 0.4], turn: [-0.9, 0, 0] }, foe: { pose: "roar", by: [-7, 0, 13], yaw: 0.1 }, hit: { after: 0.7, from: "hero", at: [2, -2, -3], power: 0.55 } },
  ],
  idle({ time, saga, bout, pointer }, calm) {
    const { hero, foe } = saga;
    const { l, r } = foe.fists;
    reachFor(LEFT, bout.beat, l);
    reachFor(RIGHT, bout.beat, r);

    const rest = settled(calm);
    // It prowls, and always turns to face him.
    foe.at[0] += calm * 6 * stray(time, 0.042, 3);
    foe.at[1] += calm * 0.6 * Math.sin(time * 0.8);
    foe.at[2] += calm * 5 * stray(time, 0.031, 8);
    // The other end of the thread is round its chest. Pulled, it loses its footing towards him.
    const pull = rest * bout.pull;
    foe.at[0] += (hero.at[0] - foe.at[0]) * 0.22 * pull;
    foe.at[1] -= 3 * pull;
    foe.at[2] += (hero.at[2] - foe.at[2]) * 0.26 * pull;
    foe.yaw += calm * (facing(foe.at, hero.at) - foe.yaw + 0.06 * pointer.x);
    lean(foe.pose, "stagger", 0.9 * pull);
    lean(hero.pose, "haul", pull);
    hero.at[0] -= 0.4 * pull;
    hero.at[1] += 0.25 * pull;
    hero.at[2] += 0.9 * pull;
    hero.turn[0] -= 0.4 * pull;

    // A shoulder drops, a fist comes half the way and thinks better of it.
    const near = rest * (1 - pull) * feint(time, 3);
    const trick = kind(time, 3, 3);
    foe.at[0] -= 3 * near;
    foe.at[2] += (trick === 2 ? 11 : 6) * near;
    if (trick !== 2) pullFist(trick ? l : r, foe.at[0] + (trick ? 9 : -9), foe.at[1] + 19, foe.at[2] + 34, 0.9 * near);
    // It claws at the noose.
    pullFist(r, foe.at[0] - 3, foe.at[1] + 21, foe.at[2] + 15, pull);

    // He floats, watches it and gives ground when it means it. On stone his feet stay where they are.
    const free = calm * hero.air;
    hero.at[0] += free * (0.3 * stray(time, 0.09, 5) - 0.35 * near);
    hero.at[1] += free * (0.22 * stray(time, 0.12, 6) + 0.25 * near);
    hero.at[2] += free * (0.25 * stray(time, 0.07, 7) + 0.4 * near);
    hero.turn[1] += calm * (0.1 * stray(time, 0.08, 9) + 0.12 * near);
    hero.turn[2] += free * (0.07 * stray(time, 0.1, 10) + 0.12 * near);

    // The blow of a touch: its fist has to be where the dust is.
    const { move } = bout;
    if (move?.kind.hit?.from === "hero") {
      const { at, after } = move.kind.hit;
      const late = move.since - after;
      const weight = late < 0 ? 1 + late / 0.4 : 1 - (late - 0.15) / 0.5;
      pullFist(l, hero.at[0] + at[0], hero.at[1] + at[1] + 7 * Math.min(Math.max(-late / 0.4, 0), 1), hero.at[2] + at[2] - 1.5, bout.ease * Math.min(Math.max(weight, 0), 1));
    }
  },
};
