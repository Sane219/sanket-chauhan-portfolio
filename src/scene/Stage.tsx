import { advance, Canvas } from "@react-three/fiber";
import { Suspense, useState } from "react";
import { AgXToneMapping } from "three";
import { CameraRig } from "./Camera";
import { Cape } from "./cape/Cape";
import { Fx } from "./fx/Fx";
import { Hero } from "./hero/Hero";
import { Keycaps } from "./keycaps/Keycaps";
import { Null } from "./null/Null";
import { Post } from "./Post";
import { Clouds } from "./sky/Clouds";
import { Life } from "./sky/Life";
import { Signal } from "./sky/Signal";
import { Sky } from "./sky/Sky";
import { createHeroBody, type World } from "./world";

export interface StageProps {
  world: World;
  shown: boolean;
  onReady: (draw: (seconds: number) => void) => void;
  /** The hero has stone under his feet, so the scene may be shown. */
  onGrounded: () => void;
  onLost: () => void;
}

export default function Stage({ world, shown, onReady, onGrounded, onLost }: StageProps) {
  const [body] = useState(createHeroBody);
  return (
    <Canvas
      frameloop="never"
      shadows="percentage"
      dpr={world.tier === "full" ? [1, 1.5] : 1}
      camera={{ fov: 38, near: 0.1, far: 900, position: [-1.5, 1.25, 6.2] }}
      gl={{ antialias: world.tier === "lite", powerPreference: "high-performance", toneMapping: AgXToneMapping }}
      onCreated={({ gl }) => {
        gl.domElement.addEventListener("webglcontextlost", (e) => {
          e.preventDefault();
          onLost();
        });
        onReady((seconds) => advance(seconds));
      }}
    >
      <CameraRig world={world} />
      <Sky world={world} />
      <Clouds world={world} />
      <Signal world={world} />
      <Life world={world} />
      <Suspense fallback={null}>
        <Keycaps world={world} onGrounded={onGrounded} onFailed={onLost} />
        <Hero world={world} body={body} />
        <Cape world={world} body={body} />
        <Null world={world} />
        <Fx world={world} body={body} />
      </Suspense>
      <Post world={world} shown={shown} />
    </Canvas>
  );
}
