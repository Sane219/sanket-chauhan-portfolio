import type { Noise } from "./noise";

/** Top footprint as rectangles in metres: centre x, centre z, half width, half depth. */
type Rect = [number, number, number, number];

export interface CapShape {
  kind: "cap";
  rects: Rect[];
  height: number;
  /** How far the base spreads beyond the top on every side. */
  flare: number;
  /** Depth of the hollow inside the rim. Negative crowns the top, as on a space bar. */
  dish: number;
  /** 0 keeps the edges whole, 1 lets chips run all along the rim. */
  ruin: number;
  /** Fracture planes: unit normal and offset. Stone beyond the plane has fallen away. */
  breaks: { n: [number, number, number]; at: number }[];
  /** Splits in the top: a point, a heading in radians, length either way, width, depth. */
  cracks: { x: number; z: number; turn: number; reach: number; width: number; depth: number }[];
  /** Hollow underneath with a cross stem, like a real keycap. */
  hollow: boolean;
  seed: number;
}
export interface RockShape {
  kind: "rock";
  radius: number;
  seed: number;
}
export type Shape = CapShape | RockShape;

type Field = (x: number, y: number, z: number) => number;

const clamp01 = (v: number) => Math.min(Math.max(v, 0), 1);
const step = (a: number, b: number, v: number) => {
  const t = clamp01((v - a) / (b - a));
  return t * t * (3 - 2 * t);
};
const smax = (a: number, b: number, k: number) => {
  const h = Math.max(k - Math.abs(a - b), 0) / k;
  return Math.max(a, b) + h * h * k * 0.25;
};
const rectDistance = (x: number, z: number, [cx, cz, hx, hz]: Rect, r: number) => {
  const qx = Math.abs(x - cx) - hx + r, qz = Math.abs(z - cz) - hz + r;
  return Math.hypot(Math.max(qx, 0), Math.max(qz, 0)) + Math.min(Math.max(qx, qz), 0) - r;
};

/** Steady value in -1..1 for a whole-number cell. */
const chance = (a: number, b: number, c: number) => {
  const h = Math.imul(Math.imul(a, 73856093) ^ Math.imul(b, 19349663) ^ Math.imul(c, 83492791), 0x5bd1e995);
  return ((h ^ (h >>> 15)) & 0xffff) / 32767.5 - 1;
};

function capField(s: CapShape, noise: Noise): Field {
  const { at } = noise;
  const o = s.seed * 0.37;
  const [cx, cz, hx, hz] = s.rects[0];
  const round = Math.min(hx, hz) * 0.13;
  return (x, y, z) => {
    const t = clamp01(1 + y / s.height);
    let plan = Infinity;
    for (const r of s.rects) plan = Math.min(plan, rectDistance(x, z, r, round));
    plan -= s.flare * (1 - t) * (0.82 + 0.18 * (1 - t));
    const top = y + s.dish * step(-0.02, -0.5 * Math.min(hx, hz), plan);
    const near = Math.max(plan, top, -(y + s.height));
    if (near > 0.5 || near < -0.6) return near;

    const lump = at(x * 0.11 + o, y * 0.11, z * 0.11);
    const rough = at(x * 0.42 + o, y * 0.42, z * 0.42 + o);
    /* Beds split into blocks along joints, and each block has weathered back by its own amount. */
    const bed = Math.floor((y + lump * 0.12) * 4.6 + o);
    const joint = chance(bed, 7, s.seed) * 3;
    const block = chance(bed, Math.floor(x * 1.5 + joint + rough * 0.3), Math.floor(z * 1.5 - joint + rough * 0.3));
    const course = chance(bed, 0, s.seed);
    const ledge = at(o + x * 0.02, y * 0.5, z * 0.02 + 0.3);
    const side = plan + lump * 0.03 + rough * 0.022 + (step(-0.02, 0.02, ledge) - 0.5) * 0.07 + (course * 0.03 + block * 0.045) * (0.3 + 0.7 * s.ruin);
    const base = -(y + s.height) + 0.16 * s.height * (lump + 0.5 + rough * 0.6);
    let d = smax(side, top + rough * 0.01 + lump * 0.012, 0.025);
    const rim = step(-0.3, -0.02, plan) * step(-0.35, -0.02, top);
    d += s.ruin * (rim * 0.4 * step(0.22, 0.5, at(x * 0.27 + o, y * 0.27 + 0.4, z * 0.27)) + rim * 0.13 * step(0.16, 0.36, at(x * 0.8, y * 0.8 + o, z * 0.8)));
    d = smax(d, base, 0.08);
    if (s.hollow) {
      const inner = Math.max(plan + 0.2, y + s.height * 0.45 + lump * 0.1);
      const dx = Math.abs(x - cx), dz = Math.abs(z - cz);
      const stem = Math.max(Math.min(Math.max(dx - 0.34, dz - 0.11), Math.max(dx - 0.11, dz - 0.34)), -(y + s.height * 0.85));
      d = Math.max(d, -Math.max(inner, 0.02 - stem));
    }
    for (const b of s.breaks)
      d = smax(d, x * b.n[0] + y * b.n[1] + z * b.n[2] - b.at + lump * 0.55 + rough * 0.16, 0.03);
    for (const c of s.cracks) {
      const cos = Math.cos(c.turn), sin = Math.sin(c.turn);
      const along = (x - c.x) * cos + (z - c.z) * sin;
      const across = (z - c.z) * cos - (x - c.x) * sin + lump * 0.5 + rough * 0.18;
      const fade = clamp01(1 - Math.abs(along) / c.reach);
      const width = c.width * Math.sqrt(fade) * clamp01(1.15 + y / c.depth);
      if (fade > 0) d = smax(d, width - Math.abs(across), 0.05);
    }
    return d;
  };
}

function rockField(s: RockShape, noise: Noise): Field {
  const o = s.seed * 0.41;
  const planes = Array.from({ length: 9 }, (_, i) => {
    const a = i * 2.4 + s.seed, h = 1 - (2 * i + 1) / 9, r = Math.sqrt(1 - h * h);
    return [Math.cos(a) * r, h, Math.sin(a) * r, s.radius * (0.55 + 0.4 * Math.abs(Math.sin(i * 5.1 + s.seed)))];
  });
  return (x, y, z) => {
    let d = -Infinity;
    for (const [nx, ny, nz, at] of planes) d = Math.max(d, x * nx + y * ny + z * nz - at);
    return d + noise.at(x * 0.3 + o, y * 0.3, z * 0.3) * 0.16 * s.radius + noise.at(x * 0.9, y * 0.9 + o, z * 0.9) * 0.06 * s.radius;
  };
}

/** Plain arrays, so a worker can hand them over without copying. */
export interface Carved {
  position: Float32Array<ArrayBuffer>;
  normal: Float32Array<ArrayBuffer>;
  wear: Float32Array<ArrayBuffer>;
  index: Uint32Array<ArrayBuffer>;
}

/**
 * Meshes the field with naive surface nets. `wear` holds what the stone shader
 * needs per vertex: openness of the crevice, sharpness of the edge, depth 0 top to 1 base.
 */
export function carve(shape: Shape, cell: number, noise: Noise): Carved {
  const pad = 2.5 * cell;
  let field: Field;
  let lo: [number, number, number], hi: [number, number, number], height: number;
  if (shape.kind === "rock") {
    const r = shape.radius * 1.2 + pad;
    field = rockField(shape, noise);
    lo = [-r, -r, -r];
    hi = [r, r, r];
    height = shape.radius * 2;
  } else {
    field = capField(shape, noise);
    height = shape.height;
    const g = shape.flare + 0.12 + pad;
    lo = [Math.min(...shape.rects.map((r) => r[0] - r[2])) - g, -height - 0.2 - pad, Math.min(...shape.rects.map((r) => r[1] - r[3])) - g];
    hi = [Math.max(...shape.rects.map((r) => r[0] + r[2])) + g, pad + 0.05, Math.max(...shape.rects.map((r) => r[1] + r[3])) + g];
  }
  const nx = Math.ceil((hi[0] - lo[0]) / cell) + 1;
  const ny = Math.ceil((hi[1] - lo[1]) / cell) + 1;
  const nz = Math.ceil((hi[2] - lo[2]) / cell) + 1;
  const sx = 1, sy = nx, sz = nx * ny;
  const grid = new Float32Array(nx * ny * nz);
  for (let k = 0, i = 0; k < nz; k++) {
    for (let j = 0; j < ny; j++)
      for (let q = 0; q < nx; q++, i++) grid[i] = field(lo[0] + q * cell, lo[1] + j * cell, lo[2] + k * cell);
  }

  const sample = (x: number, y: number, z: number) => {
    const px = Math.min(Math.max((x - lo[0]) / cell, 0), nx - 1.001);
    const py = Math.min(Math.max((y - lo[1]) / cell, 0), ny - 1.001);
    const pz = Math.min(Math.max((z - lo[2]) / cell, 0), nz - 1.001);
    const ix = Math.floor(px), iy = Math.floor(py), iz = Math.floor(pz);
    const fx = px - ix, fy = py - iy, fz = pz - iz;
    const i = ix + iy * sy + iz * sz;
    const row = (b: number) => grid[b] + (grid[b + 1] - grid[b]) * fx;
    const a = row(i) + (row(i + sy) - row(i)) * fy;
    const b = row(i + sz) + (row(i + sz + sy) - row(i + sz)) * fy;
    return a + (b - a) * fz;
  };

  const ids = new Int32Array(grid.length).fill(-1);
  const pos: number[] = [], nor: number[] = [], wear: number[] = [], index: number[] = [];
  const corners = [0, sx, sy, sx + sy, sz, sx + sz, sy + sz, sx + sy + sz];
  const edges = [[0, 1], [2, 3], [4, 5], [6, 7], [0, 2], [1, 3], [4, 6], [5, 7], [0, 4], [1, 5], [2, 6], [3, 7]];
  for (let k = 0; k < nz - 1; k++) {
    for (let j = 0; j < ny - 1; j++)
      for (let q = 0; q < nx - 1; q++) {
        const i = q + j * sy + k * sz;
        let mask = 0;
        for (let c = 0; c < 8; c++) if (grid[i + corners[c]] < 0) mask |= 1 << c;
        if (mask === 0 || mask === 255) continue;
        let x = 0, y = 0, z = 0, count = 0;
        for (const [a, b] of edges) {
          if (((mask >> a) & 1) === ((mask >> b) & 1)) continue;
          const va = grid[i + corners[a]], t = va / (va - grid[i + corners[b]]);
          x += (a & 1) + ((b & 1) - (a & 1)) * t;
          y += ((a >> 1) & 1) + (((b >> 1) & 1) - ((a >> 1) & 1)) * t;
          z += (a >> 2) + ((b >> 2) - (a >> 2)) * t;
          count++;
        }
        x = lo[0] + (q + x / count) * cell;
        y = lo[1] + (j + y / count) * cell;
        z = lo[2] + (k + z / count) * cell;
        const e = cell * 0.75;
        let gx = sample(x + e, y, z) - sample(x - e, y, z);
        let gy = sample(x, y + e, z) - sample(x, y - e, z);
        let gz = sample(x, y, z + e) - sample(x, y, z - e);
        const len = Math.hypot(gx, gy, gz) || 1;
        gx /= len;
        gy /= len;
        gz /= len;
        ids[i] = pos.length / 3;
        pos.push(x, y, z);
        nor.push(gx, gy, gz);
        const open = sample(x + gx * 0.22, y + gy * 0.22, z + gz * 0.22) / 0.22;
        const solid = -sample(x - gx * 0.14, y - gy * 0.14, z - gz * 0.14) / 0.14;
        wear.push(clamp01(open), clamp01(1.05 - solid), clamp01(-y / height));
      }
  }
  const quad = (a: number, b: number, c: number, d: number, flip: boolean) =>
    flip ? index.push(a, c, b, b, c, d) : index.push(a, b, c, b, d, c);
  for (let k = 1; k < nz - 1; k++)
    for (let j = 1; j < ny - 1; j++)
      for (let q = 1; q < nx - 1; q++) {
        const i = q + j * sy + k * sz;
        const inside = grid[i] < 0;
        if (inside !== grid[i + sx] < 0) quad(ids[i - sy - sz], ids[i - sz], ids[i - sy], ids[i], !inside);
        if (inside !== grid[i + sy] < 0) quad(ids[i - sx - sz], ids[i - sx], ids[i - sz], ids[i], !inside);
        if (inside !== grid[i + sz] < 0) quad(ids[i - sx - sy], ids[i - sy], ids[i - sx], ids[i], !inside);
      }

  return {
    position: new Float32Array(pos),
    normal: new Float32Array(nor),
    wear: new Float32Array(wear),
    index: new Uint32Array(index),
  };
}

/** Mean height of the upward faces within `radius` of a point. */
export function topAt({ position, normal }: Carved, x: number, z: number, radius: number) {
  let sum = 0, count = 0;
  for (let i = 0; i < position.length; i += 3)
    if (normal[i + 1] > 0.8 && Math.hypot(position[i] - x, position[i + 2] - z) < radius) {
      sum += position[i + 1];
      count++;
    }
  return count ? sum / count : 0;
}
