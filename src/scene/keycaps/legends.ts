import { ATLAS, CELL, GRID } from "./field";

export const LEGENDS = ["Enter", "R", "P", "C", "[", "]", "/", ";", "Esc", "Tab", "{", "0", "1", "#"] as const;
export type Legend = (typeof LEGENDS)[number];

/**
 * The live keys must be read at a glance, and Jacquard's capitals cannot be.
 * They get Roman capitals, as cut into stone; the ruined keys keep the woven face.
 */
const ROMAN = '700 100px Georgia, "Times New Roman", serif';
const WOVEN = '100px "Jacquard 24", serif';
const LIVE: ReadonlySet<Legend> = new Set(["R", "P", "C"]);

/** Return arrow outline in cell widths from the centre. */
const ARROW = [
  [-0.42, 0.06], [-0.17, -0.17], [-0.17, -0.02], [0.24, -0.02], [0.24, -0.26], [0.4, -0.26], [0.4, 0.14], [-0.17, 0.14], [-0.17, 0.29],
];

/** Draws every legend into one atlas and returns its coverage, one byte per texel. */
export async function drawLegends(): Promise<Uint8Array<ArrayBuffer>> {
  await document.fonts.load(WOVEN).catch(() => console.warn("Jacquard 24 did not load; far keycaps use a fallback face"));
  const canvas = document.createElement("canvas");
  canvas.width = canvas.height = ATLAS;
  const ctx = canvas.getContext("2d", { willReadFrequently: true });
  if (!ctx) throw new Error("Keycap legends need a 2D canvas");
  LEGENDS.forEach((legend, i) => {
    const x = ((i % GRID) + 0.5) * CELL, y = (Math.floor(i / GRID) + 0.5) * CELL;
    if (legend === "Enter") {
      ctx.beginPath();
      for (const [u, v] of ARROW) ctx.lineTo(x + u * CELL, y + v * CELL);
      ctx.fill();
      return;
    }
    ctx.font = LIVE.has(legend) ? ROMAN : WOVEN;
    const box = ctx.measureText(legend);
    const w = box.actualBoundingBoxLeft + box.actualBoundingBoxRight;
    const h = box.actualBoundingBoxAscent + box.actualBoundingBoxDescent;
    const scale = (CELL * 0.78) / Math.max(w, h);
    ctx.setTransform(scale, 0, 0, scale, x, y);
    ctx.fillText(legend, (box.actualBoundingBoxLeft - box.actualBoundingBoxRight) / 2, (box.actualBoundingBoxAscent - box.actualBoundingBoxDescent) / 2);
    ctx.resetTransform();
  });
  const pixels = ctx.getImageData(0, 0, ATLAS, ATLAS).data;
  return Uint8Array.from({ length: ATLAS * ATLAS }, (_, i) => pixels[i * 4 + 3]);
}
