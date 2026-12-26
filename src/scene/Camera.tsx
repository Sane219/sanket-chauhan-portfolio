import { useFrame } from "@react-three/fiber";
import { useMemo } from "react";
import { PerspectiveCamera, Vector3 } from "three";
import { HITS } from "./saga";
import { curve, spanAt, type Key } from "./track";
import type { SceneProps } from "./world";

type Vec3 = [number, number, number];
interface Shot extends Key {
  eye: Vec3;
  look: Vec3;
  fov: number;
}
/**
 * Whole numbers are the sections, framed so the hero stays clear of the text. The rest is the fight. The camera
 * holds on every hit, and stays on his right through a scene, so left is always towards Null.
 */
const SHOTS: Shot[] = [
  // Low and close behind him, the giant over his shoulder.
  { p: 0, eye: [-1.75, 0.4, 5.3], look: [-1.5, 1.65, -4], fov: 38, rest: true },
  { p: 0.3, eye: [-2.4, 0.4, 5.6], look: [-2.2, 6, -30], fov: 46 },
  { p: 0.5, eye: [-2, 0.5, 6], look: [-1.6, 8, -30], fov: 54 },
  { p: 0.6, eye: [5.5, 1.1, 7.5], look: [-1.5, 2.6, -5], fov: 46, rest: true },
  { p: 0.78, eye: [7.5, 1, 7], look: [-1, 2.6, -10], fov: 38 },
  // Long lens from the side: his profile against the towers.
  { p: 1, eye: [8.6, 1.25, 6.4], look: [2.05, 1.3, -1.2], fov: 25, rest: true },
  { p: 1.22, eye: [9, 3, 8], look: [-3, 7, -12], fov: 24 },
  { p: 1.44, eye: [8, 13, -6], look: [-13, 18, -29], fov: 22 },
  { p: 1.56, eye: [-1, 16, -18], look: [-14, 19, -29], fov: 24, rest: true },
  { p: 1.72, eye: [8, 10, 4], look: [-10, 14, -28], fov: 32 },
  // Over the cape, close enough to read it.
  { p: 2, eye: [0.7, 1.35, 2.9], look: [0.78, 1.04, 0], fov: 31, rest: true },
  { p: 2.14, eye: [4, 2, 6], look: [0, 3, -6], fov: 42 },
  { p: 2.38, eye: [9, 8, -3], look: [0, 10, -18], fov: 27, rest: true },
  { p: 2.52, eye: [13, 10, -5], look: [-0.5, 12, -18], fov: 27 },
  { p: 2.64, eye: [13, 8, 4], look: [4, 7, -12], fov: 27, rest: true },
  // High and far back: how small he is against the sky.
  { p: 3, eye: [-6.2, 5.6, 12.4], look: [-2.6, 0.9, -6], fov: 38, rest: true },
  { p: 3.4, eye: [20, 18, 6], look: [0, 8, -42], fov: 34 },
  { p: 3.66, eye: [6, 13, 6], look: [0, 9, -30], fov: 27, rest: true },
  { p: 3.74, eye: [5, 9, 8], look: [0, 9, -30], fov: 48, rest: true },
  { p: 3.86, eye: [4, 3, 10], look: [0, 6, -40], fov: 50 },
  // From the ground up into the night.
  { p: 4, eye: [0.2, 0.45, 7.6], look: [-2.2, 4.3, -8], fov: 48, rest: true },
];
/** Seconds a blow takes to leave the camera. */
const SHAKE = 0.9;

export function CameraRig({ world }: SceneProps) {
  const path = useMemo(() => ({ p: new Vector3(), l: new Vector3() }), []);
  useFrame(({ camera, size }) => {
    const { act, saga, time: t } = world;
    const { p, l } = path;
    const i = spanAt(SHOTS, act);
    p.set(curve(SHOTS, i, act, (k) => k.eye[0]), curve(SHOTS, i, act, (k) => k.eye[1]), curve(SHOTS, i, act, (k) => k.eye[2]));
    l.set(curve(SHOTS, i, act, (k) => k.look[0]), curve(SHOTS, i, act, (k) => k.look[1]), curve(SHOTS, i, act, (k) => k.look[2]));
    p.z -= 0.3 * (0.5 - 0.5 * Math.cos(t * 0.11));
    const portrait = size.width < size.height;
    /** 1 while a section is read, 0 in the fight. */
    const still = 1 - Math.min(Math.abs(act - Math.round(act)) / 0.12, 1);
    if (portrait) {
      // A narrow frame: step back and point at the action instead of beside it.
      l.x += (l.x * 0.1 - l.x) * still;
      p.x += (p.x * 0.45 - p.x) * still;
      p.z += 2.6;
      l.y -= 0.7 * still;
    }
    let shake = 0;
    saga.since.forEach((s, n) => {
      if (s < SHAKE) shake = Math.max(shake, HITS[n].power * (1 - s / SHAKE) ** 2);
    });
    // A camera on a shoulder is never quite still.
    const sway = 0.006 * p.distanceTo(l);
    camera.position.set(
      p.x + world.pointer.x * 0.22 + 0.012 * Math.sin(t * 0.83),
      p.y + world.pointer.y * 0.12 + 0.01 * Math.sin(t * 1.07 + 1.3),
      p.z,
    );
    l.x += sway * (Math.sin(t * 0.47) + 0.4 * Math.sin(t * 1.31));
    l.y += sway * 0.6 * (Math.sin(t * 0.59 + 2) + 0.4 * Math.sin(t * 1.53));
    camera.lookAt(l);
    camera.rotateZ(shake * 0.035 * Math.sin(t * 71));
    camera.rotateX(shake * 0.03 * Math.sin(t * 83 + 1));
    const cam = camera as PerspectiveCamera;
    cam.fov = curve(SHOTS, i, act, (k) => k.fov) * (portrait ? 1 + 0.4 * (1 - still) : 1);
    cam.updateProjectionMatrix();
  });
  return null;
}
