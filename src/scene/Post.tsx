import { useFrame, useThree } from "@react-three/fiber";
import { Bloom, DepthOfField, EffectComposer, SMAA, ToneMapping } from "@react-three/postprocessing";
import { BlendFunction, DepthOfFieldEffect, Effect, EffectAttribute, ToneMappingMode } from "postprocessing";
import { useEffect, useLayoutEffect, useMemo, useRef } from "react";
import { HalfFloatType, MathUtils, ShaderChunk, Uniform, Vector3, type Camera } from "three";
import { HITS } from "./saga";
import { createAir, sampleAir } from "./sky/air";
import type { SceneProps, World } from "./world";
import { Governor } from "./governor";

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

/** The film stock: contrast with cool shadows and warm lights, red kept crimson. Both tiers are shot on it. */
const STOCK = /* glsl */ `
vec3 stock(vec3 c) {
  c = pow(clamp(c, 0.0, 1.0), vec3(1.0 / 2.2));
  c = mix(c, c * c * (3.0 - 2.0 * c), 0.62);
  c = pow(c, vec3(2.2));
  float grey = dot(c, vec3(0.2126, 0.7152, 0.0722));
  float red = smoothstep(0.12, 0.45, (c.r - max(c.g, c.b)) / max(c.r, 1e-3));
  float orange = clamp((c.g - c.b) / max(c.r, 1e-3), 0.0, 1.0);
  c = max(mix(vec3(grey), c, 1.34 + 0.12 * red), 0.0);
  c.g -= c.g * red * 0.2 * (1.0 - smoothstep(0.1, 0.3, orange));
  return c * mix(vec3(0.90, 0.98, 1.12), vec3(1.05, 1.0, 0.94), smoothstep(0.0, 0.4, grey));
}`;
/** The print: dark corners, grain and the impact frame. */
const GRADE = /* glsl */ `${STOCK}
uniform float clock;
uniform float blow;
uniform float cut;
float speck(vec2 p) { return fract(sin(dot(p, vec2(12.9898, 78.233))) * 43758.5453); }
void mainImage(const in vec4 inputColor, const in vec2 uv, out vec4 outputColor) {
  vec3 c = stock(inputColor.rgb);
  float grey = dot(c, vec3(0.2126, 0.7152, 0.0722));
  vec2 q = (uv - 0.5) * vec2(min(aspect, 1.6) / 1.6, 1.0);
  c *= 1.0 - 0.42 * smoothstep(0.25, 0.9, length(q));
  if (blow > 0.0) {
    /* The impact frame: for a moment the picture is two inks, crimson and cream. */
    float ink = smoothstep(cut - 0.03, cut + 0.05, sqrt(max(grey, 0.0)));
    c = mix(c, mix(vec3(0.20, 0.008, 0.022), vec3(0.80, 0.66, 0.47), ink), blow);
  }
  vec2 cell = floor(gl_FragCoord.xy);
  float grain = speck(cell + clock) + speck(cell * 1.7 + clock + 9.0) - 1.0;
  c += c * grain * 0.075 * (1.0 - 0.6 * grey) + grain * 0.0012;
  outputColor = vec4(max(c, 0.0), inputColor.a);
}`;
/** Seconds an impact frame lasts, and the least time between two of them. Three flashes a second is the WCAG 2.3.1 limit. */
const IMPACT = 0.07;
const REST = 1.5;
class Grade extends Effect {
  private readonly clock = new Uniform(0);
  private readonly blow = new Uniform(0);
  /** Brightness where crimson turns to cream. Higher by day, or the whole sky would be cream. */
  private readonly cut = new Uniform(0);
  private last = -Infinity;
  constructor() {
    super("Grade", GRADE, { blendFunction: BlendFunction.SET });
    this.uniforms.set("clock", this.clock);
    this.uniforms.set("blow", this.blow);
    this.uniforms.set("cut", this.cut);
  }
  /** Two inks for a moment after a heavy hit. Scrolling back and forth over a hit must never make it strobe. */
  strike({ saga, time, day }: World) {
    let amount = 0;
    for (let i = 0; i < HITS.length; i++) {
      const s = saga.since[i];
      if (HITS[i].power >= 0.8 && s < IMPACT) amount = Math.max(amount, 0.88 * (1 - (s / IMPACT) ** 3));
    }
    if (amount > 0 && this.blow.value === 0 && time - this.last < REST) return;
    if (amount > 0) this.last = time;
    this.blow.value = amount;
    this.cut.value = 0.56 - 0.34 * MathUtils.smoothstep(day, 0.6, 0.95);
  }
  /** New grain 24 times a second, like frames of film. */
  roll(seconds: number) {
    this.clock.value = (Math.floor(seconds * 24) % 97) * 1.37;
  }
}

/** Hero's chest above his place. */
const CHEST = 1.3;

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
  const chest = useMemo(() => new Vector3(), []);
  const lens = useRef<DepthOfFieldEffect>(null);
  const setDpr = useThree((s) => s.setDpr);
  const governor = useMemo(() => new Governor(), []);
  const size = useThree((s) => s.size);
  useEffect(() => governor.reset(), [governor, size]);
  useFrame(() => {
    shafts.aim(world, camera);
    grade.roll(world.time);
    grade.strike(world);
    if (lens.current) {
      // The camera focuses on the hero.
      chest.fromArray(world.saga.hero.at).y += CHEST;
      lens.current.cocMaterial.focusDistance = camera.position.distanceTo(chest);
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

/** No passes: every material on screen puts the film stock on its own colour, right after the tone curve. */
function Stock() {
  // Before the first frame, so before any of them is compiled. The hacker theme has its own look and gets three's back.
  useLayoutEffect(() => {
    const { tonemapping_pars_fragment: pars, tonemapping_fragment: main } = ShaderChunk;
    ShaderChunk.tonemapping_pars_fragment = pars + STOCK;
    ShaderChunk.tonemapping_fragment = `${main}\n#if defined( TONE_MAPPING )\n\tgl_FragColor.rgb = stock( gl_FragColor.rgb );\n#endif`;
    return () => {
      ShaderChunk.tonemapping_pars_fragment = pars;
      ShaderChunk.tonemapping_fragment = main;
    };
  }, []);
  return null;
}

/** Lens and film. The lite tier skips the lens, and three tone maps the canvas directly. */
export const Post = ({ world, shown }: PostProps) => (world.tier === "full" ? <Stack world={world} shown={shown} /> : <Stock />);
