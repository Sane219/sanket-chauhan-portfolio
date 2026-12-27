import { useFrame } from "@react-three/fiber";
import { Bloom, DepthOfField, EffectComposer, SMAA, ToneMapping } from "@react-three/postprocessing";
import { BlendFunction, Effect, EffectAttribute, ToneMappingMode, type DepthOfFieldEffect } from "postprocessing";
import { useEffect, useMemo, useRef } from "react";
import { HalfFloatType, Uniform } from "three";

/** What the camera tells the lens each frame. */
export interface Focus {
  distance: number;
  /** 0 sharp everywhere, 1 shallow. */
  shallow: number;
  veil: number;
  /** Clock of the film grain. It stands still while motion is paused. */
  time: number;
  /** How fast the flight is going, 0..1. */
  rush: number;
}

const FILM = /* glsl */ `
uniform float clock, veil, rush;
float speck(vec2 p) { return fract(sin(dot(p, vec2(12.9898, 78.233))) * 43758.5453); }
void mainImage(const in vec4 inputColor, const in vec2 uv, out vec4 outputColor) {
  vec2 q = uv - 0.5;
  vec3 c = inputColor.rgb;
  /* At speed the edge of the frame streaks towards the middle. */
  float edge = smoothstep(0.12, 0.7, length(q)) * rush;
  if (edge > 0.01) {
    vec3 sum = c; float n = 1.0;
    float wobble = speck(gl_FragCoord.xy + clock);
    for (int i = 1; i < 9; i++) { sum += texture2D(inputBuffer, uv - q * edge * 0.17 * (float(i) + wobble) / 9.0).rgb; n += 1.0; }
    c = sum / n;
  }
  c = pow(clamp(c, 0.0, 1.0), vec3(0.4545));
  c = pow(mix(c, c * c * (3.0 - 2.0 * c), 0.3), vec3(2.2));
  float grey = dot(c, vec3(0.2126, 0.7152, 0.0722));
  c = max(mix(vec3(grey), c, 1.08), 0.0);
  c *= mix(vec3(0.9, 0.98, 1.12), vec3(1.04, 1.0, 0.95), smoothstep(0.0, 0.35, grey));
  c *= 1.0 - 0.5 * smoothstep(0.32, 0.95, length(q * vec2(1.05, 0.9)));
  /* One scale burns away into the next from the middle outwards. */
  float burn = smoothstep(0.0, 0.5, veil * 1.7 - length(q));
  float rim = burn * (1.0 - burn) * 4.0;
  c = mix(c, vec3(1.0, 0.72, 0.42), burn) + vec3(1.0, 0.36, 0.07) * rim * 0.7;
  float grain = speck(floor(gl_FragCoord.xy) + clock) - 0.5;
  outputColor = vec4(max(c + c * grain * 0.11 + grain * 0.002, 0.0), 1.0);
}`;
class Film extends Effect {
  constructor() {
    // A pass of its own, so the streaks read the finished picture.
    super("Film", FILM, { attributes: EffectAttribute.CONVOLUTION, blendFunction: BlendFunction.SET, uniforms: new Map([["clock", new Uniform(0)], ["veil", new Uniform(0)], ["rush", new Uniform(0)]]) });
  }
  roll(focus: Focus) {
    this.uniforms.get("clock")!.value = (Math.floor(focus.time * 24) % 97) * 1.37;
    this.uniforms.get("veil")!.value = focus.veil;
    this.uniforms.get("rush")!.value = focus.rush;
  }
}

export function Lens({ focus }: { focus: Focus }) {
  const film = useMemo(() => new Film(), []);
  const blur = useRef<DepthOfFieldEffect>(null);
  useEffect(() => () => film.dispose(), [film]);
  useFrame(() => {
    film.roll(focus);
    if (!blur.current) return;
    blur.current.cocMaterial.focusDistance = focus.distance;
    blur.current.cocMaterial.focusRange = focus.distance * 1.15 + 0.6;
    blur.current.bokehScale = 3.4 * focus.shallow;
  });
  return (
    <EffectComposer multisampling={0} frameBufferType={HalfFloatType}>
      <DepthOfField ref={blur} worldFocusRange={8} bokehScale={3} resolutionScale={0.5} />
      <Bloom mipmapBlur luminanceThreshold={1} luminanceSmoothing={0.4} intensity={0.8} radius={0.74} />
      <ToneMapping mode={ToneMappingMode.AGX} />
      <primitive object={film} dispose={null} />
      <SMAA />
    </EffectComposer>
  );
}
