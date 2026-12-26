import { Color, Vector3 } from "three";

/** Everything the time of day decides. Colours named `*Seen` are what the eye gets; the rest are scene light. */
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
  zenith: Color;
  upper: Color;
  low: Color;
  horizon: Color;
  horizonSeen: Color;
  glow: Color;
  cloudLit: Color;
  cloudMid: Color;
  cloudShade: Color;
  /** 0 by day, 1 once the stars are out. */
  night: number;
}

type Hex = `#${string}`;
type Lab = [number, number, number];
const SKY_KEYS = ["zenith", "upper", "low", "horizon", "glow", "cloudLit", "cloudMid", "cloudShade"] as const;
const LIGHT_KEYS = ["lightColor", "hemiSky", "hemiGround"] as const;
type PaletteKey = (typeof SKY_KEYS)[number] | (typeof LIGHT_KEYS)[number];
type Palette = Record<PaletteKey, Hex> & { at: number; lightPower: number; hemiPower: number };

const PALETTES: Palette[] = [
  {
    at: 0,
    zenith: "#456aa8", upper: "#8089b8", low: "#dd9a9e", horizon: "#f6bd94", glow: "#ffd9a0",
    cloudLit: "#ffd3a8", cloudMid: "#cf8c96", cloudShade: "#5d6fa3",
    lightColor: "#ffb886", lightPower: 3.4, hemiSky: "#b3aed0", hemiGround: "#e0a794", hemiPower: 1.15,
  },
  {
    at: 0.21,
    zenith: "#3a70b8", upper: "#6b9ad0", low: "#b4c2e0", horizon: "#f4d8c6", glow: "#ffe6b8",
    cloudLit: "#fce0c4", cloudMid: "#9f9dc9", cloudShade: "#5673ae",
    lightColor: "#ffdcae", lightPower: 2.7, hemiSky: "#b0c0e4", hemiGround: "#d9c3ba", hemiPower: 1.05,
  },
  {
    at: 0.4,
    zenith: "#1d62b4", upper: "#3f8dd2", low: "#8fc3e8", horizon: "#dcebf4", glow: "#fff6de",
    cloudLit: "#f7f5ee", cloudMid: "#b4cbe4", cloudShade: "#6489bb",
    lightColor: "#fff1da", lightPower: 2.7, hemiSky: "#b5d5f2", hemiGround: "#d3dae2", hemiPower: 1,
  },
  {
    at: 0.75,
    zenith: "#2e265f", upper: "#5e3f86", low: "#b9566e", horizon: "#f08c55", glow: "#ffc27a",
    cloudLit: "#ffb27c", cloudMid: "#96527a", cloudShade: "#3a336c",
    lightColor: "#ff9450", lightPower: 3.4, hemiSky: "#8d70b4", hemiGround: "#c86a68", hemiPower: 1.3,
  },
  {
    at: 1,
    zenith: "#0c1238", upper: "#141c50", low: "#22306c", horizon: "#3a4a86", glow: "#5a6cb0",
    cloudLit: "#8ea6de", cloudMid: "#36478a", cloudShade: "#121844",
    lightColor: "#a9c2ff", lightPower: 2.4, hemiSky: "#5468b0", hemiGround: "#2b3670", hemiPower: 1.4,
  },
];

const toLab = (hex: Hex): Lab => {
  const { r, g, b } = new Color(hex);
  const l = Math.cbrt(0.4122214708 * r + 0.5363325363 * g + 0.0514459929 * b);
  const m = Math.cbrt(0.2119034982 * r + 0.6806995451 * g + 0.1073969566 * b);
  const s = Math.cbrt(0.0883024619 * r + 0.2817188376 * g + 0.6299787005 * b);
  return [
    0.2104542553 * l + 0.793617785 * m - 0.0040720468 * s,
    1.9779984951 * l - 2.428592205 * m + 0.4505937099 * s,
    0.0259040371 * l + 0.7827717662 * m - 0.808675766 * s,
  ];
};

const mixLab = (from: Lab, to: Lab, t: number, out: Color) => {
  const L = from[0] + (to[0] - from[0]) * t;
  const a = from[1] + (to[1] - from[1]) * t;
  const b = from[2] + (to[2] - from[2]) * t;
  const l = (L + 0.3963377774 * a + 0.2158037573 * b) ** 3;
  const m = (L - 0.1055613458 * a - 0.0638541728 * b) ** 3;
  const s = (L - 0.0894841775 * a - 1.291485548 * b) ** 3;
  return out.setRGB(
    Math.max(4.0767416621 * l - 3.3077115913 * m + 0.2309699292 * s, 0),
    Math.max(-1.2684380046 * l + 2.6097574011 * m - 0.3413193965 * s, 0),
    Math.max(-0.0041960863 * l - 0.7034186147 * m + 1.707614701 * s, 0),
  );
};

/** Inverts three's Neutral tone curve, so a palette colour reaches the screen as it was picked. */
const toScene = (c: Color) => {
  const peak = Math.min(Math.max(c.r, c.g, c.b), 0.97);
  if (peak > 0.76) c.multiplyScalar((0.0576 / (1 - peak) + 0.52) / peak);
  const least = Math.min(c.r, c.g, c.b);
  const toe = least < 0.04 ? Math.sqrt(least / 6.25) - least : 0.04;
  return c.setRGB(c.r + toe, c.g + toe, c.b + toe);
};

const STOPS = PALETTES.map((p) => ({
  ...p,
  lab: Object.fromEntries([...SKY_KEYS, ...LIGHT_KEYS].map((k) => [k, toLab(p[k])])) as Record<PaletteKey, Lab>,
}));

/** [day, azimuth from -Z towards +X, elevation], degrees. */
const SUN_PATH: [number, number, number][] = [
  [0, -5, 6.5],
  [0.4, 128, 52],
  [0.75, -8, 5.5],
  [0.87, -9, -7],
  [1, -9, -20],
];

const aim = (azimuth: number, elevation: number, out: Vector3) => {
  const a = (azimuth * Math.PI) / 180;
  const e = (elevation * Math.PI) / 180;
  return out.set(Math.sin(a) * Math.cos(e), Math.sin(e), -Math.cos(a) * Math.cos(e));
};
const ramp = (from: number, to: number, x: number) => {
  const t = Math.min(Math.max((x - from) / (to - from), 0), 1);
  return t * t * (3 - 2 * t);
};

export const createAir = (): Air => ({
  sun: new Vector3(),
  moon: aim(-15, 25, new Vector3()),
  light: new Vector3(),
  lightColor: new Color(),
  lightPower: 0,
  hemiSky: new Color(),
  hemiGround: new Color(),
  hemiPower: 0,
  zenith: new Color(),
  upper: new Color(),
  low: new Color(),
  horizon: new Color(),
  horizonSeen: new Color(),
  glow: new Color(),
  cloudLit: new Color(),
  cloudMid: new Color(),
  cloudShade: new Color(),
  night: 0,
});

/** Fills `out` for a time of day (world.day). Pure: each module keeps its own Air. */
export function sampleAir(day: number, out: Air): Air {
  const d = Math.min(Math.max(day, 0), 1);
  let i = 0;
  while (i < STOPS.length - 2 && d > STOPS[i + 1].at) i++;
  const a = STOPS[i];
  const b = STOPS[i + 1];
  const t = ramp(a.at, b.at, d);
  for (const key of SKY_KEYS) toScene(mixLab(a.lab[key], b.lab[key], t, out[key]));
  for (const key of LIGHT_KEYS) mixLab(a.lab[key], b.lab[key], t, out[key]);
  mixLab(a.lab.horizon, b.lab.horizon, t, out.horizonSeen);
  out.night = ramp(0.8, 0.98, d);
  out.hemiPower = a.hemiPower + (b.hemiPower - a.hemiPower) * t;

  let k = 0;
  while (k < SUN_PATH.length - 2 && d > SUN_PATH[k + 1][0]) k++;
  const [from, azimuth, elevation] = SUN_PATH[k];
  const [to, nextAzimuth, nextElevation] = SUN_PATH[k + 1];
  const s = ramp(from, to, d);
  aim(azimuth + (nextAzimuth - azimuth) * s, elevation + (nextElevation - elevation) * s, out.sun);

  const moonlit = d > 0.865;
  if (moonlit) aim(-62, 40, out.light);
  else out.light.copy(out.sun);
  const strength = moonlit ? ramp(0.865, 0.96, d) : 1 - ramp(0.79, 0.865, d);
  out.lightPower = (a.lightPower + (b.lightPower - a.lightPower) * t) * strength;
  return out;
}
