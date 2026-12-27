import { MathUtils } from "three";
import die from "./die.json";

/** Numbers of the loose pieces, as the models carry them. */
export const PIECES = die.pieces;
const { smoothstep, clamp, lerp } = MathUtils;

/** Four numbers a piece: a move in its block's own axes and a glow. Leaves of the reader read theirs as turn, flip, slide and glow. */
export type Pieces = Float32Array;
export const createPieces = (): Pieces => new Float32Array(PIECES.count * 4);
const put = (out: Pieces, piece: number, x: number, y: number, z: number, glow: number) => {
  const i = piece * 4;
  out[i] = x;
  out[i + 1] = y;
  out[i + 2] = z;
  out[i + 3] = glow;
};

/** Smooth noise, -1..1. */
const hash = (n: number) => MathUtils.euclideanModulo(Math.sin(n * 127.1) * 43758.5453, 1) * 2 - 1;
const drift = (t: number) => lerp(hash(Math.floor(t)), hash(Math.floor(t) + 1), smoothstep(t - Math.floor(t), 0, 1));

/** legoOS: the modules come apart from the top and key back in from the bottom. One turn of the clock is one rebuild. */
function bricks(clock: number, pokes: Float32Array, out: Pieces) {
  const t = clock - Math.floor(clock);
  const last = die.bricks.length - 1;
  die.bricks.forEach(([x, y, level], i) => {
    const order = i / last;
    const off = smoothstep(t, 0.04 + (1 - order) * 0.16, 0.2 + (1 - order) * 0.16);
    const seat = 0.6 + order * 0.3;
    const fall = clamp((t - seat + 0.07) / 0.07, 0, 1);
    const open = off * (1 - fall * fall);
    const landed = t > seat ? Math.exp((seat - t) * 26) : 0;
    const poke = pokes[i % pokes.length] * (i < pokes.length ? 1 : 0);
    put(out, PIECES.brick + i, x * 0.34 * open, open * (0.16 + level * 0.46) + poke * 0.14, -y * 0.34 * open, landed * 0.9 + poke * 0.9);
  });
}

/** Klypup: prices run along the bars like a tape, and the low row is what was traded. */
function market(clock: number, pokes: Float32Array, out: Pieces) {
  for (let i = 0; i < 8; i++) {
    const at = clock + i * 0.55;
    const price = drift(at) * 0.65 + drift(at * 2.7 + 9) * 0.35;
    const pace = Math.abs(price - drift(at - 0.35) * 0.65 - drift((at - 0.35) * 2.7 + 9) * 0.35);
    const poke = pokes[i];
    put(out, PIECES.bar + i, 0, price * (0.24 + i * 0.075) + poke * 0.3, 0, clamp(price * 0.7, 0, 1) * 0.35 + poke * 0.8);
    put(out, PIECES.volume + i, 0, clamp(pace * 1.1, 0, 0.75), 0, clamp(pace * 1.4 - 0.3, 0, 1));
  }
}

/** For every pair of nodes, the edge to take first. Breadth first, so every path found is a shortest one. */
const FIRST = Array.from({ length: die.nodes }, (_, goal) => {
  const via = new Array<number>(die.nodes).fill(-1);
  const queue = [goal];
  for (const node of queue) {
    die.edges.forEach(([a, b], e) => {
      const next = a === node ? b : b === node ? a : -1;
      if (next < 0 || next === goal || via[next] >= 0) return;
      via[next] = e;
      queue.push(next);
    });
  }
  return via;
});
/** Questions put to the graph, as pairs of far apart nodes. */
const ASKED = [[9, 7], [6, 2], [10, 1], [7, 8], [9, 11], [2, 6], [8, 10], [4, 9]];
const HOP = 0.17;

export interface Bead {
  x: number;
  y: number;
  z: number;
  size: number;
}

/** OmniVault: a question enters at one node and the answer is walked to, edge by edge. One turn of the clock is one question. */
function graph(clock: number, pokes: Float32Array, out: Pieces, bead: Bead) {
  const n = Math.floor(clock);
  const t = clock - n;
  const [from, goal] = ASKED[MathUtils.euclideanModulo(n, ASKED.length)];
  const fade = smoothstep(t, 0, 0.05) * (1 - smoothstep(t, 0.88, 1));
  for (let i = 0; i < die.nodes; i++) {
    const poke = i < pokes.length ? pokes[i] : 0;
    put(out, PIECES.node + i, 0, drift(clock * 1.6 + i * 3.1) * 0.05 + poke * 0.3, 0, poke);
  }
  for (let e = 0; e < die.edges.length; e++) put(out, PIECES.edge + e, 0, 0, 0, 0);
  bead.size = 0;
  let node = from;
  for (let hop = 0; hop < die.nodes; hop++) {
    const reached = smoothstep(t, 0.06 + hop * HOP - 0.02, 0.08 + hop * HOP) * fade;
    const i = (PIECES.node + node) * 4;
    out[i + 1] += reached * 0.24;
    out[i + 3] += reached * (node === goal ? 1.5 : 0.85);
    if (node === goal) break;
    const e = FIRST[goal][node];
    const [low, high] = die.edges[e];
    const along = clamp((t - 0.06 - hop * HOP) / HOP, 0, 1);
    out[(PIECES.edge + e) * 4 + 3] = smoothstep(along, 0, 0.8) * fade * 1.3;
    if (along > 0 && along < 1) {
      const way = die.ways[e];
      const u = node === low ? along : 1 - along;
      const k = u < 0.5 ? 0 : 2;
      const f = (u % 0.5) * 2;
      bead.x = lerp(way[k], way[k + 2], f);
      bead.y = lerp(way[k + 1], way[k + 3], f);
      bead.z = way[6] + 0.16;
      bead.size = fade;
    }
    node = node === low ? high : low;
  }
}

const LEAF = die.leaves;
/** LexisLocal: pages turn two at a time, then a line of light reads the open pair. One turn of the clock is one such step. */
function pages(clock: number, pokes: Float32Array, out: Pieces) {
  const t = clock - Math.floor(clock);
  const read = smoothstep(t, 0.62, 0.7) * (1 - smoothstep(t, 0.9, 1));
  LEAF.forEach(([lean, foot], k) => {
    // Pages near the spine go first, so the book opens rather than spins.
    const q = smoothstep(t, 0.04 + k * 0.022, 0.36 + k * 0.022);
    const poke = pokes[k % pokes.length] * (k < pokes.length ? 1 : 0);
    const glow = (k === 4 || k === 6 ? read : 0) + poke;
    // The two lowest pages slip through under the spine to the bottom of the other side.
    if (k < 2) put(out, PIECES.leaf + k, 0, -2 * q, 0, glow);
    else put(out, PIECES.leaf + k, (LEAF[k - 2][0] - lean) * q + poke * 0.12, 0, (LEAF[k - 2][1] - foot) * q, glow);
  });
}

/** Seconds one turn of the clock takes when nobody touches it, turns the whole scroll adds, and where a newly chosen block starts. */
const TEMPO = [
  { turn: 15, scroll: 1.6, enter: 0.42 },
  { turn: 1.7, scroll: 9, enter: 0 },
  { turn: 5.4, scroll: 3, enter: 0.98 },
  { turn: 4.6, scroll: 4, enter: 0 },
];

/** The four project blocks at work. Only the one the camera stands at runs. */
export function createBlocks() {
  const clocks = new Float32Array(TEMPO.length);
  /** How strongly each line of source holds its piece, 0..1. */
  const pokes = new Float32Array(9);
  const bead: Bead = { x: 0, y: 0, z: 0, size: 0 };
  return {
    bead,
    /** A new choice starts the block at its best moment: apart, or with a fresh question. */
    enter(project: number, play: number) {
      clocks[project] = TEMPO[project].enter - play * TEMPO[project].scroll;
    },
    /** `dt` is 0 while everything that moves by itself is stopped. `still` shows the finished block. */
    run(project: number, dt: number, play: number, line: number, ease: number, still: boolean, out: Pieces) {
      const { turn, scroll } = TEMPO[project];
      clocks[project] += dt / turn;
      for (let i = 0; i < pokes.length; i++) pokes[i] += ((i === line ? 1 : 0) - pokes[i]) * ease;
      const clock = still ? (project === 2 ? 0.8 : 0) : clocks[project] + play * scroll;
      bead.size = 0;
      if (project === 0) bricks(clock, pokes, out);
      else if (project === 1) market(clock, pokes, out);
      else if (project === 2) graph(clock, pokes, out, bead);
      else pages(clock, pokes, out);
    },
  };
}
