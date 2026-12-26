import type { IUniform } from "three";
import type { Air } from "./air";

/** `vRay` is the unnormalised world direction of the pixel. */
export const SCREEN_VERT = /* glsl */ `
out vec2 vUv;
out vec3 vRay;
void main() {
  vUv = position.xy * 0.5 + 0.5;
  vec3 view = vec3(position.x / projectionMatrix[0][0], position.y / projectionMatrix[1][1], -1.0);
  vRay = transpose(mat3(viewMatrix)) * view;
  gl_Position = vec4(position.xy, 1.0, 1.0);
}`;

export const skyUniforms = (air: Air): Record<string, IUniform> => ({
  uZenith: { value: air.zenith },
  uUpper: { value: air.upper },
  uLow: { value: air.low },
  uHorizon: { value: air.horizon },
  uGlow: { value: air.glow },
  uSun: { value: air.sun },
});

/** The clear sky without discs, shared so that clouds fade into exactly what is behind them. */
export const SKY_GLSL = /* glsl */ `
uniform vec3 uZenith, uUpper, uLow, uHorizon, uGlow, uSun;
float sunNear(vec3 d) {
  vec3 q = normalize(vec3(d.x - uSun.x, (d.y - uSun.y) * 1.7, d.z - uSun.z) + uSun);
  return max(dot(q, uSun), 0.0);
}
vec3 clearSky(vec3 d) {
  float e = max(d.y, 0.0);
  vec3 c = mix(uHorizon, uLow, smoothstep(0.0, 0.18, e));
  c = mix(c, uUpper, smoothstep(0.09, 0.34, e));
  c = mix(c, uZenith, smoothstep(0.22, 0.62, e));
  float mu = sunNear(d), up = smoothstep(-0.14, 0.02, uSun.y);
  float halo = 0.24 * pow(mu, 12.0) + 0.42 * pow(mu, 70.0) + 0.3 * pow(mu, 600.0);
  return mix(c, uGlow * (1.0 + 0.7 * pow(mu, 260.0)), halo * up);
}
float dither(vec2 p) {
  return fract(52.9829189 * fract(dot(p, vec2(0.06711056, 0.00583715))));
}`;
