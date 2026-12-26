export const NOISE_SIZE = 64;
const N = NOISE_SIZE;
/** Largest slope the 8-bit gradient channels can hold, in value per tile. */
export const SLOPE_RANGE = 24;

export function random(seed: number) {
  let s = seed | 0;
  return () => {
    s = (s + 0x6d2b79f5) | 0;
    let t = Math.imul(s ^ (s >>> 15), 1 | s);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

/** One tile of three-octave gradient noise, about -1..1, repeating every 1 unit. */
function bakeTile() {
  const next = random(7);
  const perm = Uint8Array.from({ length: 256 }, (_, i) => i);
  for (let i = 255; i > 0; i--) {
    const j = Math.floor(next() * (i + 1));
    [perm[i], perm[j]] = [perm[j], perm[i]];
  }
  const grads = Float32Array.from({ length: 768 }, () => next() * 2 - 1);
  const tile = new Float32Array(N * N * N);
  for (const [period, amp] of [[4, 1.1], [8, 0.6], [16, 0.34]]) {
    const step = period / N;
    for (let z = 0, o = 0; z < N; z++) {
      const pz = z * step, iz = Math.floor(pz), fz = pz - iz, wz = fz * fz * (3 - 2 * fz);
      for (let y = 0; y < N; y++) {
        const py = y * step, iy = Math.floor(py), fy = py - iy, wy = fy * fy * (3 - 2 * fy);
        for (let x = 0; x < N; x++, o++) {
          const px = x * step, ix = Math.floor(px), fx = px - ix, wx = fx * fx * (3 - 2 * fx);
          let sum = 0;
          for (let c = 0; c < 8; c++) {
            const cx = c & 1, cy = (c >> 1) & 1, cz = c >> 2;
            const h = perm[(perm[(perm[(ix + cx) % period] + ((iy + cy) % period)) & 255] + ((iz + cz) % period)) & 255] * 3;
            const w = (cx ? wx : 1 - wx) * (cy ? wy : 1 - wy) * (cz ? wz : 1 - wz);
            sum += w * (grads[h] * (fx - cx) + grads[h + 1] * (fy - cy) + grads[h + 2] * (fz - cz));
          }
          tile[o] += sum * amp;
        }
      }
    }
  }
  return tile;
}

export interface Noise {
  /** Trilinear lookup, used to shape geometry on the CPU. */
  at: (x: number, y: number, z: number) => number;
  /** The same tile as RGBA bytes for shaders: rgb is the gradient, a is the value. */
  texels: Uint8Array<ArrayBuffer>;
}

export function createNoise(): Noise {
  const tile = bakeTile();
  const M = N - 1;
  const get = (x: number, y: number, z: number) => tile[(((z & M) * N + (y & M)) * N) + (x & M)];
  const texels = new Uint8Array(N * N * N * 4);
  const slope = (d: number) => Math.min(Math.max((d * N * 0.5) / SLOPE_RANGE, -1), 1) * 127.5 + 127.5;
  for (let z = 0, o = 0; z < N; z++) {
    for (let y = 0; y < N; y++)
      for (let x = 0; x < N; x++, o += 4) {
        texels[o] = slope(get(x + 1, y, z) - get(x - 1, y, z));
        texels[o + 1] = slope(get(x, y + 1, z) - get(x, y - 1, z));
        texels[o + 2] = slope(get(x, y, z + 1) - get(x, y, z - 1));
        texels[o + 3] = Math.min(Math.max(get(x, y, z) * 127.5 + 127.5, 0), 255);
      }
  }

  return {
    texels,
    at(x, y, z) {
      const px = x * N, py = y * N, pz = z * N;
      const ix = Math.floor(px), iy = Math.floor(py), iz = Math.floor(pz);
      const fx = px - ix, fy = py - iy, fz = pz - iz;
      const row = (j: number, k: number) => {
        const a = get(ix, iy + j, iz + k);
        return a + (get(ix + 1, iy + j, iz + k) - a) * fx;
      };
      const a = row(0, 0) + (row(1, 0) - row(0, 0)) * fy;
      const b = row(0, 1) + (row(1, 1) - row(0, 1)) * fy;
      return a + (b - a) * fz;
    },
  };
}
