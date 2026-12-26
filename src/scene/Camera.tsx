import { useFrame } from "@react-three/fiber";
import { useMemo } from "react";
import { CatmullRomCurve3, PerspectiveCamera, Vector3 } from "three";
import type { SceneProps } from "./world";

/** One shot per act: where the camera is and what it looks at. */
const SHOTS: { eye: [number, number, number]; look: [number, number, number]; fov: number }[] = [
  { eye: [-1.5, 1.25, 6.2], look: [-1.35, 1.75, -4], fov: 38 },
  { eye: [5.4, 2.3, 4.6], look: [1.2, 1.2, -1.2], fov: 40 },
  { eye: [0.7, 1.35, 2.9], look: [0.75, 1.02, 0], fov: 32 },
  { eye: [-4.6, 3.4, 7.4], look: [-1.6, 1.9, -5], fov: 44 },
  { eye: [-2.2, 0.7, 8.4], look: [-1.6, 4.4, -8], fov: 48 },
];

export function CameraRig({ world }: SceneProps) {
  const path = useMemo(
    () => ({
      eye: new CatmullRomCurve3(SHOTS.map((s) => new Vector3(...s.eye)), false, "centripetal"),
      look: new CatmullRomCurve3(SHOTS.map((s) => new Vector3(...s.look)), false, "centripetal"),
      p: new Vector3(),
      l: new Vector3(),
    }),
    [],
  );
  useFrame(({ camera, size }) => {
    const u = Math.min(world.act / (SHOTS.length - 1), 1);
    path.eye.getPoint(u, path.p);
    path.look.getPoint(u, path.l);
    const portrait = size.width < size.height;
    if (portrait) {
      path.l.x *= 0.1;
      path.p.x *= 0.45;
      path.p.z += 2.6;
      path.l.y -= 0.7;
    }
    camera.position.set(path.p.x + world.pointer.x * 0.22, path.p.y + world.pointer.y * 0.12, path.p.z);
    camera.lookAt(path.l);
    const i = Math.min(Math.floor(world.act), SHOTS.length - 2);
    const cam = camera as PerspectiveCamera;
    cam.fov = SHOTS[i].fov + (SHOTS[i + 1].fov - SHOTS[i].fov) * (world.act - i);
    cam.updateProjectionMatrix();
  });
  return null;
}
