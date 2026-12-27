import type { Capsule } from "../world";

export interface SimOptions {
  nx: number;
  ny: number;
  length: number;
  topWidth: number;
  hemWidth: number;
  substeps: number;
}

export interface SimEnv {
  time: number;
  wind: [number, number, number];
  gust: number;
  /** Sideways pull (m/s2) that fans the cloth out from its centre line, along `axis`. */
  spread: number;
  axis: [number, number];
  /** Unit vector out of his back. The top of the cloth never goes round to the other side. */
  back: [number, number, number];
  /** Last woven row. Rows below it are loose warp threads with no weft holding them together. */
  wovenRow: number;
  push: { p: [number, number, number]; v: [number, number, number]; radius: number };
  capsules: readonly Capsule[];
  /** Everything here is measured from this point, so flying does not tear the cloth. `out` is in world space. */
  origin: [number, number, number];
}

const TICK = 1 / 60;
const MAX_TICKS = 3;
const GRAVITY = -9.81;
const MAX_SPEED = 11;
const SKIN = 0.018;
const FLOOR = 0.03;
/** Share of the cloth, from the collar down, that is kept behind his shoulders, and how far past them it may go, in metres. */
const KEPT = 0.36;
const SLACK = 0.03;
const LOOSE_COMPLIANCE = 4e-3;

/**
 * XPBD cloth at a fixed 60 Hz tick: many substeps with one Gauss-Seidel pass each.
 * Speed, wind force and stretch are all bounded, so no input can make it blow up.
 */
export class CapeSim {
  readonly count: number;
  readonly pos: Float32Array;
  /** Collar row, xyz per column. The owner writes it before `advance`. */
  readonly pins: Float32Array;
  /** xyz0 per particle, interpolated between ticks, ready for an RGBA32F texture. */
  readonly out: Float32Array<ArrayBuffer>;
  private readonly prev: Float32Array;
  private readonly last: Float32Array;
  private readonly vel: Float32Array;
  private readonly acc: Float32Array;
  private readonly tether: Float32Array;
  private readonly links: Uint16Array;
  private readonly rest: Float32Array;
  private readonly soft: Float32Array;
  /** 1 for links across the cloth, which only exist where it is woven. */
  private readonly weft: Uint8Array;
  private readonly row: Uint16Array;
  private debt = 0;

  constructor(readonly o: SimOptions) {
    const { nx, ny, length, topWidth, hemWidth } = o;
    const n = (this.count = nx * ny);
    const vec = () => new Float32Array(n * 3);
    this.pos = vec();
    this.prev = vec();
    this.last = vec();
    this.vel = vec();
    this.acc = vec();
    this.pins = new Float32Array(nx * 3);
    this.out = new Float32Array(n * 4);
    this.tether = new Float32Array(n);

    const flat = (i: number, j: number) => {
      const v = j / (ny - 1);
      return [(i / (nx - 1) - 0.5) * (topWidth + (hemWidth - topWidth) * v), v * length];
    };
    const links: number[] = [];
    const rest: number[] = [];
    const soft: number[] = [];
    const weft: number[] = [];
    const row: number[] = [];
    const link = (i0: number, j0: number, i1: number, j1: number, compliance: number, across: 0 | 1) => {
      if (i1 < 0 || i1 >= nx || j1 >= ny) return;
      const a = flat(i0, j0);
      const b = flat(i1, j1);
      links.push(j0 * nx + i0, j1 * nx + i1);
      rest.push(Math.hypot(a[0] - b[0], a[1] - b[1]));
      soft.push(compliance);
      weft.push(across);
      row.push(j1);
    };
    for (let j = 0; j < ny; j++) {
      for (let i = 0; i < nx; i++) {
        this.tether[j * nx + i] = Math.hypot(flat(i, j)[0] - flat(i, 0)[0], flat(i, j)[1]) * 1.02;
        link(i, j, i + 1, j, 0, 1);
        link(i, j, i, j + 1, 0, 0);
        link(i, j, i + 1, j + 1, 3e-5, 1);
        link(i, j, i - 1, j + 1, 3e-5, 1);
        link(i, j, i + 2, j, 1e-4, 1);
        link(i, j, i, j + 2, 1.5e-4, 0);
      }
    }
    this.links = Uint16Array.from(links);
    this.rest = Float32Array.from(rest);
    this.soft = Float32Array.from(soft);
    this.weft = Uint8Array.from(weft);
    this.row = Uint16Array.from(row);
  }

  /** Hangs the cloth straight down from the current pins, at rest. */
  reset() {
    const { nx, ny, length } = this.o;
    for (let k = 0; k < this.count; k++) {
      const i = (k % nx) * 3;
      const v = Math.floor(k / nx) / (ny - 1);
      this.pos[k * 3] = this.pins[i] * (1 + 1.2 * v);
      this.pos[k * 3 + 1] = this.pins[i + 1] - v * length;
      this.pos[k * 3 + 2] = this.pins[i + 2] + 0.25 * Math.min(v * 4, 1);
    }
    this.vel.fill(0);
    this.prev.set(this.pos);
    this.last.set(this.pos);
    this.debt = 0;
  }

  /** Runs 0 to 3 fixed ticks for this frame and drops any time beyond that. */
  advance(dt: number, env: SimEnv) {
    this.debt = Math.min(this.debt + dt, MAX_TICKS * TICK);
    while (this.debt >= TICK) {
      this.last.set(this.pos);
      this.tick(env);
      this.debt -= TICK;
    }
    const a = this.debt / TICK;
    const { last, pos, out } = this;
    const [ox, oy, oz] = env.origin;
    for (let k = 0, s = 0, d = 0; k < this.count; k++, s += 3, d += 4) {
      out[d] = last[s] + (pos[s] - last[s]) * a + ox;
      out[d + 1] = last[s + 1] + (pos[s + 1] - last[s + 1]) * a + oy;
      out[d + 2] = last[s + 2] + (pos[s + 2] - last[s + 2]) * a + oz;
    }
  }

  private blow(env: SimEnv) {
    const { nx, ny } = this.o;
    const { pos: p, vel: q, acc } = this;
    const { time: t, gust: g, wind, push } = env;
    const pushScale = 1 / (push.radius * push.radius);
    for (let j = 0; j < ny; j++) {
      const loose = j > env.wovenRow;
      for (let i = 0; i < nx; i++) {
        const k = (j * nx + i) * 3;
        const x = p[k];
        const y = p[k + 1];
        const z = p[k + 2];
        /* Gust waves travel along the wind, so ripples run down the cloth instead of flickering. */
        const s =
          Math.sin(2.1 * x + 1.9 * y + 3.1 * t) * 0.5 +
          Math.sin(3.7 * y - 2.6 * x - 4.7 * t + 1.7) * 0.3 +
          Math.sin(0.61 * t) * 0.35;
        const across = i / (nx - 1);
        const fan = env.spread * (across * 2 - 1) * Math.min((3 * j) / ny, 1);
        /* The windward shoulder shelters its side, so the cloth opens like a sail instead of a scarf. */
        const bite = 1.2 - 0.65 * across;
        const near = Math.exp(-((x - push.p[0]) ** 2 + (y - push.p[1]) ** 2 + (z - push.p[2]) ** 2) * pushScale);
        const wx = wind[0] * bite * (1 + g * s) + push.v[0] * near - q[k];
        const wy = wind[1] * bite + g * 1.1 * s + push.v[1] * near - q[k + 1];
        const wz =
          wind[2] * (1 + g * s) + g * 2.4 * Math.sin(3.3 * x + 1.4 * y + 2.7 * t) + push.v[2] * near - q[k + 2];
        if (loose) {
          acc[k] = 2.4 * wx + fan * env.axis[0];
          acc[k + 1] = 2.4 * wy + GRAVITY;
          acc[k + 2] = 2.4 * wz + fan * env.axis[1];
          continue;
        }
        const l = (j * nx + Math.max(i - 1, 0)) * 3;
        const r = (j * nx + Math.min(i + 1, nx - 1)) * 3;
        const u = (Math.max(j - 1, 0) * nx + i) * 3;
        const d = (Math.min(j + 1, ny - 1) * nx + i) * 3;
        const ax = p[r] - p[l];
        const ay = p[r + 1] - p[l + 1];
        const az = p[r + 2] - p[l + 2];
        const bx = p[u] - p[d];
        const by = p[u + 1] - p[d + 1];
        const bz = p[u + 2] - p[d + 2];
        let mx = ay * bz - az * by;
        let my = az * bx - ax * bz;
        let mz = ax * by - ay * bx;
        const m = 1 / (Math.sqrt(mx * mx + my * my + mz * mz) || 1);
        mx *= m;
        my *= m;
        mz *= m;
        const f = Math.max(-55, Math.min(55, 3.1 * (wx * mx + wy * my + wz * mz)));
        acc[k] = f * mx + 0.35 * wx + fan * env.axis[0];
        acc[k + 1] = f * my + 0.35 * wy + GRAVITY;
        acc[k + 2] = f * mz + 0.35 * wz + fan * env.axis[1];
      }
    }
  }

  private tick(env: SimEnv) {
    this.blow(env);
    const { pos: p, prev, vel: q, acc, links, rest, soft, weft, row, pins, tether, count } = this;
    const { nx, substeps } = this.o;
    const h = TICK / substeps;
    const calm = 1 - Math.min(env.gust, 1);
    const damp = Math.exp(-(0.5 + 1.6 * calm) * h);
    const softness = 1 / (h * h);
    const pinned = nx * 3;
    const floor = FLOOR - env.origin[1];
    const kept = nx * Math.round(this.o.ny * KEPT);
    const [bx, by, bz] = env.back;
    for (let s = substeps; s >= 1; s--) {
      for (let k = pinned; k < p.length; k++) {
        const v = Math.max(-MAX_SPEED, Math.min(MAX_SPEED, (q[k] + acc[k] * h) * damp));
        prev[k] = p[k];
        p[k] += v * h;
      }
      for (let k = 0; k < pinned; k++) p[k] += (pins[k] - p[k]) / s;
      for (let c = 0; c < rest.length; c++) {
        const a = links[c * 2];
        const b = links[c * 2 + 1];
        const wa = a < nx ? 0 : 1;
        const wb = b < nx ? 0 : 1;
        if (wa + wb === 0) continue;
        const compliance = weft[c] === 1 && row[c] > env.wovenRow ? LOOSE_COMPLIANCE : soft[c];
        const i = a * 3;
        const j = b * 3;
        const dx = p[i] - p[j];
        const dy = p[i + 1] - p[j + 1];
        const dz = p[i + 2] - p[j + 2];
        const d = Math.sqrt(dx * dx + dy * dy + dz * dz);
        if (d < 1e-7) continue;
        const l = (rest[c] - d) / ((wa + wb + compliance * softness) * d);
        p[i] += dx * l * wa;
        p[i + 1] += dy * l * wa;
        p[i + 2] += dz * l * wa;
        p[j] -= dx * l * wb;
        p[j + 1] -= dy * l * wb;
        p[j + 2] -= dz * l * wb;
      }
      for (let k = nx; k < count; k++) {
        const i = k * 3;
        const r = (k % nx) * 3;
        const dx = p[i] - p[r];
        const dy = p[i + 1] - p[r + 1];
        const dz = p[i + 2] - p[r + 2];
        const d2 = dx * dx + dy * dy + dz * dz;
        const max = tether[k];
        if (d2 > max * max) {
          const f = max / Math.sqrt(d2);
          p[i] = p[r] + dx * f;
          p[i + 1] = p[r + 1] + dy * f;
          p[i + 2] = p[r + 2] + dz * f;
        }
        if (p[i + 1] < floor) p[i + 1] = floor;
        if (k < kept) {
          // Softly, so it slides back over the shoulder and does not snap.
          const past = (p[i] - p[r]) * bx + (p[i + 1] - p[r + 1]) * by + (p[i + 2] - p[r + 2]) * bz + SLACK;
          if (past < 0) {
            p[i] -= past * bx * 0.3;
            p[i + 1] -= past * by * 0.3;
            p[i + 2] -= past * bz * 0.3;
          }
        }
      }
      for (const capsule of env.capsules) this.collide(capsule);
      for (let k = pinned; k < p.length; k++) q[k] = (p[k] - prev[k]) / h;
    }
  }

  private collide({ a, b, r: radius }: Capsule) {
    const { pos: p, prev } = this;
    const r = radius + SKIN;
    const ex = b[0] - a[0];
    const ey = b[1] - a[1];
    const ez = b[2] - a[2];
    const ee = ex * ex + ey * ey + ez * ez || 1;
    for (let k = this.o.nx * 3; k < p.length; k += 3) {
      const x = p[k] - a[0];
      const y = p[k + 1] - a[1];
      const z = p[k + 2] - a[2];
      const t = Math.max(0, Math.min(1, (x * ex + y * ey + z * ez) / ee));
      const dx = x - ex * t;
      const dy = y - ey * t;
      const dz = z - ez * t;
      const d2 = dx * dx + dy * dy + dz * dz;
      if (d2 >= r * r || d2 < 1e-12) continue;
      const f = r / Math.sqrt(d2) - 1;
      p[k] += dx * f;
      p[k + 1] += dy * f;
      p[k + 2] += dz * f;
      /* Friction: bleed off part of the contact velocity. */
      prev[k] += (p[k] - prev[k]) * 0.2;
      prev[k + 1] += (p[k + 1] - prev[k + 1]) * 0.2;
      prev[k + 2] += (p[k + 2] - prev[k + 2]) * 0.2;
    }
  }
}
