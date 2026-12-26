import { useFrame } from "@react-three/fiber";
import { useMemo } from "react";
import { CatmullRomCurve3, PerspectiveCamera, Vector3 } from "three";
import type { SceneProps } from "./world";

interface Shot {
  eye: [number, number, number];
  look: [number, number, number];
  fov: number;
  /** Where the camera slowly travels while the shot holds, metres. */
  drift: [number, number, number];
}
/** One shot per act, framed so the hero stays clear of the text. */
const SHOTS: Shot[] = [
  // Low and close behind him, sun at his shoulder.
  { eye: [-1.75, 0.5, 5.1], look: [-1.5, 1.95, -4], fov: 36, drift: [0.12, 0.05, -0.35] },
  // Long lens from the side: his profile against the towers.
  { eye: [8.6, 1.25, 6.4], look: [2.05, 1.3, -1.2], fov: 25, drift: [-0.4, 0.06, 0.25] },
  // Over the cape, close enough to read it.
  { eye: [0.7, 1.35, 2.9], look: [0.78, 1.04, 0], fov: 31, drift: [0.03, 0.03, -0.08] },
  // High and far back: how small he is against the sky.
  { eye: [-6.2, 5.6, 12.4], look: [-2.6, 0.9, -6], fov: 38, drift: [0.6, -0.25, -0.9] },
  // From the ground up into the night.
  { eye: [0.2, 0.45, 7.6], look: [-2.2, 4.3, -8], fov: 48, drift: [0.15, 0.06, -0.3] },
];
const vectors = (key: "eye" | "look" | "drift") => SHOTS.map((s) => new Vector3(...s[key]));

export function CameraRig({ world }: SceneProps) {
  const path = useMemo(
    () => ({
      eye: new CatmullRomCurve3(vectors("eye"), false, "centripetal"),
      look: new CatmullRomCurve3(vectors("look"), false, "centripetal"),
      drift: vectors("drift"),
      p: new Vector3(),
      l: new Vector3(),
      d: new Vector3(),
      last: 0,
      roll: 0,
    }),
    [],
  );
  useFrame(({ camera, size }) => {
    const u = Math.min(world.act / (SHOTS.length - 1), 1);
    path.eye.getPoint(u, path.p);
    path.look.getPoint(u, path.l);
    const i = Math.min(Math.floor(world.act), SHOTS.length - 2);
    const between = world.act - i;
    const t = world.time;
    path.p.addScaledVector(path.d.copy(path.drift[i]).lerp(path.drift[i + 1], between), 0.5 - 0.5 * Math.cos(t * 0.11));
    const portrait = size.width < size.height;
    if (portrait) {
      path.l.x *= 0.1;
      path.p.x *= 0.45;
      path.p.z += 2.6;
      path.l.y -= 0.7;
    }
    // A camera on a shoulder is never quite still.
    const sway = 0.006 * path.p.distanceTo(path.l);
    camera.position.set(
      path.p.x + world.pointer.x * 0.22 + 0.012 * Math.sin(t * 0.83),
      path.p.y + world.pointer.y * 0.12 + 0.01 * Math.sin(t * 1.07 + 1.3),
      path.p.z,
    );
    path.l.x += sway * (Math.sin(t * 0.47) + 0.4 * Math.sin(t * 1.31));
    path.l.y += sway * 0.6 * (Math.sin(t * 0.59 + 2) + 0.4 * Math.sin(t * 1.53));
    camera.lookAt(path.l);
    // It leans into a move and levels out as it lands.
    const speed = world.dt > 0 ? (world.act - path.last) / world.dt : 0;
    path.last = world.act;
    path.roll += (Math.max(Math.min(speed * 0.05, 0.05), -0.05) - path.roll) * (1 - Math.exp(-3 * world.dt));
    camera.rotateZ(path.roll);
    const cam = camera as PerspectiveCamera;
    cam.fov = SHOTS[i].fov + (SHOTS[i + 1].fov - SHOTS[i].fov) * between;
    cam.updateProjectionMatrix();
  });
  return null;
}
