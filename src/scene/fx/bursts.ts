import { Euler, Vector3 } from "three";
import { random } from "../keycaps/noise";
import { HITS } from "../saga";

type Vec3 = [number, number, number];

export interface Puff {
  home: Vec3;
  fly: Vec3;
  /** Metres across at birth and at the end. */
  size: [number, number];
  delay: number;
  life: number;
  /** How fast the air stops it, per second. */
  drag: number;
  /** Metres per second it climbs once stopped. */
  rise: number;
}
export interface Chip {
  home: Vec3;
  fly: Vec3;
  /** Half sizes. */
  size: Vec3;
  delay: number;
  spin: Vec3;
}
export interface Ring {
  normal: Vec3;
  /** Drop from the hit to the middle of the ring. */
  drop: number;
  reach: number;
  /** How fast it gets there, per second. */
  rate: number;
  width: number;
  lift: number;
  life: number;
  amber: number;
}
export interface Burst {
  /** Seconds until the last trace is gone. */
  life: number;
  /** Where the camera stands at the hit. Dust is drawn far to near from there. */
  eye: Vec3;
  puffs: Puff[];
  chips: Chip[];
  ring?: Ring;
  /** Amber fire inside the dust at the hit. */
  fire: number;
}

export const GRAVITY = 9.8;
/** The hero breaks this keycap. `turn` shows its top to the camera. */
export const DOOMED = { at: HITS[2].at, turn: new Euler(1.02, 0.42, 0.16, "YXZ"), top: 0.98, base: 1.36, height: 1.5, from: 2.12, pieces: 30 };

const next = random(404);
const between = (a: number, b: number) => a + (b - a) * next();
const spread = (r: number) => (next() * 2 - 1) * r;
const sphere = (): Vec3 => {
  const y = spread(1), a = between(0, Math.PI * 2), r = Math.sqrt(1 - y * y);
  return [Math.cos(a) * r, y, Math.sin(a) * r];
};
const list = <T,>(count: number, make: (i: number) => T) => Array.from({ length: count }, (_, i) => make(i));
const spin = (rate: number): Vec3 => {
  const [x, y, z] = sphere();
  return [x * rate, y * rate, z * rate];
};
/** Mostly small, a few big: broken stone never comes in one size. */
const grain = (small: number, big: number) => small + (big - small) * next() ** 3.2;
const chunk = (s: number): Vec3 => [s * between(0.7, 1.3), s * between(0.45, 0.9), s * between(0.7, 1.2)];

function stone(): Burst {
  const at = HITS[0].at;
  const eye: Vec3 = [5.5, 1.1, 7.5];
  return {
    life: 4.6, eye, fire: 0,
    puffs: [
      ...list(74, (i): Puff => {
        const a = (i / 74) * Math.PI * 2 + spread(0.08), v = between(9, 17);
        return {
          home: [at[0] + Math.cos(a) * 0.5, 0.22, at[2] + Math.sin(a) * 0.5], fly: [Math.cos(a) * v, between(0, 0.7), Math.sin(a) * v],
          size: [0.45, between(1.5, 2.7)], delay: between(0, 0.07), life: between(1.5, 3), drag: 2.1, rise: between(0.05, 0.28),
        };
      }),
      ...list(26, (): Puff => {
        const a = between(0, Math.PI * 2), v = between(0.5, 3.4);
        return {
          home: [at[0] + spread(0.7), 0.3, at[2] + spread(0.7)], fly: [Math.cos(a) * v, between(2, 11), Math.sin(a) * v],
          size: [0.8, between(2.2, 4)], delay: between(0, 0.1), life: between(2.4, 4.4), drag: 2.4, rise: between(0.1, 0.4),
        };
      }),
    ],
    chips: list(130, (i): Chip => {
      const home: Vec3 = [at[0] + spread(0.9), 0.1, at[2] + spread(0.9)];
      if (i < 16) {
        // These pass the lens: the arc is solved for a point beside the camera.
        const t = between(0.6, 1.15);
        const to: Vec3 = [eye[0] + spread(2.2), eye[1] + between(0.2, 2.2), eye[2] + spread(0.8)];
        const fly = to.map((v, k) => (v - home[k]) / t + (k === 1 ? (GRAVITY * t) / 2 : 0)) as Vec3;
        return { home, fly, size: chunk(between(0.06, 0.2)), delay: 0, spin: spin(between(3, 9)) };
      }
      const a = between(0, Math.PI * 2), v = between(0.5, 5.5);
      return { home, fly: [Math.cos(a) * v, between(2, 10.5), Math.sin(a) * v], size: chunk(grain(0.025, 0.42)), delay: 0, spin: spin(between(2, 12)) };
    }),
  };
}

function jaw(): Burst {
  const at = HITS[1].at;
  const way = new Vector3(-0.45, 0.2, -0.87).normalize();
  const cone = (v: number, wide: number): Vec3 => {
    const [x, y, z] = sphere();
    return [(way.x + x * wide) * v, (way.y + y * wide) * v, (way.z + z * wide) * v];
  };
  return {
    life: 3.4, eye: [-1, 16, -18], fire: 0,
    puffs: [
      ...list(34, (): Puff => ({
        home: [at[0] + spread(0.4), at[1] + spread(0.4), at[2] + spread(0.4)], fly: cone(between(6, 38), 0.5),
        size: [0.8, between(2.6, 6)], delay: between(0, 0.05), life: between(1.2, 2.8), drag: 3.4, rise: -0.15,
      })),
      // What the fist squeezes out sideways, back towards the lens.
      ...list(30, (): Puff => {
        const [x, y, z] = sphere(), v = between(9, 22);
        return {
          home: [...at], fly: [x * v, y * v, z * v * 0.5 + 2], size: [0.5, between(1.3, 3.2)], delay: between(0, 0.03),
          life: between(0.7, 1.7), drag: 4.2, rise: -0.3,
        };
      }),
    ],
    chips: list(170, (i): Chip => ({
      home: [at[0] + spread(0.6), at[1] + spread(0.6), at[2] + spread(0.6)],
      fly: i < 110 ? cone(between(6, 30), 0.55) : (sphere().map((v, k) => v * between(4, 13) + (k === 1 ? 2 : k === 2 ? 4 : 1)) as Vec3),
      size: chunk(grain(0.05, 0.8)), delay: 0, spin: spin(between(4, 16)),
    })),
    ring: { normal: [0.3, 0.05, 0.95], drop: 0, reach: 11, rate: 6, width: 1.8, lift: 0.6, life: 0.6, amber: 0 },
  };
}

function key(): Burst {
  const { at } = DOOMED;
  return {
    life: 3.4, eye: [13, 8, 4], fire: 0,
    puffs: list(84, (): Puff => {
      const [x, y, z] = sphere(), v = between(1.5, 11);
      return {
        home: [at[0] + x * 0.8, at[1] + y * 0.6, at[2] + z * 0.8], fly: [x * v - 0.8, y * v - 1.4, z * v + 3.2],
        size: [0.4, grain(0.8, 3.2)], delay: between(0, 0.06), life: between(1.1, 2.7), drag: 2.6, rise: -0.1,
      };
    }),
    chips: list(110, (): Chip => {
      const [x, y, z] = sphere(), v = between(2, 11);
      return {
        home: [at[0] + x * 0.6, at[1] + y * 0.5, at[2] + z * 0.6], fly: [x * v - 1, y * v + 0.5, z * v + 4.5],
        size: chunk(grain(0.02, 0.2)), delay: 0, spin: spin(between(4, 14)),
      };
    }),
  };
}

function knot(): Burst {
  const at = HITS[3].at;
  return {
    life: 5.5, eye: [5, 9, 8], fire: 1,
    puffs: [
      ...list(96, (): Puff => {
        const [x, y, z] = sphere(), v = between(5, 44);
        return {
          home: [at[0] + x * 3, at[1] + y * 4, at[2] + z * 3], fly: [x * v, y * v + 3, z * v],
          size: [4.2, grain(6, 16)], delay: between(0, 0.16), life: between(2.2, 5), drag: 2, rise: -0.6,
        };
      }),
      ...list(44, (i): Puff => {
        const a = (i / 44) * Math.PI * 2 + spread(0.1), v = between(42, 62);
        return {
          home: [at[0] + Math.cos(a) * 6, -11.5, at[2] + Math.sin(a) * 6], fly: [Math.cos(a) * v, between(1, 5), Math.sin(a) * v],
          size: [4, between(9, 17)], delay: 0.08, life: between(2.6, 4.6), drag: 0.95, rise: 0.3,
        };
      }),
    ],
    chips: list(200, (): Chip => {
      const [x, y, z] = sphere(), v = between(6, 34);
      return {
        home: [at[0] + x * 3, at[1] + y * 5, at[2] + z * 3], fly: [x * v, y * v + 9, z * v + 6],
        size: chunk(grain(0.09, 1.1)), delay: between(0, 0.1), spin: spin(between(1, 6)),
      };
    }),
    ring: { normal: [0, 1, 0], drop: 20.2, reach: 190, rate: 0.85, width: 15, lift: 2.6, life: 4, amber: 1 },
  };
}

/** A blow in a section, about its own place, at a scale of 1. Small and quick: there is text on the screen. */
export const CLASH: Burst = {
  life: 1.6, eye: [0, 0.5, 8], fire: 0,
  puffs: list(18, (): Puff => {
    const [x, y, z] = sphere(), v = between(1.5, 6);
    return { home: [x * 0.1, y * 0.1, z * 0.1], fly: [x * v, y * v + 0.6, z * v], size: [0.25, between(0.7, 1.5)], delay: between(0, 0.04), life: between(0.7, 1.55), drag: 3.6, rise: between(-0.1, 0.25) };
  }),
  chips: list(26, (): Chip => {
    const [x, y, z] = sphere(), v = between(1.5, 6.5);
    return { home: [x * 0.12, y * 0.12, z * 0.12], fly: [x * v, y * v + 2, z * v], size: chunk(grain(0.018, 0.13)), delay: 0, spin: spin(between(4, 14)) };
  }),
};

/** What each blow in HITS throws into the air, in the same order. */
export const BURSTS: Burst[] = [stone(), jaw(), key(), knot()];
