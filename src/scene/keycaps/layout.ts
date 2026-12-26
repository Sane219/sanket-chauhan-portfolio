import type { KeyName, Tier } from "../world";
import type { Shape } from "./carve";
import type { Legend } from "./legends";

type Vec3 = [number, number, number];

/** How far a struck cap drops, in metres. Enter barely gives, because the hero is standing on it. */
export const sinkOf = (key: KeyName | undefined) => (key === "Enter" ? 0.008 : 0.25);

export const SHAPES = {
  enter: {
    kind: "cap", height: 1.75, flare: 0.8, dish: 0.11, ruin: 0.8, hollow: false, seed: 3,
    rects: [[-0.6, -3.05, 3.5, 1.5], [0.35, -1.8, 2.55, 2.75]],
    breaks: [{ n: [0.72, 0.22, 0.66], at: 2.3 }, { n: [-0.8, 0.1, -0.59], at: 5.1 }],
    cracks: [
      { x: -1.5, z: -2.25, turn: 0.42, reach: 3.6, width: 0.12, depth: 1.5 },
      { x: 2.1, z: -2.4, turn: -1.15, reach: 2.2, width: 0.08, depth: 1.0 },
    ],
  },
  whole: {
    kind: "cap", height: 1.0, flare: 0.33, dish: 0.17, ruin: 0.12, hollow: true, seed: 11,
    rects: [[0, 0, 0.71, 0.71]],
    breaks: [{ n: [0.66, 0.4, -0.64], at: 0.98 }],
    cracks: [],
  },
  chipped: {
    kind: "cap", height: 1.0, flare: 0.33, dish: 0.17, ruin: 0.12, hollow: true, seed: 29,
    rects: [[0, 0, 0.71, 0.71]],
    breaks: [{ n: [-0.66, 0.4, -0.64], at: 1.0 }, { n: [0.62, -0.5, 0.6], at: 1.22 }],
    cracks: [],
  },
  square: {
    kind: "cap", height: 1.0, flare: 0.36, dish: 0.15, ruin: 1, hollow: true, seed: 11,
    rects: [[0, 0, 0.69, 0.69]],
    breaks: [{ n: [0.62, 0.42, -0.66], at: 0.86 }],
    cracks: [{ x: 0.66, z: -0.42, turn: 2.6, reach: 0.45, width: 0.05, depth: 0.7 }],
  },
  shattered: {
    kind: "cap", height: 1.0, flare: 0.36, dish: 0.15, ruin: 1, hollow: true, seed: 29,
    rects: [[0, 0, 0.69, 0.69]],
    breaks: [{ n: [-0.7, 0.35, -0.62], at: 0.95 }, { n: [0.8, -0.3, 0.52], at: 0.98 }],
    cracks: [{ x: -0.3, z: 0.62, turn: 0.5, reach: 0.8, width: 0.06, depth: 0.9 }],
  },
  wide: {
    kind: "cap", height: 1.0, flare: 0.36, dish: 0.15, ruin: 1, hollow: true, seed: 31,
    rects: [[0, 0, 1.45, 0.73]],
    breaks: [{ n: [0.86, 0.2, -0.47], at: 1.25 }],
    cracks: [{ x: -0.5, z: 0, turn: 1.2, reach: 0.9, width: 0.07, depth: 0.8 }],
  },
  barLeft: {
    kind: "cap", height: 1.1, flare: 0.27, dish: -0.05, ruin: 1, hollow: true, seed: 41,
    rects: [[-3, 0, 3.4, 0.73]],
    breaks: [{ n: [0.96, 0.25, 0.1], at: -0.15 }],
    cracks: [{ x: -2.6, z: 0, turn: 1.3, reach: 1.1, width: 0.09, depth: 0.7 }],
  },
  barRight: {
    kind: "cap", height: 1.1, flare: 0.27, dish: -0.05, ruin: 1, hollow: true, seed: 47,
    rects: [[2.4, 0, 2.8, 0.73]],
    breaks: [{ n: [-0.94, 0.3, -0.16], at: -0.2 }],
    cracks: [{ x: 3, z: 0, turn: 1.9, reach: 1.0, width: 0.08, depth: 0.6 }],
  },
  rock: { kind: "rock", radius: 0.5, seed: 5 },
} satisfies Record<string, Shape>;
export type ShapeName = keyof typeof SHAPES;

/** Grid step in metres. Smaller carves finer chips and costs more vertices. */
export const cellOf = (shape: ShapeName, tier: Tier) => {
  const fine = { enter: 0.07, whole: 0.045, chipped: 0.045, square: 0.065, shattered: 0.065, wide: 0.09, barLeft: 0.08, barRight: 0.08, rock: 0.09 }[shape];
  return tier === "full" ? fine : fine * 1.6;
};

export interface Cap {
  id?: string;
  shape: ShapeName;
  legend?: Legend;
  /** Legend centre and width on the cap top, in cap units. */
  legendAt?: Vec3;
  at: Vec3;
  /** Pitch towards the viewer, yaw, roll. */
  turn: Vec3;
  scale: number;
  /** Bob height in metres. */
  bob: number;
  /** -1 pale limestone, 1 dark slate. */
  tone: number;
  key?: KeyName;
  /** Left out on the lite tier. */
  extra?: true;
}

export const CAPS: Cap[] = [
  { id: "enter", key: "Enter", shape: "enter", legend: "Enter", legendAt: [-1.95, -2.55, 2.7], at: [0, 0, 0], turn: [0, 0, 0], scale: 1, bob: 0, tone: -0.12 },

  { id: "C", key: "C", shape: "whole", legend: "C", at: [3.95, 0.25, -5.0], turn: [0.86, -0.36, 0.05], scale: 0.86, bob: 0.05, tone: -0.2 },
  { id: "P", key: "P", shape: "chipped", legend: "P", at: [4.1, 1.95, -8.8], turn: [0.96, -0.32, -0.06], scale: 1.05, bob: 0.08, tone: 0.1 },
  { id: "R", key: "R", shape: "whole", legend: "R", at: [6.0, 4.5, -9.8], turn: [1.04, -0.4, 0.05], scale: 1.15, bob: 0.1, tone: -0.1 },

  { id: "barLeft", shape: "barLeft", at: [-17.1, -2.4, -32.4], turn: [0.1, 0.32, 0.08], scale: 2.16, bob: 0.25, tone: -0.2 },
  { id: "barRight", shape: "barRight", at: [-14.4, -2.6, -33.3], turn: [0.16, 0.2, -0.16], scale: 2.16, bob: 0.3, tone: -0.1 },

  { id: "esc", shape: "square", legend: "Esc", at: [7.0, 8.8, -21.0], turn: [0.7, -0.4, 0.25], scale: 1.72, bob: 0.3, tone: 0.15 },
  { id: "bracket", shape: "shattered", legend: "[", at: [8.4, 6.2, -30.0], turn: [0.55, -0.5, -0.12], scale: 1.34, bob: 0.35, tone: 0 },
  { id: "slash", shape: "square", legend: "/", at: [-24, -2, -30], turn: [0.5, 0.5, -0.14], scale: 2.2, bob: 0.3, tone: 0 },
  { id: "semi", shape: "shattered", legend: ";", at: [-23.6, 2.0, -33.7], turn: [0.6, 0.35, 0.2], scale: 1.72, bob: 0.35, tone: 0.2 },
  { id: "tab", shape: "wide", legend: "Tab", at: [25, -3.4, -36.8], turn: [0.45, -0.3, 0.16], scale: 2.42, bob: 0.5, tone: 0.1 },
  { shape: "square", legend: "{", at: [-26.8, -0.9, -42.9], turn: [0.4, 0.4, 0.12], scale: 2.5, bob: 0.6, tone: 0.2, extra: true },
  { shape: "shattered", legend: "]", at: [-21.6, -4.4, -41.2], turn: [0.35, -0.2, -0.2], scale: 2.31, bob: 0.6, tone: 0, extra: true },
  { shape: "square", legend: "0", at: [5.2, -3.4, -39.9], turn: [0.3, 0.3, 0.08], scale: 2.25, bob: 0.5, tone: 0.1, extra: true },
  { shape: "shattered", legend: "1", at: [25.2, 7.1, -45.9], turn: [0.6, -0.5, 0.3], scale: 2.5, bob: 0.6, tone: 0.1, extra: true },
  { shape: "square", legend: "#", at: [-7, -3.4, -22], turn: [0.35, 0.5, -0.2], scale: 1.3, bob: 0.2, tone: -0.1, extra: true },

  { shape: "rock", at: [3.2, -0.95, 0.7], turn: [0.4, 0.3, 0.7], scale: 1.05, bob: 0.05, tone: -0.1 },
  { shape: "rock", at: [3.7, -1.35, 1.0], turn: [1.4, 0.9, 0.2], scale: 0.5, bob: 0.07, tone: -0.1 },
  { shape: "rock", at: [1.6, -2.6, 0.3], turn: [0.2, 2.1, 1.2], scale: 0.7, bob: 0.08, tone: 0 },
  { shape: "rock", at: [-3.3, -1.0, 0.1], turn: [0.9, 0.2, 0.5], scale: 0.62, bob: 0.06, tone: -0.1 },
  { shape: "rock", at: [-3.9, -2.3, -0.5], turn: [0.3, 1.4, 0.4], scale: 0.9, bob: 0.08, tone: 0 },
  { shape: "rock", at: [-5.4, -1.5, -4.2], turn: [0.7, 0.4, 1.1], scale: 1.0, bob: 0.07, tone: -0.1 },
  { shape: "rock", at: [-6.3, -0.9, -5.3], turn: [1.7, 0.1, 0.3], scale: 0.55, bob: 0.09, tone: -0.1 },
  { shape: "rock", at: [-15.8, -4.1, -32.4], turn: [0.7, 0.4, 1.1], scale: 1.76, bob: 0.3, tone: 0 },
  { shape: "rock", at: [-16.5, -5.6, -32.8], turn: [1.2, 1.4, 0.1], scale: 1.12, bob: 0.4, tone: 0 },
  { shape: "rock", at: [5.4, 0.9, -9], turn: [0.3, 0.8, 0.9], scale: 0.5, bob: 0.1, tone: 0.1, extra: true },
  { shape: "rock", at: [4.6, 3.5, -10.2], turn: [1.1, 0.2, 0.6], scale: 0.55, bob: 0.1, tone: 0, extra: true },
];

export interface Tie {
  /** Cap id and a point in that cap's own space. */
  from: [string, Vec3];
  /** Left out when the thread hangs loose. */
  to?: [string, Vec3];
  /** Extra drop at the middle, or the length of a loose thread. */
  sag: number;
  gold: boolean;
  extra?: true;
}

const warp = Array.from({ length: 9 }, (_, i): Tie => {
  const z = -0.6 + i * 0.15;
  return { from: ["barLeft", [-0.5, 0.03, z]], to: ["barRight", [0.55, 0.03, z]], sag: 0.35, gold: i % 3 !== 1 };
});

export const TIES: Tie[] = [
  { from: ["enter", [2.7, -0.35, -2.9]], to: ["C", [-0.8, -0.3, -0.2]], sag: 0.45, gold: true },
  { from: ["enter", [2.75, -0.5, -2.2]], to: ["C", [-0.85, -0.5, 0.4]], sag: 0.7, gold: false },
  { from: ["C", [0.7, -0.25, -0.5]], to: ["P", [-0.5, -0.5, 0.75]], sag: 0.8, gold: true },
  { from: ["C", [0.75, -0.4, -0.3]], to: ["P", [0.2, -0.6, 0.85]], sag: 1.2, gold: false },
  { from: ["P", [-0.3, -0.2, -0.5]], to: ["R", [0.7, -0.4, 0.6]], sag: 0.9, gold: true },
  { from: ["R", [0.6, -0.4, -0.7]], to: ["esc", [-0.8, -0.5, 0.5]], sag: 3.2, gold: false },
  { from: ["esc", [0.7, -0.5, 0.4]], to: ["bracket", [-0.4, -0.4, 0.3]], sag: 5, gold: true },
  { from: ["slash", [0.7, -0.4, -0.2]], to: ["barLeft", [-6, -0.5, 0.4]], sag: 1.8, gold: true },
  { from: ["slash", [-0.6, -0.4, -0.6]], to: ["semi", [0.4, -0.6, 0.6]], sag: 3.4, gold: false },
  { from: ["enter", [-1.9, -0.55, 1.05]], sag: 2.6, gold: false },
  { from: ["enter", [-1.6, -0.6, 1.1]], sag: 1.7, gold: true },
  { from: ["enter", [1.2, -0.6, 1.1]], sag: 2.2, gold: false },
  { from: ["R", [-0.7, -0.6, 0.6]], sag: 3, gold: false },
  { from: ["R", [-0.5, -0.6, 0.7]], sag: 2.1, gold: true },
  { from: ["P", [0.7, -0.7, 0.6]], sag: 2.4, gold: false },
  ...warp,
];
