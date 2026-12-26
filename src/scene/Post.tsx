import { useFrame, useThree } from "@react-three/fiber";
import { Bloom, EffectComposer, SMAA, ToneMapping } from "@react-three/postprocessing";
import { BlendFunction, Effect, EffectAttribute, ToneMappingMode } from "postprocessing";
import { useEffect, useMemo } from "react";
import { HalfFloatType, Uniform, Vector3, type Camera } from "three";
import { createAir, sampleAir } from "./sky/air";
import type { SceneProps, World } from "./world";

/** Light spilling past whatever stands in front of the sun. Runs on scene light, before tone mapping. */
const SHAFTS = /* glsl */ `
uniform vec3 sun;
uniform vec3 tint;
void mainImage(const in vec4 inputColor, const in vec2 uv, const in float depth, out vec4 outputColor) {
  outputColor = inputColor;
  if (sun.z < 0.01) return;
  vec2 path = sun.xy - uv;
  vec2 round = vec2(aspect, 1.0);
  float jitter = fract(52.9829189 * fract(dot(gl_FragCoord.xy, vec2(0.06711056, 0.00583715))));
  float light = 0.0;
  for (int i = 0; i < 14; i++) {
    vec2 at = uv + path * (float(i) + jitter) / 14.0 * 0.92;
    float open = step(0.99999, readDepth(at));
    light += open * exp(-dot((at - sun.xy) * round, (at - sun.xy) * round) * 26.0);
  }
  float reach = exp(-length(path * round) * 2.1);
  outputColor.rgb += tint * light / 14.0 * reach * sun.z * step(depth, 0.99999) * 0.15;
  outputColor.rgb += tint * light / 14.0 * reach * sun.z * 0.05;
}`;

class Shafts extends Effect {
  private readonly sun = new Uniform(new Vector3());
  private readonly air = createAir();
  constructor() {
    super("Shafts", SHAFTS, { attributes: EffectAttribute.DEPTH, blendFunction: BlendFunction.SET });
    this.uniforms.set("sun", this.sun);
    this.uniforms.set("tint", new Uniform(this.air.glow));
  }
  aim(world: World, camera: Camera) {
    sampleAir(world.day, this.air);
    const at = this.sun.value.copy(this.air.sun).multiplyScalar(500).add(camera.position).project(camera);
    const ahead = at.z < 1;
    const off = Math.max(Math.abs(at.x), Math.abs(at.y));
    const risen = Math.min(Math.max((this.air.sun.y + 0.03) / 0.08, 0), 1);
    at.set(at.x * 0.5 + 0.5, at.y * 0.5 + 0.5, ahead ? risen * Math.min(Math.max((1.5 - off) / 0.5, 0), 1) : 0);
  }
}

/** Keeps lit reds crimson instead of orange, lifts the deepest shadows to violet, darkens the corners. */
const GRADE = /* glsl */ `
void mainImage(const in vec4 inputColor, const in vec2 uv, out vec4 outputColor) {
  vec3 c = inputColor.rgb;
  float grey = dot(c, vec3(0.2126, 0.7152, 0.0722));
  float red = smoothstep(0.12, 0.45, (c.r - max(c.g, c.b)) / max(c.r, 1e-3));
  float orange = clamp((c.g - c.b) / max(c.r, 1e-3), 0.0, 1.0);
  c = mix(vec3(grey), c, 1.05 + 0.12 * red);
  c.g -= c.g * red * 0.16 * (1.0 - smoothstep(0.1, 0.3, orange));
  c = max(c, 0.0);
  c += vec3(0.010, 0.006, 0.020) * (1.0 - smoothstep(0.0, 0.16, grey));
  vec2 q = (uv - 0.5) * vec2(min(aspect, 1.6) / 1.6, 1.0);
  c *= 1.0 - 0.30 * smoothstep(0.28, 0.85, length(q));
  outputColor = vec4(c, inputColor.a);
}`;
class Grade extends Effect {
  constructor() {
    super("Grade", GRADE, { blendFunction: BlendFunction.SET });
  }
}

const WINDOW = 120;

/**
 * Lowers the resolution when a third of the last two seconds ran long, and climbs back
 * when a whole window is smooth. A lone hitch says nothing about the GPU, so it is ignored.
 */
class Governor {
  private scale = 1;
  private frames = 0;
  private slow = 0;
  private calm = 0;
  /** The canvas goes back to full resolution on a resize, so the count starts over with it. */
  reset() {
    this.scale = 1;
    this.frames = this.slow = this.calm = 0;
  }
  push(dt: number): number | null {
    if (dt > 0.021) this.slow++;
    if (++this.frames < WINDOW) return null;
    const { slow } = this;
    this.frames = this.slow = 0;
    this.calm = slow <= 2 ? this.calm + 1 : 0;
    if (slow > WINDOW / 3 && this.scale > 0.55) return (this.scale = Math.max(this.scale * 0.85, 0.55));
    if (this.calm >= 6 && this.scale < 1) {
      this.calm = 0;
      return (this.scale = Math.min(this.scale * 1.08, 1));
    }
    return null;
  }
}

interface PostProps extends SceneProps {
  /** False while the scene is still loading, when slow frames say nothing about the GPU. */
  shown: boolean;
}

function Stack({ world, shown }: PostProps) {
  const camera = useThree((s) => s.camera);
  const shafts = useMemo(() => new Shafts(), []);
  const grade = useMemo(() => new Grade(), []);
  useEffect(
    () => () => {
      shafts.dispose();
      grade.dispose();
    },
    [shafts, grade],
  );
  const setDpr = useThree((s) => s.setDpr);
  const governor = useMemo(() => new Governor(), []);
  const size = useThree((s) => s.size);
  useEffect(() => governor.reset(), [governor, size]);
  useFrame(() => {
    shafts.aim(world, camera);
    const scale = shown ? governor.push(world.dt) : null;
    if (scale) setDpr(Math.max(Math.min(devicePixelRatio, 1.5) * scale, 0.75));
  });
  return (
    <EffectComposer multisampling={0} frameBufferType={HalfFloatType}>
      <primitive object={shafts} dispose={null} />
      <Bloom mipmapBlur luminanceThreshold={1.7} luminanceSmoothing={0.6} intensity={0.4} radius={0.72} />
      <ToneMapping mode={ToneMappingMode.NEUTRAL} />
      <primitive object={grade} dispose={null} />
      <SMAA />
    </EffectComposer>
  );
}

/** Lens and film. The lite tier skips it, and three tone maps the canvas directly instead. */
export const Post = ({ world, shown }: PostProps) => (world.tier === "full" ? <Stack world={world} shown={shown} /> : null);
