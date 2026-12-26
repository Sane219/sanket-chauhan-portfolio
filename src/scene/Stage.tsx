import { advance, Canvas } from "@react-three/fiber";
import { Suspense, useState } from "react";
import { NeutralToneMapping } from "three";
import { CameraRig } from "./Camera";
import { Cape } from "./cape/Cape";
import { Hero } from "./hero/Hero";
import { Keycaps } from "./keycaps/Keycaps";
import { Post } from "./Post";
import { Clouds } from "./sky/Clouds";
import { Signal } from "./sky/Signal";
import { Sky } from "./sky/Sky";
import { createHeroBody, type World } from "./world";

export interface StageProps {
  world: World;
  onReady: (draw: (seconds: number) => void) => void;
  onLost: () => void;
}

/** `?only=cape,sky` mounts a subset, so each module can be worked on alone. */
const only = new URLSearchParams(location.search).get("only")?.split(",");
const shows = (name: string) => !only || only.includes(name);

export default function Stage({ world, onReady, onLost }: StageProps) {
  const [body] = useState(createHeroBody);
  return (
    <Canvas
      frameloop="never"
      shadows="percentage"
      dpr={world.tier === "full" ? [1, 1.5] : 1}
      camera={{ fov: 38, near: 0.1, far: 900, position: [-1.5, 1.25, 6.2] }}
      gl={{ antialias: world.tier === "lite", powerPreference: "high-performance", toneMapping: NeutralToneMapping }}
      onCreated={({ gl }) => {
        gl.domElement.addEventListener("webglcontextlost", (e) => {
          e.preventDefault();
          onLost();
        });
        onReady((seconds) => advance(seconds));
      }}
    >
      <CameraRig world={world} />
      {shows("sky") && <Sky world={world} />}
      {shows("clouds") && <Clouds world={world} />}
      {shows("signal") && <Signal world={world} />}
      <Suspense fallback={null}>
        {shows("keycaps") && <Keycaps world={world} />}
        {shows("hero") && <Hero world={world} body={body} />}
        {shows("cape") && <Cape world={world} body={body} />}
      </Suspense>
      <Post world={world} />
    </Canvas>
  );
}
