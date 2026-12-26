import { useFrame, useThree } from "@react-three/fiber";
import { Bloom, DepthOfField, EffectComposer, SMAA, ToneMapping } from "@react-three/postprocessing";
import { BlendFunction, DepthOfFieldEffect, Effect, EffectAttribute, ToneMappingMode } from "postprocessing";
import { useEffect, useMemo, useRef } from "react";
import { HalfFloatType, MathUtils, Uniform, Vector3, type Camera } from "three";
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
  outputColor.rgb += tint * light / 14.0 * reach * sun.z * step(depth, 0.99999) * 0.3;
  outputColor.rgb += tint * light / 14.0 * reach * sun.z * 0.08;

  /* What a bright sun does inside a lens: a flat streak and a few faint ghosts across the middle. */
  float seen = 0.0;
  for (int i = 0; i < 5; i++) {
    float a = float(i) * 1.2566;
    seen += step(0.99999, readDepth(sun.xy + vec2(cos(a), sin(a)) * vec2(0.008 / aspect, 0.008))) * 0.2;
  }
  seen *= sun.z;
  if (seen > 0.0) {
    vec2 off = (uv - sun.xy) * round;
    outputColor.rgb += tint * vec3(0.75, 0.85, 1.25) * seen * 0.16 * exp(-abs(off.y) * 260.0) * exp(-abs(off.x) * 3.2);
    vec2 axis = (vec2(0.5) - sun.xy) * round;
    for (int i = 0; i < 4; i++) {
      float k = 0.55 + float(i) * 0.42;
      float size = 0.018 + 0.021 * float((i * 2) % 3);
      float r = length(off - axis * k) / size;
      vec3 coat = i % 2 == 0 ? vec3(0.4, 0.9, 0.7) : vec3(1.0, 0.55, 0.75);
      outputColor.rgb += tint * coat * seen * 0.012 * smoothstep(1.0, 0.82, r) * (0.35 + 0.65 * smoothstep(0.55, 1.0, r));
    }
  }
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

/** The film: contrast with cool shadows and warm lights, red kept crimson, dark corners, grain. */
const GRADE = /* glsl */ `
uniform float clock;
float speck(vec2 p) { return fract(sin(dot(p, vec2(12.9898, 78.233))) * 43758.5453); }
void mainImage(const in vec4 inputColor, const in vec2 uv, out vec4 outputColor) {
  vec3 c = clamp(inputColor.rgb, 0.0, 1.0);
  c = pow(c, vec3(1.0 / 2.2));
  c = mix(c, c * c * (3.0 - 2.0 * c), 0.62);
  c = pow(c, vec3(2.2));
  float grey = dot(c, vec3(0.2126, 0.7152, 0.0722));
  float red = smoothstep(0.12, 0.45, (c.r - max(c.g, c.b)) / max(c.r, 1e-3));
  float orange = clamp((c.g - c.b) / max(c.r, 1e-3), 0.0, 1.0);
  c = max(mix(vec3(grey), c, 1.34 + 0.12 * red), 0.0);
  c.g -= c.g * red * 0.2 * (1.0 - smoothstep(0.1, 0.3, orange));
  c *= mix(vec3(0.90, 0.98, 1.12), vec3(1.05, 1.0, 0.94), smoothstep(0.0, 0.4, grey));
  vec2 q = (uv - 0.5) * vec2(min(aspect, 1.6) / 1.6, 1.0);
  c *= 1.0 - 0.42 * smoothstep(0.25, 0.9, length(q));
  vec2 cell = floor(gl_FragCoord.xy);
  float grain = speck(cell + clock) + speck(cell * 1.7 + clock + 9.0) - 1.0;
  c += c * grain * 0.075 * (1.0 - 0.6 * grey) + grain * 0.0012;
  outputColor = vec4(max(c, 0.0), inputColor.a);
}`;
class Grade extends Effect {
  private readonly clock = new Uniform(0);
  constructor() {
    super("Grade", GRADE, { blendFunction: BlendFunction.SET });
    this.uniforms.set("clock", this.clock);
  }
  /** New grain 24 times a second, like frames of film. */
  roll(seconds: number) {
    this.clock.value = (Math.floor(seconds * 24) % 97) * 1.37;
  }
}

/** The camera focuses on the hero. */
const CHEST = new Vector3(0, 1.3, 0);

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
  const lens = useRef<DepthOfFieldEffect>(null);
  const setDpr = useThree((s) => s.setDpr);
  const governor = useMemo(() => new Governor(), []);
  const size = useThree((s) => s.size);
  useEffect(() => governor.reset(), [governor, size]);
  useFrame(() => {
    shafts.aim(world, camera);
    grade.roll(world.time);
    if (lens.current) {
      lens.current.cocMaterial.focusDistance = camera.position.distanceTo(CHEST);
      // Stars must stay points, so the lens stops down as night falls.
      lens.current.bokehScale = 2.6 - 2.3 * MathUtils.smoothstep(world.day, 0.76, 0.9);
    }
    const scale = shown ? governor.push(world.dt) : null;
    if (scale) setDpr(Math.max(Math.min(devicePixelRatio, 1.5) * scale, 0.75));
  });
  return (
    <EffectComposer multisampling={0} frameBufferType={HalfFloatType}>
      <primitive object={shafts} dispose={null} />
      <DepthOfField ref={lens} worldFocusRange={16} bokehScale={2.6} resolutionScale={0.5} />
      <Bloom mipmapBlur luminanceThreshold={1.1} luminanceSmoothing={0.7} intensity={0.5} radius={0.8} />
      <ToneMapping mode={ToneMappingMode.AGX} />
      <primitive object={grade} dispose={null} />
      <SMAA />
    </EffectComposer>
  );
}

/** Lens and film. The lite tier skips it, and three tone maps the canvas directly instead. */
export const Post = ({ world, shown }: PostProps) => (world.tier === "full" ? <Stack world={world} shown={shown} /> : null);
