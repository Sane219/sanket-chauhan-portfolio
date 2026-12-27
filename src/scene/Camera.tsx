import { useFrame } from "@react-three/fiber";
import { useMemo } from "react";
import { PerspectiveCamera, Vector3 } from "three";
import { filmBout } from "./bout";
import { HITS } from "./saga";
import { createFrame, sampleShot } from "./shots";
import type { SceneProps } from "./world";

/** Seconds a blow takes to leave the camera. */
const SHAKE = 0.9;
/** Widest lens on a tall screen. */
const WIDEST = 80;
/** How far from the middle his chest may get, as a part of half the frame: [across, up and down]. */
const SAFE = { tall: [0.55, 0.62], wide: [0.88, 0.85] };

/** How far to turn so that something `side` off the axis at `depth` stays inside `edge`. */
const follow = (side: number, depth: number, edge: number) => {
  const angle = Math.atan2(side, depth);
  return angle - Math.min(Math.max(angle, -Math.atan(edge)), Math.atan(edge));
};

/** The operator: takes the frame from shots.ts and adds breath, nerves and blows. */
export function CameraRig({ world }: SceneProps) {
  const path = useMemo(() => ({ p: new Vector3(), l: new Vector3(), shot: createFrame(), chest: new Vector3() }), []);
  useFrame(({ camera, size }) => {
    const { act, saga, time: t } = world;
    const { p, l, shot, chest } = path;
    if (!filmBout(world, shot)) sampleShot(act, saga.hero.at, shot);
    p.fromArray(shot.eye);
    l.fromArray(shot.look);
    p.z -= 0.3 * (0.5 - 0.5 * Math.cos(t * 0.11));
    // While a section is read he breathes with the scene: a slow drift round the subject.
    p.x += 0.35 * world.bout.ease * Math.sin(t * 0.19);
    p.y += 0.12 * world.bout.ease * Math.sin(t * 0.27 + 1);
    const portrait = size.width < size.height;
    /** 1 while a section is read, 0 in the fight. */
    const still = 1 - Math.min(Math.abs(act - Math.round(act)) / 0.12, 1);
    if (portrait) {
      // A narrow frame: step back and point at the action instead of beside it.
      const h = saga.hero.at[0];
      l.x -= (l.x - h) * 0.9 * still;
      p.x -= (p.x - h) * 0.55 * still;
      // Room for the text under him, but not in a close shot, where his head would leave the frame.
      l.y -= 0.7 * still * Math.min(Math.max((p.distanceTo(l) - 3) / 4, 0), 1);
      p.z += 0.8 + 1.8 * still;
    }
    let shake = 0;
    saga.since.forEach((s, n) => {
      if (s < SHAKE) shake = Math.max(shake, HITS[n].power * (1 - s / SHAKE) ** 2);
    });
    for (const { since, power } of world.bout.clashes) if (since < SHAKE) shake = Math.max(shake, power * 0.5 * (1 - since / SHAKE) ** 2);
    // A camera on a shoulder is never quite still.
    const sway = (0.006 + 0.01 * (1 - still)) * p.distanceTo(l);
    camera.position.set(
      p.x + world.pointer.x * 0.22 + 0.012 * Math.sin(t * 0.83),
      p.y + world.pointer.y * 0.12 + 0.01 * Math.sin(t * 1.07 + 1.3),
      p.z,
    );
    l.x += sway * (Math.sin(t * 0.47) + 0.4 * Math.sin(t * 1.31));
    l.y += sway * 0.6 * (Math.sin(t * 0.59 + 2) + 0.4 * Math.sin(t * 1.53));
    camera.lookAt(l);
    const cam = camera as PerspectiveCamera;
    // A blow knocks the lens wide for a moment.
    cam.fov = Math.min(shot.fov * (portrait ? 1 + 0.25 * (1 - still) : 1) + 7 * shake, WIDEST);
    // Whatever the shape of the screen, the operator never loses him.
    const half = Math.tan((cam.fov * Math.PI) / 360);
    const [across, up] = portrait ? SAFE.tall : SAFE.wide;
    camera.updateMatrixWorld();
    camera.worldToLocal(chest.fromArray(saga.hero.at).setY(saga.hero.at[1] + 1.2));
    camera.rotateY(-follow(chest.x, -chest.z, half * (size.width / size.height) * across));
    camera.rotateX(follow(chest.y, Math.hypot(chest.x, chest.z), half * up));
    camera.rotateZ(shot.roll + shake * 0.035 * Math.sin(t * 71));
    camera.rotateX(shake * 0.03 * Math.sin(t * 83 + 1));
    cam.updateProjectionMatrix();
  });
  return null;
}
