import { Color, Vector3 } from "three";
import { createAir, sampleAir } from "../sky/air";
import type { World } from "../world";

/** Light and air shared by every effect. The uniforms point at one Air. */
export function createTones() {
  const air = createAir();
  const uniforms = {
    uLight: { value: air.light },
    uCloudSun: { value: air.cloudSun },
    uCloudSky: { value: air.cloudSky },
    uCloudGround: { value: air.cloudGround },
    uHorizon: { value: air.horizon },
    /** The gold thread, as a lamp. */
    uLampAt: { value: new Vector3() },
    uLamp: { value: new Color() },
    uLampReach: { value: 1 },
    /** Middle of the hero. */
    uHero: { value: new Vector3() },
    uTime: { value: 0 },
  };
  return {
    uniforms,
    update(world: World) {
      sampleAir(world.day, air);
      uniforms.uHero.value.fromArray(world.saga.hero.at).y += 1;
      uniforms.uTime.value = world.time;
    },
  };
}
export type Tones = ReturnType<typeof createTones>["uniforms"];

export const GOLD_GLSL = "vec3(1.0, 0.5, 0.12)";

/** Ends a fragment shader: haze, film curve on the lite tier, then colour times alpha. */
export const FINISH = /* glsl */ `
void finish(vec3 color, float alpha, float far) {
  gl_FragColor = vec4(mix(uHorizon, color, exp(-far * far * 0.0000384)), 1.0);
  #include <tonemapping_fragment>
  #include <colorspace_fragment>
  gl_FragColor = vec4(gl_FragColor.rgb * alpha, alpha);
}`;
