import { Color, Vector3 } from "three";

/** What the time of day decides. Every colour is scene light, exposed for the camera. */
export interface Air {
  /** Towards the sun disc, unit length. */
  sun: Vector3;
  /** Towards the moon disc, unit length. */
  moon: Vector3;
  /** Towards whichever of the two lights the scene, unit length. */
  light: Vector3;
  lightColor: Color;
  lightPower: number;
  hemiSky: Color;
  hemiGround: Color;
  hemiPower: number;
  /** Air far away in front of the camera, for fog. */
  horizon: Color;
  /** Direct light as a cloud receives it, power included. */
  cloudSun: Color;
  /** Skylight falling on a cloud from above, and the dimmer light from the cloud sea below. */
  cloudSky: Color;
  cloudGround: Color;
  /** The sun as the lens sees it: its colour, at most 1. */
  glow: Color;
  /** Multiplies the raw radiance of the atmosphere model. */
  exposure: number;
  /** 0 by day, 1 once the stars are out. */
  night: number;
}

/** Earth's air. Distances in km, densities per km. */
const GROUND = 6360;
const TOP = 6420;
const EYE = GROUND + 2.6;
const RAYLEIGH = [0.005802, 0.013558, 0.0331];
const OZONE = [0.00065, 0.001881, 0.000085];
const MIE = 0.0055;
const MIE_LOST = 0.0062;
const MIE_G = 0.78;
const SUN_POWER = 20;
/** Light that has bounced more than once, as a share of the sunlight at that height. */
const BOUNCED = 0.055;

const glsl = (v: number[]) => `vec3(${v.join(", ")})`;

/** Radiance of clear air along a ray. The TypeScript below is the same model, for the few colours the lights need. */
export const ATMOSPHERE_GLSL = /* glsl */ `
const float GROUND = ${GROUND.toFixed(1)}, TOP = ${TOP.toFixed(1)}, EYE = ${EYE.toFixed(1)};
float leave(vec3 o, vec3 d, float r) {
  float b = dot(o, d);
  return -b + sqrt(max(b * b - dot(o, o) + r * r, 0.0));
}
vec3 density(float h) { return vec3(exp(-h / 8.0), exp(-h / 1.2), max(1.0 - abs(h - 25.0) / 15.0, 0.0)); }
vec3 lost(vec3 depth) { return exp(-(${glsl(RAYLEIGH)} * depth.x + ${MIE_LOST} * depth.y + ${glsl(OZONE)} * depth.z)); }
vec3 toSun(vec3 p, vec3 sun) {
  float b = dot(p, sun);
  float low = sqrt(max(dot(p, p) - b * b, 0.0));
  float open = b > 0.0 ? 1.0 : smoothstep(GROUND - 6.0, GROUND + 6.0, low);
  float far = leave(p, sun, TOP);
  vec3 depth = vec3(0.0);
  for (int i = 0; i < 8; i++) {
    float a = float(i) / 8.0, z = float(i + 1) / 8.0;
    float t = far * (a * a + z * z) * 0.5;
    depth += density(max(length(p + sun * t) - GROUND, 0.0)) * far * (z * z - a * a);
  }
  return lost(depth) * open;
}
vec3 atmosphere(vec3 d, vec3 sun) {
  vec3 o = vec3(0.0, EYE, 0.0);
  float far = leave(o, d, TOP);
  float mu = dot(d, sun);
  float rayleigh = 0.0596831 * (1.0 + mu * mu);
  float g = ${MIE_G};
  float mie = 0.1193662 * (1.0 - g * g) * (1.0 + mu * mu) / ((2.0 + g * g) * pow(max(1.0 + g * g - 2.0 * g * mu, 1e-4), 1.5));
  vec3 depth = vec3(0.0), sum = vec3(0.0);
  for (int i = 0; i < 28; i++) {
    float a = float(i) / 28.0, z = float(i + 1) / 28.0;
    float t = far * (a * a + z * z) * 0.5, dt = far * (z * z - a * a);
    vec3 p = o + d * t;
    vec3 here = density(max(length(p) - GROUND, 0.0));
    vec3 through = lost(depth + here * dt * 0.5);
    vec3 light = toSun(p, sun);
    vec3 air = ${glsl(RAYLEIGH)} * here.x;
    sum += through * dt * (light * (air * rayleigh + ${MIE} * here.y * mie) + ${BOUNCED} * toSun(normalize(p) * (GROUND + 12.0), normalize(sun + vec3(0.0, 0.1, 0.0))) * (air + ${MIE} * here.y));
    depth += here * dt;
  }
  return sum * ${SUN_POWER.toFixed(1)};
}`;

type Rgb = [number, number, number];
const hypot = (x: number, y: number) => Math.sqrt(x * x + y * y);
const ramp = (from: number, to: number, x: number) => {
  const t = Math.min(Math.max((x - from) / (to - from), 0), 1);
  return t * t * (3 - 2 * t);
};
/** Optical depths along a ray, in the plane that holds the ray and the centre of the Earth. */
const depthTo = (r: number, up: number, steps: number): Rgb => {
  const b = r * up;
  const far = -b + Math.sqrt(Math.max(b * b - r * r + TOP * TOP, 0));
  const flat = Math.sqrt(Math.max(1 - up * up, 0));
  const depth: Rgb = [0, 0, 0];
  for (let i = 0; i < steps; i++) {
    const a = (i / steps) ** 2;
    const z = ((i + 1) / steps) ** 2;
    const t = (far * (a + z)) / 2;
    const h = Math.max(hypot(flat * t, r + up * t) - GROUND, 0);
    const dt = far * (z - a);
    depth[0] += Math.exp(-h / 8) * dt;
    depth[1] += Math.exp(-h / 1.2) * dt;
    depth[2] += Math.max(1 - Math.abs(h - 25) / 15, 0) * dt;
  }
  return depth;
};
const lost = (d: Rgb) => [0, 1, 2].map((c) => Math.exp(-(RAYLEIGH[c] * d[0] + MIE_LOST * d[1] + OZONE[c] * d[2]))) as Rgb;
const sunlightAt = (r: number, up: number): Rgb => {
  const low = r * Math.sqrt(Math.max(1 - up * up, 0));
  const open = up > 0 ? 1 : ramp(GROUND - 6, GROUND + 6, low);
  const light = lost(depthTo(r, up, 8));
  return [light[0] * open, light[1] * open, light[2] * open];
};
const radiance = (d: Vector3, sun: Vector3): Rgb => {
  const b = EYE * d.y;
  const far = -b + Math.sqrt(b * b - EYE * EYE + TOP * TOP);
  const mu = d.dot(sun);
  const rayleigh = 0.0596831 * (1 + mu * mu);
  const mie = (0.1193662 * (1 - MIE_G ** 2) * (1 + mu * mu)) / ((2 + MIE_G ** 2) * (1 + MIE_G ** 2 - 2 * MIE_G * mu) ** 1.5);
  const depth: Rgb = [0, 0, 0];
  const sum: Rgb = [0, 0, 0];
  const steps = 14;
  const bounced = sunlightAt(GROUND + 12, Math.min(sun.y + 0.1, 1));
  for (let i = 0; i < steps; i++) {
    const a = (i / steps) ** 2;
    const z = ((i + 1) / steps) ** 2;
    const t = (far * (a + z)) / 2;
    const dt = far * (z - a);
    const x = d.x * t;
    const y = EYE + d.y * t;
    const w = d.z * t;
    const r = Math.sqrt(x * x + y * y + w * w);
    const h = Math.max(r - GROUND, 0);
    const here: Rgb = [Math.exp(-h / 8), Math.exp(-h / 1.2), Math.max(1 - Math.abs(h - 25) / 15, 0)];
    const through = lost([depth[0] + (here[0] * dt) / 2, depth[1] + (here[1] * dt) / 2, depth[2] + (here[2] * dt) / 2]);
    const light = sunlightAt(r, (x * sun.x + y * sun.y + w * sun.z) / r);
    for (let c = 0; c < 3; c++) {
      const air = RAYLEIGH[c] * here[0];
      sum[c] += through[c] * dt * (light[c] * (air * rayleigh + MIE * here[1] * mie) + BOUNCED * bounced[c] * (air + MIE * here[1]));
      depth[c] += here[c] * dt;
    }
  }
  return [sum[0] * SUN_POWER, sum[1] * SUN_POWER, sum[2] * SUN_POWER];
};

/** [day, azimuth from -Z towards +X, elevation], degrees. */
const SUN_PATH: [number, number, number][] = [
  [0, 3.2, 2.8],
  [0.4, 82, 38],
  [0.75, -19, 1.6],
  [0.87, -17, -5],
  [1, -18, -16],
];

const aim = (azimuth: number, elevation: number, out: Vector3) => {
  const a = (azimuth * Math.PI) / 180;
  const e = (elevation * Math.PI) / 180;
  return out.set(Math.sin(a) * Math.cos(e), Math.sin(e), -Math.cos(a) * Math.cos(e));
};

/** Moonlit air. The sun model alone would leave the night black. */
export const NIGHT_SKY = { zenith: [0.006, 0.011, 0.03] as Rgb, horizon: [0.03, 0.048, 0.092] as Rgb };
const MOONLIGHT: Rgb = [0.5, 0.68, 1];

const AHEAD = [aim(-40, 3, new Vector3()), aim(35, 3, new Vector3()), aim(70, 6, new Vector3())];
const OVERHEAD = [aim(0, 70, new Vector3()), aim(120, 32, new Vector3()), aim(240, 32, new Vector3())];
const mean = (rays: Vector3[], sun: Vector3): Rgb => {
  const sum: Rgb = [0, 0, 0];
  for (const ray of rays) radiance(ray, sun).forEach((v, c) => (sum[c] += v / rays.length));
  return sum;
};
const luma = (c: Rgb) => 0.2126 * c[0] + 0.7152 * c[1] + 0.0722 * c[2];

export const createAir = (): Air => ({
  sun: new Vector3(),
  moon: aim(-15, 25, new Vector3()),
  light: new Vector3(),
  lightColor: new Color(),
  lightPower: 0,
  hemiSky: new Color(),
  hemiGround: new Color(),
  hemiPower: 1,
  horizon: new Color(),
  cloudSun: new Color(),
  cloudSky: new Color(),
  cloudGround: new Color(),
  glow: new Color(),
  exposure: 1,
  night: 0,
});

/** Fills `out` for a time of day (world.day). Pure: each module keeps its own Air. */
export function sampleAir(day: number, out: Air): Air {
  const d = Math.min(Math.max(day, 0), 1);
  let k = 0;
  while (k < SUN_PATH.length - 2 && d > SUN_PATH[k + 1][0]) k++;
  const [from, azimuth, elevation] = SUN_PATH[k];
  const [to, nextAzimuth, nextElevation] = SUN_PATH[k + 1];
  const s = ramp(from, to, d);
  aim(azimuth + (nextAzimuth - azimuth) * s, elevation + (nextElevation - elevation) * s, out.sun);
  out.night = ramp(0.8, 0.98, d);

  const ahead = mean(AHEAD, out.sun);
  const above = mean(OVERHEAD, out.sun);
  // The camera opens up in dim light, but not all the way, so dawn and dusk stay darker than noon.
  out.exposure = 0.42 / Math.max(luma(ahead) * 0.6 + luma(above) * 0.4, 0.035) ** 0.86;
  const e = out.exposure * (1 - out.night);
  const n = out.night;
  const { zenith, horizon } = NIGHT_SKY;
  out.horizon.setRGB(ahead[0] * e + horizon[0] * n, ahead[1] * e + horizon[1] * n, ahead[2] * e + horizon[2] * n);
  out.cloudSky.setRGB(above[0] * e + zenith[0] * n * 2.2, above[1] * e + zenith[1] * n * 2.2, above[2] * e + zenith[2] * n * 2.2);

  const sunlight = sunlightAt(EYE, out.sun.y);
  const moonlit = d > 0.865;
  if (moonlit) aim(-62, 40, out.light);
  else out.light.copy(out.sun);
  const strength = moonlit ? ramp(0.865, 0.96, d) : 1 - ramp(0.79, 0.865, d);
  const source = moonlit ? MOONLIGHT : sunlight;
  const peak = Math.max(...source, 1e-4);
  out.lightColor.setRGB(source[0] / peak, source[1] / peak, source[2] / peak);
  // Direct sun is far brighter than the sky. Held back at noon so cloth and stone keep their colour.
  out.lightPower = moonlit ? 1.5 * strength : Math.min(peak * SUN_POWER * out.exposure * 0.32, 6.5) * strength;
  out.cloudSun.copy(out.lightColor).multiplyScalar(out.lightPower * (moonlit ? 0.13 : 0.3));
  out.cloudGround.copy(out.cloudSky).multiplyScalar(0.35).add(new Color().copy(out.cloudSun).multiplyScalar(0.06));
  out.glow.setRGB(sunlight[0] / Math.max(...sunlight, 1e-4), sunlight[1] / Math.max(...sunlight, 1e-4), sunlight[2] / Math.max(...sunlight, 1e-4));

  out.hemiSky.copy(out.cloudSky).lerp(out.horizon, 0.35);
  out.hemiGround.copy(out.cloudGround).lerp(out.cloudSun, 0.1);
  out.hemiPower = 1.9 + 1.5 * n;
  return out;
}
