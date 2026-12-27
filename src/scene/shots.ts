import { HITS } from "./saga";
import { curve, spanAt, type Key } from "./track";

type Vec3 = [number, number, number];
export interface Shot extends Key {
  eye: Vec3;
  look: Vec3;
  fov: number;
  /** 1 = eye and look are measured from the hero's chest, so the camera flies with him. 0 = from the key. */
  ride?: number;
  /** Bank, radians. */
  roll?: number;
}
const [stone, jaw, key, knot] = HITS.map((hit) => hit.act);

/**
 * The film. Whole numbers are the sections, framed so the hero stays clear of the text. In between the camera is in the
 * fight: it rides beside him, ducks, banks and is thrown back. Each list is one take, and every cut lands on a blow.
 */
const TAKES: Shot[][] = [
  [
    // Low and close behind him, the giant over his shoulder. Then along the stone, and up as the fist goes up.
    { p: 0, eye: [-1.75, 0.4, 5.3], look: [-1.5, 1.65, -4], fov: 38, rest: true },
    { p: 0.16, eye: [-2.7, 0.35, 4.5], look: [-1.6, 4.4, -24], fov: 44, roll: 0.04 },
    { p: 0.32, eye: [-1.2, 1.3, 3], look: [-1.2, 6.5, -28], fov: 52, roll: -0.03 },
    { p: 0.46, eye: [1.2, 0.35, 3.8], look: [-0.9, 9.5, -24], fov: 64, roll: -0.1 },
    // Out from under it.
    { p: stone, eye: [4.4, 0.6, 6.6], look: [-1, 3.6, -5], fov: 62, roll: 0.18 },
  ],
  [
    { p: stone, eye: [13, 5, 14], look: [0, 3.4, -8], fov: 40 },
    { p: 0.68, eye: [8.4, 2, 9], look: [0.6, 3, 0], fov: 42, roll: -0.07 },
    { p: 0.78, eye: [3.7, 0.4, 4.2], look: [0.5, 0.95, 0.3], fov: 42, roll: 0.05, rest: true },
    // Long lens from the side: his profile against the towers.
    { p: 1, eye: [8.6, 1.25, 6.4], look: [2.05, 1.3, -1.2], fov: 25, rest: true },
    // On his heels, weaving.
    { p: 1.1, eye: [4, 0.7, 5], look: [-0.4, 1.7, -3], fov: 38, roll: 0.03 },
    { p: 1.2, eye: [1.7, -0.9, 3.6], look: [-0.9, 1, -5], fov: 58, ride: 1, roll: -0.2 },
    { p: 1.32, eye: [2.7, 1, 3.4], look: [-1.4, -0.2, -6], fov: 60, ride: 1, roll: 0.28 },
    { p: 1.43, eye: [0.7, -1.3, 4], look: [-1, 0.7, -6], fov: 64, ride: 1, roll: -0.24 },
    { p: 1.52, eye: [2.4, -0.6, 3], look: [-1.3, 0.6, -5], fov: 46, ride: 1, roll: 0.1 },
    { p: jaw, eye: [3.2, -0.4, 1.6], look: [-1, 0.3, -1.6], fov: 42, ride: 1, roll: 0.04 },
  ],
  [
    { p: jaw, eye: [2, 15.5, -14], look: [-14, 18, -30], fov: 32 },
    { p: 1.7, eye: [2.5, 14.5, -6], look: [-9.5, 18.6, -23], fov: 48, roll: 0.08 },
    { p: 1.84, eye: [3.8, -1.2, 5], look: [-0.6, 0.2, -2], fov: 44, ride: 1, roll: -0.1 },
    // Over the cape, close enough to read it.
    { p: 2, eye: [0.7, 1.35, 2.9], look: [0.78, 1.04, 0], fov: 31, rest: true },
    { p: 2.12, eye: [2.4, 0.7, 4], look: [0, 2.2, -7], fov: 44 },
    { p: 2.24, eye: [1.5, -0.7, 3.8], look: [-0.2, 1.4, -6], fov: 60, ride: 1, roll: 0.2 },
    // The hand closes and everything stops.
    { p: 2.38, eye: [-2.6, 0.2, 4], look: [0.3, 0.8, -5], fov: 50, ride: 1, roll: -0.06, rest: true },
    // Swung round on the end of the cape.
    { p: 2.5, eye: [6, -0.6, 5], look: [-0.8, 0.8, -4], fov: 54, ride: 1, roll: 0.32 },
    { p: key, eye: [4.6, 1.4, 5.4], look: [0, 0, 0], fov: 48, ride: 1, roll: -0.34 },
  ],
  [
    { p: key, eye: [10, 5, 2.5], look: [4.9, 6.4, -9], fov: 48, roll: 0.12 },
    { p: 2.76, eye: [1.4, 0.8, 7], look: [-0.3, 0.2, 0], fov: 46, ride: 1, roll: -0.08 },
    // From his right, so the letter keys stand clear of him and the giant is between him and the text.
    { p: 3, eye: [0.9, 1.9, 9], look: [-5.9, 2.7, -9.8], fov: 40, rest: true },
    { p: 3.12, eye: [1.4, -0.4, 4.6], look: [-0.4, 1, -6], fov: 56, ride: 1, roll: 0.16 },
    // A crane shot over the knot while he ties it.
    { p: 3.21, eye: [4.5, 1.6, 7], look: [-0.4, 0.6, -5], fov: 54, ride: 1, roll: -0.16 },
    { p: 3.3, eye: [17, 8, 2], look: [2, 8, -36], fov: 54, roll: -0.08 },
    { p: 3.42, eye: [16, 22, 4], look: [0, 8, -42], fov: 62, roll: 0.1 },
    { p: 3.54, eye: [7, 19, 2], look: [0, 9, -40], fov: 62, roll: 0.06 },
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
  for (let axis = 0; axis < 3; axis++) {
    const from = ride * (hero[axis] + (axis === 1 ? CHEST : 0));
    out.eye[axis] = from + curve(take, i, act, (k) => k.eye[axis]);
    out.look[axis] = from + curve(take, i, act, (k) => k.look[axis]);
  }
  out.fov = curve(take, i, act, (k) => k.fov);
  out.roll = curve(take, i, act, (k) => k.roll ?? 0);
}
