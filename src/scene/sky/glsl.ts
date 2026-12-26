import { Color, HalfFloatType, Mesh, RepeatWrapping, Scene, ShaderMaterial, WebGLRenderTarget, type Camera, type IUniform, type WebGLRenderer } from "three";
import { ATMOSPHERE_GLSL, NIGHT_SKY, type Air } from "./air";
import { createScreen } from "./rig";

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

/** The clear sky for every direction above the horizon, finer near the horizon where colours turn fast. */
const SKY_MAP = /* glsl */ `
in vec2 vUv;
uniform vec3 uSun, uNightZenith, uNightHorizon;
uniform float uExposure, uNight;
${ATMOSPHERE_GLSL}
void main() {
  float azimuth = (vUv.x - 0.5) * 6.2831853, up = vUv.y * vUv.y;
  vec3 d = vec3(sin(azimuth) * sqrt(1.0 - up * up), up, -cos(azimuth) * sqrt(1.0 - up * up));
  vec3 dark = mix(uNightHorizon, uNightZenith, pow(up, 0.45));
  gl_FragColor = vec4(atmosphere(d, uSun) * uExposure * (1.0 - uNight) + dark * uNight, 1.0);
}`;

export interface SkyMap {
  uniform: IUniform;
  /** Redraws the map when the sun has moved. */
  update: (gl: WebGLRenderer, camera: Camera, air: Air) => void;
  dispose: () => void;
}
export function createSkyMap(): SkyMap {
  const target = new WebGLRenderTarget(256, 128, { type: HalfFloatType, depthBuffer: false, wrapS: RepeatWrapping });
  const paint = new ShaderMaterial({
    vertexShader: SCREEN_VERT,
    fragmentShader: SKY_MAP,
    depthTest: false,
    depthWrite: false,
    uniforms: {
      uSun: { value: null },
      uExposure: { value: 1 },
      uNight: { value: 0 },
      uNightZenith: { value: new Color(...NIGHT_SKY.zenith) },
      uNightHorizon: { value: new Color(...NIGHT_SKY.horizon) },
    },
  });
  const screen: Mesh = createScreen(paint);
  const scene = new Scene().add(screen);
  let drawn = NaN;
  return {
    uniform: { value: target.texture },
    update(gl, camera, air) {
      const now = air.sun.y + air.sun.x * 2 + air.night * 4;
      if (Math.abs(now - drawn) < 2e-4) return;
      drawn = now;
      paint.uniforms.uSun.value = air.sun;
      paint.uniforms.uExposure.value = air.exposure;
      paint.uniforms.uNight.value = air.night;
      const before = gl.getRenderTarget();
      gl.setRenderTarget(target);
      gl.render(scene, camera);
      gl.setRenderTarget(before);
    },
    dispose() {
      target.dispose();
      paint.dispose();
      screen.geometry.dispose();
    },
  };
}

/** Clear sky without discs, shared so that clouds fade into exactly what is behind them. */
export const SKY_GLSL = /* glsl */ `
uniform sampler2D uSky;
uniform vec3 uSun;
vec3 clearSky(vec3 d) {
  return textureLod(uSky, vec2(atan(d.x, -d.z) / 6.2831853 + 0.5, sqrt(clamp(d.y, 0.0, 1.0))), 0.0).rgb;
}
float dither(vec2 p) {
  return fract(52.9829189 * fract(dot(p, vec2(0.06711056, 0.00583715))));
}`;
