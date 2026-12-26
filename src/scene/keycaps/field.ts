/** Atlas layout shared by the page, which draws the legends, and the worker, which measures them. */
export const GRID = 4;
export const CELL = 192;
export const ATLAS = GRID * CELL;
/** Distance in cell widths that maps to the full 8-bit range on each side. */
export const LEGEND_REACH = 0.12;

/** Squared distance to the nearest zero, one row or column at a time (Felzenszwalb and Huttenlocher). */
function sweep(f: Float32Array, offset: number, stride: number, n: number) {
  const line = new Float32Array(n), v = new Int16Array(n), z = new Float32Array(n + 1);
  for (let i = 0; i < n; i++) line[i] = f[offset + i * stride];
  let k = 0;
  z[0] = -Infinity;
  z[1] = Infinity;
  for (let q = 1; q < n; q++) {
    let s: number;
    do {
      const r = v[k];
      s = (line[q] + q * q - line[r] - r * r) / (2 * q - 2 * r);
    } while (s <= z[k] && --k > -1);
    v[++k] = q;
    z[k] = s;
    z[k + 1] = Infinity;
  }
  k = 0;
  for (let q = 0; q < n; q++) {
    while (z[k + 1] < q) k++;
    f[offset + q * stride] = (q - v[k]) ** 2 + line[v[k]];
  }
}

const distances = (inside: (i: number) => boolean) => {
  const f = Float32Array.from({ length: ATLAS * ATLAS }, (_, i) => (inside(i) ? 0 : 1e6));
  for (let i = 0; i < ATLAS; i++) sweep(f, i, ATLAS, ATLAS);
  for (let i = 0; i < ATLAS; i++) sweep(f, i * ATLAS, 1, ATLAS);
  return f;
};

/** Turns drawn coverage into a signed distance field, so the engraving stays crisp and has real slopes. */
export function measure(ink: Uint8Array): Uint8Array<ArrayBuffer> {
  const outside = distances((i) => ink[i] > 127);
  const within = distances((i) => ink[i] <= 127);
  const reach = LEGEND_REACH * CELL;
  return Uint8Array.from(outside, (d, i) =>
    Math.min(Math.max((Math.sqrt(d) - Math.sqrt(within[i])) / reach, -1), 1) * 127.5 + 127.5);
}
