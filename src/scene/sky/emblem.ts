import { CanvasTexture, CurvePath, LinearFilter, SplineCurve, Vector2 } from "three";

/** Centre and half-size of the emblem on its cloud bank, in metres. */
export const EMBLEM = { x: -1.6, y: 9, z: -40, half: 7.4 };

export interface Thread {
  points: Vector2[];
  length: number;
  /** Half the width of the thread, in emblem units. */
  half: number;
  /** Pen strokes along the thread: each swells in the middle, as in a drawn brace. 0 keeps the width even. */
  strokes: number;
  /** When it is sewn during ignition, 0..1. */
  from: number;
  to: number;
}

type Path = [number, number][];
/** The left brace in two strokes that meet at its nib, bowed so that the pair closes into a shield. */
const BRACE: Path[] = [
  [[-0.2, 0.93], [-0.36, 0.99], [-0.53, 0.94], [-0.62, 0.78], [-0.61, 0.58], [-0.6, 0.38], [-0.66, 0.24], [-0.86, 0.13]],
  [[-0.86, 0.13], [-0.65, 0.04], [-0.57, -0.12], [-0.56, -0.34], [-0.51, -0.56], [-0.4, -0.76], [-0.25, -0.92], [-0.1, -1.03]],
];
/** One thread that rises from the lamp, slips between the braces and is written into an S. */
const RISING: Path = [
  [-0.62, -2.5], [-0.34, -2.1], [-0.16, -1.75], [-0.1, -1.4], [0.0, -1.1], [0.02, -0.86], [-0.12, -0.68], [-0.27, -0.52], [-0.24, -0.37],
  [-0.06, -0.38], [0.14, -0.4], [0.28, -0.28], [0.27, -0.1], [0.1, 0.04], [-0.1, 0.14], [-0.25, 0.28], [-0.24, 0.47], [-0.08, 0.59],
  [0.12, 0.58], [0.25, 0.47], [0.33, 0.52], [0.32, 0.66],
];
const mirror = (path: Path): Path => path.map(([x, y]) => [-x, y]);
const inset = (path: Path): Path => path.map(([x, y]) => [x * 0.79, y * 0.84 - 0.01]);

const sew = (paths: Path[], half: number, strokes: number, from: number, to: number): Thread => {
  const curve = new CurvePath<Vector2>();
  for (const path of paths) curve.add(new SplineCurve(path.map(([x, y]) => new Vector2(x, y))));
  return { points: curve.getSpacedPoints(240), length: curve.getLength(), half, strokes, from, to };
};

export const THREADS: Thread[] = [
  sew([RISING], 0.021, 0, 0, 0.62),
  sew(BRACE, 0.056, 2, 0.4, 0.94),
  sew(BRACE.map(mirror), 0.056, 2, 0.46, 1),
  sew(BRACE.map(inset), 0.009, 0, 0.5, 0.96),
  sew(BRACE.map(inset).map(mirror), 0.009, 0, 0.54, 1),
];

/** The emblem as the cloud receives it: soft light with no hard edge. Red channel, y up. */
export function createEmblemGlow() {
  const size = 256;
  const canvas = document.createElement("canvas");
  canvas.width = canvas.height = size;
  const ctx = canvas.getContext("2d");
  if (!ctx) throw new Error("2D canvas is unavailable, so the signal emblem cannot be drawn");
  ctx.fillStyle = "#000";
  ctx.fillRect(0, 0, size, size);
  ctx.globalCompositeOperation = "lighter";
  ctx.lineCap = ctx.lineJoin = "round";
  const at = (p: Vector2) => [size * (0.5 + p.x * 0.4), size * (0.5 - p.y * 0.4)] as const;
  for (const thread of THREADS) {
    ctx.beginPath();
    for (const p of thread.points) ctx.lineTo(...at(p));
    for (let k = 7; k >= 0; k--) {
      ctx.lineWidth = size * 0.4 * (thread.half * 2 + k * 0.05);
      ctx.strokeStyle = `rgba(255,255,255,${0.03 + 0.022 * (7 - k)})`;
      ctx.stroke();
    }
  }
  const texture = new CanvasTexture(canvas);
  texture.generateMipmaps = false;
  texture.minFilter = LinearFilter;
  return texture;
}

/** How much of the thread is sewn, and how hard the lamp burns, for world.signal. */
export const ignition = (signal: number) => {
  const s = Math.min(Math.max(signal, 0), 1);
  const f = Math.min(Math.max((s - 0.66) / 0.3, 0), 1);
  return { sewn: Math.min(s / 0.72, 1), flare: f * f * (3 - 2 * f) + 0.7 * Math.sin(Math.PI * f) ** 2 };
};
