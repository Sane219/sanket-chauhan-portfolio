import { CanvasTexture, LinearFilter, LinearMipmapLinearFilter, NoColorSpace, RGFormat } from "three";
import corpus from "@/content/corpus.json";
import { projects } from "@/content/projects";
import type { Tier } from "../world";

/** The cloth pattern in metres: a trapezoid, `x` across from the centre line, `y` down from the collar. */
export const CUT = { length: 1.46, topWidth: 0.66, hemWidth: 2.5 };

/** Short enough that a whole line fits across the back between the folds. */
const readable = (line: string) => line.length >= 16 && line.length <= 32;
const repos = Object.entries(corpus).map(([name, lines]) => ({
  name,
  lines: lines.map((l) => l.line).filter(readable),
}));
const BANDS = { top: 0.1, height: 0.161, count: repos.length };
const ROWS_PER_BAND = 3;
const RULE = 0.034;
const HEM = 0.05;
const FONT = "Cape Mono";

export const BAND_LAYOUT = { top: BANDS.top / CUT.length, height: BANDS.height / CUT.length, count: BANDS.count };

const bandOfProject = projects.map((p) => repos.findIndex(({ name }) => name === p.slug.split("/")[1]));
/** Band index for an index into `projects`, or -1 when that project has no woven band. */
export const bandFor = (project: number) => bandOfProject[project] ?? -1;

async function loadFont() {
  try {
    const face = new FontFace(FONT, `url(${import.meta.env.BASE_URL}fonts/ibm-plex-mono-400-latin.woff2)`);
    document.fonts.add(await face.load());
  } catch (error) {
    console.warn("Cape: Plex Mono did not load, weaving with the system mono", error);
  }
}

/** Red = raised gold thread, green = darker crimson thread. Painted in metres. */
function paint(c: CanvasRenderingContext2D) {
  const GOLD = "#f00";
  const DARK = "#0f0";
  const halfAt = (y: number) => (CUT.topWidth + (CUT.hemWidth - CUT.topWidth) * (y / CUT.length)) / 2;
  const rule = (y: number, h: number, color: string) => {
    c.fillStyle = color;
    c.fillRect(-CUT.hemWidth / 2, y, CUT.hemWidth, h);
  };
  const diamonds = (y: number, size: number, pitch: number, color: string) => {
    c.fillStyle = color;
    c.beginPath();
    for (let x = -CUT.hemWidth / 2; x < CUT.hemWidth / 2; x += pitch) {
      c.moveTo(x, y - size);
      c.lineTo(x + size, y);
      c.lineTo(x, y + size);
      c.lineTo(x - size, y);
    }
    c.fill();
  };

  repos.forEach(({ lines }, band) => {
    const top = BANDS.top + band * BANDS.height;
    rule(top, 0.003, GOLD);
    rule(top + 0.0055, 0.0135, DARK);
    diamonds(top + 0.01225, 0.0068, 0.0204, GOLD);
    diamonds(top + 0.01225, 0.0028, 0.0204, DARK);
    rule(top + 0.0215, 0.003, GOLD);
    const pitch = (BANDS.height - RULE) / ROWS_PER_BAND;
    const em = pitch * 0.79;
    c.textBaseline = "alphabetic";
    let next = 0;
    for (let row = 0; row < ROWS_PER_BAND; row++) {
      const baseline = top + RULE + pitch * (row + 0.7);
      const gold = row !== 1;
      c.fillStyle = gold ? GOLD : DARK;
      c.strokeStyle = c.fillStyle;
      const stitch = (text: string, x: number) => {
        /* Canvas fonts are unreliable below 1px, so glyphs are set at 100 units and scaled to metres. */
        c.save();
        c.translate(x, baseline);
        c.scale(em / 100, em / 100);
        c.font = `100px "${FONT}", ui-monospace, monospace`;
        c.lineWidth = 4;
        c.lineJoin = "round";
        c.fillText(text, 0, 0);
        c.strokeText(text, 0, 0);
        c.restore();
      };
      const take = () => lines[next++ % lines.length];
      const wide = (text: string) => text.length * em * 0.6;
      const gap = em * 1.5;
      const half = halfAt(baseline);
      /* One whole line sits on the spine of the cape, and more run out to both edges. */
      const spine = take();
      let right = wide(spine) / 2;
      let left = -right;
      stitch(spine, left);
      while (right < half) {
        const text = take();
        stitch(text, right + gap);
        right += gap + wide(text);
      }
      while (left > -half) {
        const text = take();
        left -= gap + wide(text);
        stitch(text, left);
      }
    }
  });

  rule(0, BANDS.top - 0.012, "#000");
  rule(0.012, 0.004, GOLD);
  diamonds(0.044, 0.016, 0.044, GOLD);
  diamonds(0.044, 0.008, 0.044, "#000");
  rule(0.072, 0.004, GOLD);

  const hem = CUT.length - HEM;
  rule(hem - 0.012, HEM + 0.012, "#000");
  rule(hem - 0.007, 0.0025, GOLD);
  rule(hem, HEM, GOLD);
  diamonds(hem + HEM * 0.46, 0.0085, 0.03, DARK);

  for (const side of [-1, 1]) {
    const line = (inset: number, width: number, color: string) => {
      c.strokeStyle = color;
      c.lineWidth = width;
      c.beginPath();
      c.moveTo(side * (CUT.topWidth / 2 - inset), 0);
      c.lineTo(side * (CUT.hemWidth / 2 - inset), CUT.length);
      c.stroke();
    };
    line(0.02, 0.06, "#000");
    line(0.045, 0.003, GOLD);
    line(0.022, 0.024, DARK);
    line(0, 0.02, GOLD);
  }
}

async function weaveTextile(tier: Tier, anisotropy: number): Promise<CanvasTexture> {
  await loadFont();
  const canvas = document.createElement("canvas");
  canvas.width = tier === "full" ? 4096 : 2048;
  canvas.height = tier === "full" ? 2048 : 1024;
  const c = canvas.getContext("2d", { alpha: false });
  if (!c) throw new Error("Cape: 2D canvas is not available");
  c.setTransform(canvas.width / CUT.hemWidth, 0, 0, canvas.height / CUT.length, canvas.width / 2, 0);
  paint(c);
  const texture = new CanvasTexture(canvas);
  texture.format = RGFormat;
  texture.colorSpace = NoColorSpace;
  texture.flipY = false;
  texture.minFilter = LinearMipmapLinearFilter;
  texture.magFilter = LinearFilter;
  texture.anisotropy = anisotropy;
  return texture;
}

let woven: Promise<CanvasTexture> | null = null;
/** One textile per page. Kept as a promise so the cape can suspend and appear together with the hero. */
export const loadTextile = (tier: Tier, anisotropy: number) => (woven ??= weaveTextile(tier, anisotropy));
