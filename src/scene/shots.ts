import { HITS, NULL_KEYS } from "./saga";
import { curve, spanAt, type Key } from "./track";

type Vec3 = [number, number, number];
export interface Shot extends Key {
  eye: Vec3;
  look: Vec3;
  fov: number;
  /** 1 = eye and look are measured from the hero's chest, so the camera flies with him. 0 = from the key. */
  ride?: number;
  /** 1 = the offsets of a ride turn with him as he circles Null: x is ahead of him, z is away from it. */
  circle?: number;
  /** Bank, radians. */
  roll?: number;
}
const [stone, jaw, key, knot] = HITS.map((hit) => hit.act);

/**
 * The film. Whole numbers are the sections, framed so the hero stays clear of the text. In between the camera is in the
 * fight: it rides beside him, ducks, banks and is thrown back. Each list is one take, and a cut lands on a blow or just after it.
 */
const TAKES: Shot[][] = [
  [
    // Low and close behind him, the giant over his shoulder. Then along the stone, and up as the fist goes up.
    { p: 0, eye: [-1.75, 0.4, 5.3], look: [-1.5, 1.65, -4], fov: 38, rest: true },
    { p: 0.16, eye: [-2.7, 0.35, 4.5], look: [-1.6, 4.4, -24], fov: 44, roll: 0.04 },
    { p: 0.32, eye: [-1.2, 1.3, 3], look: [-1.2, 6.5, -28], fov: 52, roll: -0.03 },
    { p: 0.46, eye: [2.6, 0.5, 4.6], look: [-1.4, 7.5, -20], fov: 62, roll: -0.1 },
    // Out from under it.
    { p: stone, eye: [4.6, 0.35, 5.4], look: [-1.6, 2.2, -5], fov: 58, roll: 0.14 },
    { p: stone + 0.03, eye: [5.2, 0.5, 6.4], look: [-1.4, 2.4, -5], fov: 60, roll: 0.17 },
  ],
  [
    { p: stone + 0.03, eye: [13, 5, 14], look: [0, 3.4, -8], fov: 40 },
    { p: 0.68, eye: [8.4, 2, 9], look: [0.6, 3, 0], fov: 42, roll: -0.07 },
    { p: 0.78, eye: [3.7, 0.4, 4.2], look: [0.5, 0.95, 0.3], fov: 42, roll: 0.05, rest: true },
    // From behind his right shoulder, with Null whole beside him.
    { p: 1, eye: [4.22, 1.21, 7.72], look: [1.82, 1.68, -1.98], fov: 30, rest: true },
    // On his heels, weaving.
    { p: 1.1, eye: [4, 0.7, 5], look: [-0.4, 1.7, -3], fov: 38, roll: 0.03 },
    { p: 1.2, eye: [1.7, -0.9, 3.6], look: [-0.9, 1, -5], fov: 58, ride: 1, roll: -0.2 },
    { p: 1.32, eye: [2.7, 1, 3.4], look: [-1.4, -0.2, -6], fov: 60, ride: 1, roll: 0.28 },
    { p: 1.43, eye: [0.7, -1.3, 4], look: [-1, 0.7, -6], fov: 64, ride: 1, roll: -0.24 },
    // Round to the side of the fist. The picture holds until the blow has been seen.
    { p: 1.51, eye: [4.6, -0.5, 0.6], look: [-0.7, 0.3, -1.6], fov: 48, ride: 1, roll: 0.1 },
    { p: jaw, eye: [4.8, -0.3, -1.6], look: [-0.7, 0.8, -2], fov: 46, ride: 1, roll: -0.05 },
    { p: jaw + 0.035, eye: [5.6, 0, -0.8], look: [-1, 1.6, -2.6], fov: 50, ride: 1, roll: -0.12 },
  ],
  [
    { p: jaw + 0.035, eye: [2, 15.5, -14], look: [-14, 18, -30], fov: 32 },
    { p: 1.7, eye: [2.5, 14.5, -6], look: [-9.5, 18.6, -23], fov: 48, roll: 0.08 },
    { p: 1.84, eye: [3.8, -1.2, 5], look: [-0.6, 0.2, -2], fov: 44, ride: 1, roll: -0.1 },
    // Over the cape, close enough to read it.
    { p: 2, eye: [0.7, 1.35, 2.9], look: [0.78, 1.04, 0], fov: 31, rest: true },
    { p: 2.12, eye: [2.4, 0.7, 4], look: [0, 2.2, -7], fov: 44 },
    { p: 2.24, eye: [1.5, -0.7, 3.8], look: [-0.2, 1.4, -6], fov: 60, ride: 1, roll: 0.2 },
    // The hand closes and everything stops.
    { p: 2.38, eye: [-2.6, 0.2, 4], look: [0.3, 0.8, -5], fov: 50, ride: 1, roll: -0.06, rest: true },
    // Swung round on the end of the cape.
    { p: 2.5, eye: [5, -1, 7], look: [-1, 0.8, -4], fov: 54, ride: 1, roll: 0.26 },
    { p: key, eye: [4.6, 1.4, 5.4], look: [0, 0, 0], fov: 48, ride: 1, roll: -0.34 },
  ],
  [
    { p: key, eye: [10, 5, 2.5], look: [4.9, 6.4, -9], fov: 48, roll: 0.12 },
    { p: 2.76, eye: [1.4, 0.8, 7], look: [-0.3, 0.2, 0], fov: 46, ride: 1, roll: -0.08 },
    // From his right, so the letter keys stand clear of him and the giant is between him and the text.
    { p: 3, eye: [0.9, 1.9, 9], look: [-5.9, 2.7, -9.8], fov: 40, rest: true },
    { p: 3.12, eye: [1.4, -0.4, 4.6], look: [-0.4, 1, -6], fov: 56, ride: 1, roll: 0.16 },
    // Once round with him, on the outside, the thread running off his hands and Null turning behind him.
    { p: 3.22, eye: [-3.4, 0.9, 4.4], look: [1.6, 0.2, -3], fov: 54, ride: 1, circle: 1, roll: -0.1 },
    { p: 3.31, eye: [-2, 1.6, 5], look: [1.4, 0, -4], fov: 58, ride: 1, circle: 1, roll: -0.2 },
    { p: 3.42, eye: [2.6, 0.4, 5], look: [0.4, 0.3, -4], fov: 54, ride: 1, circle: 1, roll: 0.1 },
  ],
  [
    // Then out, to see the whole knot.
    { p: 3.42, eye: [14, 15, -2], look: [0, 8, -42], fov: 58, roll: -0.05 },
    { p: 3.53, eye: [8, 17, -1], look: [0, 9, -40], fov: 56, roll: 0.05 },
    // Over his shoulder. The lens tightens with the thread.
    { p: 3.64, eye: [2.6, 13.2, -4.4], look: [-0.3, 10, -36], fov: 50, rest: true },
    { p: knot, eye: [2, 12.9, -4.2], look: [-0.3, 10.2, -36], fov: 38 },
  ],
  [
    { p: knot, eye: [15, 4.5, 6], look: [1, 7.5, -36], fov: 46 },
    { p: 3.85, eye: [8, 2, 9], look: [0, 4.4, -24], fov: 50, roll: -0.05 },
    // From over his head: he looks up at the signal, and nothing is in front of it.
    { p: 4, eye: [-0.4, 2.7, 8.4], look: [-2.5, 3.75, -11.4], fov: 52, rest: true },
  ],
];
const CHEST = 1.3;
/** What he circles. It hardly moves while he does. */
const POST = NULL_KEYS.find((k) => k.pose === "bound")!.at;

export interface Frame {
  eye: Vec3;
  look: Vec3;
  fov: number;
  roll: number;
}
export const createFrame = (): Frame => ({ eye: [0, 0, 0], look: [0, 0, 0], fov: 38, roll: 0 });

/** Fills `out` with the shot at this moment. `hero` is his place in the saga. */
export function sampleShot(act: number, hero: Readonly<Vec3>, out: Frame) {
  let n = 0;
  while (n < TAKES.length - 1 && act >= TAKES[n + 1][0].p) n++;
  sampleTake(TAKES[n], act, hero, out);
}

/** The shot a section is read in. */
export const restShot = (act: number): Shot => TAKES.flat().find((shot) => shot.p === act)!;

export function sampleTake(take: Shot[], act: number, hero: Readonly<Vec3>, out: Frame) {
  const i = spanAt(take, act);
  const ride = curve(take, i, act, (k) => k.ride ?? 0);
  const circle = curve(take, i, act, (k) => k.circle ?? 0);
  const x = hero[0] - POST[0], z = hero[2] - POST[2], far = Math.hypot(x, z) || 1;
  for (let axis = 0; axis < 3; axis++) {
    out.eye[axis] = curve(take, i, act, (k) => k.eye[axis]);
    out.look[axis] = curve(take, i, act, (k) => k.look[axis]);
  }
  if (circle > 0) for (const v of [out.eye, out.look]) {
    const [ahead, , away] = v;
    v[0] += ((ahead * z + away * x) / far - ahead) * circle;
    v[2] += ((away * z - ahead * x) / far - away) * circle;
  }
  for (let axis = 0; axis < 3; axis++) {
    const from = ride * (hero[axis] + (axis === 1 ? CHEST : 0));
    out.eye[axis] += from;
    out.look[axis] += from;
  }
  out.fov = curve(take, i, act, (k) => k.fov);
  out.roll = curve(take, i, act, (k) => k.roll ?? 0);
}
