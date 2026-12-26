import { useFrame, useThree } from "@react-three/fiber";
import { useLayoutEffect, useRef } from "react";
import {
  BufferAttribute,
  BufferGeometry,
  CustomBlending,
  Mesh,
  OneFactor,
  OneMinusSrcAlphaFactor,
  type Camera,
  type Group,
  type Material,
  type Object3D,
  type Scene,
  type WebGLRenderer,
} from "three";
import type { Tier, World } from "../world";

/** A piece of the scene with its own GPU resources. */
export interface Rig {
  object: Object3D;
  update: (world: World, camera: Camera) => void;
  dispose: () => void;
}
export type CreateRig = (gl: WebGLRenderer, tier: Tier, scene: Scene) => Rig;

export function RigMount({ world, create }: { world: World; create: CreateRig }) {
  const group = useRef<Group>(null);
  const rig = useRef<Rig | null>(null);
  const gl = useThree((s) => s.gl);
  const scene = useThree((s) => s.scene);
  useLayoutEffect(() => {
    const parent = group.current;
    if (!parent) return;
    const made = create(gl, world.tier, scene);
    parent.add(made.object);
    rig.current = made;
    return () => {
      rig.current = null;
      parent.remove(made.object);
      made.dispose();
    };
  }, [create, gl, scene, world.tier]);
  useFrame(({ camera }) => rig.current?.update(world, camera));
  return <group ref={group} />;
}

/** Colour already multiplied by alpha, so soft edges keep their hue. */
export const premultiplied = { blending: CustomBlending, blendSrc: OneFactor, blendDst: OneMinusSrcAlphaFactor } as const;

/** One triangle that covers the screen at the far plane. */
export function createScreen(material: Material) {
  const geometry = new BufferGeometry();
  geometry.setAttribute("position", new BufferAttribute(new Float32Array([-1, -1, 0, 3, -1, 0, -1, 3, 0]), 3));
  const mesh = new Mesh(geometry, material);
  mesh.frustumCulled = false;
  return mesh;
}
