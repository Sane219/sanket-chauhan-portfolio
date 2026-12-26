import { useFrame, useThree } from "@react-three/fiber";
import { useEffect, useState } from "react";
import { HalfFloatType, WebGLRenderTarget } from "three";
import { MeshoptDecoder } from "three/examples/jsm/libs/meshopt_decoder.module.js";
import { GLTFLoader } from "three/examples/jsm/loaders/GLTFLoader.js";
import { loadPhotos } from "../keycaps/photos";
import type { SceneProps } from "../world";
import { type Colossus, createColossus } from "./colossus";

const MODEL = `${import.meta.env.BASE_URL}models/null.glb`;

/** Null, the colossus. The scene does not wait for it: he can stand on his key before it has arrived. */
export function Null({ world }: SceneProps) {
  const [colossus, setColossus] = useState<Colossus | null>(null);
  const gl = useThree((s) => s.gl);
  const scene = useThree((s) => s.scene);
  const camera = useThree((s) => s.camera);

  useEffect(() => {
    let closed = false;
    let made: Colossus | null = null;
    const photos = loadPhotos();
    const load = async () => {
      const [gltf] = await Promise.all([new GLTFLoader().setMeshoptDecoder(MeshoptDecoder).loadAsync(MODEL), photos.settled]);
      if (closed) return;
      made = createColossus(gltf, photos.uniforms, world.tier);
      for (const { value } of Object.values(photos.uniforms)) gl.initTexture(value);
      made.update(world);
      // The full tier draws into a buffer without tone mapping, which is a different program.
      const buffer = world.tier === "full" ? new WebGLRenderTarget(1, 1, { type: HalfFloatType }) : null;
      const before = gl.getRenderTarget();
      if (buffer) gl.setRenderTarget(buffer);
      const compiled = gl.compileAsync(made.mesh, camera, scene);
      gl.setRenderTarget(before);
      await compiled;
      buffer?.dispose();
      if (!closed) setColossus(made);
    };
    load().catch((error: unknown) => console.error("Null did not arrive", error));
    return () => {
      closed = true;
      setColossus(null);
      photos.dispose();
      made?.dispose();
    };
  }, [world, gl, scene, camera]);

  useFrame(() => colossus?.update(world));
  return colossus && <primitive object={colossus.mesh} />;
}
