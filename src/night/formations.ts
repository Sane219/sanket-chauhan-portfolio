import { Matrix4, Quaternion, Vector3 } from "three";
import { THREADS } from "@/scene/sky/emblem";

/** Where every plate of the machine sits. Built once per shape, then copied to the GPU. */
export interface Formation {
  /** x, y, z, and how hot the plate glows (0..1). */
  place: Float32Array;
  turn: Float32Array;
  /** Width, height, thickness. */
  size: Float32Array;
  /** Turns per second around the z axis through the middle. */
  spin: Float32Array;
}
interface Plate {
  at: Vector3;
  /** Which way the face of the plate looks. */
  face: Vector3;
  size: [number, number, number];
  heat?: number;
  spin?: number;
  up?: Vector3;
}

const UP = new Vector3(0, 1, 0);
const FRONT = new Vector3(0, 0, 1);
const seeded = (seed: number) => {
  let s = seed;
  return () => (s = (s * 16807) % 2147483647) / 2147483647;
};
const ease = (from: number, to: number, x: number) => {
  const t = Math.min(Math.max((x - from) / (to - from), 0), 1);
  return t * t * (3 - 2 * t);
};

/** Fits any list of plates to the fixed number the machine owns: extra ones are dropped evenly, missing ones hide. */
function build(count: number, plates: Plate[]): Formation {
  const f: Formation = {
    place: new Float32Array(count * 4),
    turn: new Float32Array(count * 4),
    size: new Float32Array(count * 3),
    spin: new Float32Array(count),
  };
  const basis = new Matrix4();
  const q = new Quaternion();
  const x = new Vector3();
  const y = new Vector3();
  const z = new Vector3();
  const step = Math.max(plates.length / count, 1);
  for (let i = 0; i < count; i++) {
    const spare = i >= plates.length;
    const plate = plates[spare ? i % plates.length : Math.floor(i * step)];
    z.copy(plate.face).normalize();
    x.crossVectors(plate.up ?? UP, z);
    if (x.lengthSq() < 1e-4) x.crossVectors(FRONT, z);
    x.normalize();
    y.crossVectors(z, x);
    q.setFromRotationMatrix(basis.makeBasis(x, y, z));
    f.place.set([plate.at.x, plate.at.y, plate.at.z, plate.heat ?? 0], i * 4);
    f.turn.set([q.x, q.y, q.z, q.w], i * 4);
    f.size.set(spare ? [0.001, 0.001, 0.001] : plate.size, i * 3);
    f.spin[i] = plate.spin ?? 0;
  }
  return f;
}

/** Distance from the middle of the head to its shell, for a direction. An armoured cowl of our own, no ears. */
const cowl = (d: Vector3) => {
  const jaw = ease(-0.15, -0.95, d.y);
  const wide = 0.8 - 0.1 * jaw;
  const deep = 0.94 - 0.06 * jaw;
  let r = 1 / Math.hypot(d.x / wide, d.y / (d.y > 0 ? 1.08 : 1.02), d.z / deep);
  // The chin is a flat block, not a point.
  r = Math.min(r, 0.86 / Math.max(-d.y, 0.01));
  const front = ease(0.25, 0.75, d.z);
  const side = Math.abs(d.x);
  // Brow, ridge over the crown, cheek planes, and the hollows the eyes look out of.
  r += front * 0.1 * Math.exp(-(((d.y - 0.2 - side * 0.28) / 0.09) ** 2));
  r += 0.07 * Math.exp(-((d.x / 0.07) ** 2)) * ease(-0.2, 0.5, d.y);
  r += front * 0.06 * Math.exp(-((d.x / 0.1) ** 2)) * ease(-0.45, -0.1, d.y);
  r -= front * 0.12 * Math.exp(-(((d.y + 0.0 - side * 0.22) / 0.1) ** 2)) * ease(0.06, 0.16, side) * ease(0.62, 0.42, side);
  r -= 0.1 * ease(0.35, 0.6, side) * ease(-0.05, -0.45, d.y) * ease(-0.1, 0.4, d.z);
  return r;
};
const shell = (d: Vector3, out: Vector3) => out.copy(d).multiplyScalar(cowl(d));

function mask(count: number): Plate[] {
  const plates: Plate[] = [];
  const head = Math.floor(count * 0.66);
  const d = new Vector3();
  const [a, b, p] = [new Vector3(), new Vector3(), new Vector3()];
  for (let i = 0; i < head; i++) {
    const y = 1 - (2 * (i + 0.5)) / head;
    const turn = i * 2.399963;
    const ring = Math.sqrt(1 - y * y);
    d.set(Math.cos(turn) * ring, y, Math.sin(turn) * ring);
    if (y < -0.9) continue;
    shell(d, p);
    const across = new Vector3().crossVectors(UP, d).normalize();
    const along = new Vector3().crossVectors(d, across);
    shell(a.copy(d).addScaledVector(across, 0.02).normalize(), a);
    shell(b.copy(d).addScaledVector(along, 0.02).normalize(), b);
    const face = new Vector3().crossVectors(a.sub(p), b.sub(p)).normalize();
    const side = Math.abs(d.x);
    const slit = d.z > 0.5 && side > 0.13 && side < 0.5 && Math.abs(d.y - 0.0 - (side - 0.3) * 0.38) < 0.052 - (side - 0.3) * 0.05;
    const at = new Vector3(p.x, p.y + 0.62, p.z).addScaledVector(face, slit ? -0.03 : 0);
    plates.push({ at, face, size: slit ? [0.11, 0.05, 0.03] : [0.115, 0.15, 0.03], heat: slit ? 1 : 0 });
  }
  const throat = Math.floor((count - plates.length) * 0.16);
  for (let i = 0; i < throat; i++) {
    const row = i % 9;
    const angle = (Math.floor(i / 9) / Math.ceil(throat / 9)) * Math.PI * 2 + row * 0.12;
    const face = new Vector3(Math.sin(angle), 0.1, Math.cos(angle));
    const wide = 0.44 + 0.05 * Math.cos(row * 0.7);
    plates.push({ at: new Vector3(face.x * wide, -0.02 - row * 0.075, face.z * wide), face, size: [0.13, 0.06, 0.05] });
  }
  // Collar and shoulders in long overlapping plates, one hot seam at the chest.
  const rest = count - plates.length;
  for (let i = 0; i < rest; i++) {
    const u = ((i * 0.754877) % 1) * 2 - 1;
    const v = (i * 0.569840) % 1;
    const angle = u * Math.PI * 0.72;
    const spread = 0.42 + 1.75 * v ** 0.8;
    const at = new Vector3(Math.sin(angle) * spread * 1.15, -0.46 - 0.95 * v ** 1.6 - 0.16 * Math.abs(Math.sin(angle)) * v, Math.cos(angle) * spread * 0.52);
    const face = new Vector3(Math.sin(angle) * 0.8, 0.75 - 0.45 * v, Math.cos(angle) * 0.95);
    const seam = Math.abs(at.x) < 0.045 + v * 0.02 && at.z > 0 && v > 0.35;
    plates.push({ at, face, size: [0.2, 0.17, 0.035], heat: seam ? 0.8 : 0 });
  }
  return plates;
}

/** A city at night: one tall block per job, streets between the rest. */
function city(count: number): Plate[] {
  const next = seeded(11);
  const jobs: [number, number, number][] = [[-0.15, 0.2, 3.5], [1.25, 0.75, 2.2], [-1.4, 0.85, 1.75]];
  const towers: [number, number, number, number][] = jobs.map(([x, z, h]) => [x, z, h, 0.42]);
  for (let gx = -6; gx <= 6; gx++) {
    for (let gz = -5; gz <= 3; gz++) {
      const x = gx * 0.5 + (next() - 0.5) * 0.12;
      const z = gz * 0.5 + (next() - 0.5) * 0.12;
      if (jobs.some(([jx, jz]) => Math.hypot(jx - x, jz - z) < 0.45)) continue;
      const h = 0.25 + 1.5 * next() ** 2 * Math.exp(-(x * x + z * z) / 5) + 0.3 * next();
      towers.push([x, z, h, 0.26 + 0.14 * next()]);
    }
  }
  const tall = towers.reduce((sum, t) => sum + t[2], 0);
  const floor = tall / (count * 0.97);
  return towers.flatMap(([x, z, h, w], tower) => {
    const floors = Math.max(Math.round(h / floor), 2);
    return Array.from({ length: floors }, (_, i): Plate => {
      const y = (i / floors) * h;
      const narrow = tower < 3 ? 1 - 0.38 * ease(0.55, 0.6, y / h) - 0.3 * ease(0.86, 0.88, y / h) : 1;
      const lit = tower < 3 ? i % 5 === 0 || i > floors - 3 : next() > 0.94;
      return {
        at: new Vector3(x, y - 1.45, z),
        face: UP,
        up: FRONT,
        size: [w * narrow, w * narrow, Math.min(floor * 0.7, 0.09)],
        heat: lit ? (tower < 3 ? 0.75 : 0.4) : 0,
      };
    });
  });
}

/** Seven sectors around a core, one per skill. Rings turn against each other. */
export const SECTORS = 7;
function reactor(count: number): Plate[] {
  const rings = [0.42, 0.62, 0.95, 1.18, 1.42, 1.78, 2.02, 2.24];
  const total = rings.reduce((a, b) => a + b, 0);
  return rings.flatMap((r, ring) => {
    const n = Math.round((count * r) / total / 2);
    return Array.from({ length: n * 2 }, (_, k): Plate | null => {
      const layer = k % 2;
      const angle = (Math.floor(k / 2) / n) * Math.PI * 2;
      const sector = ((angle / (Math.PI * 2)) * SECTORS) % 1;
      if (ring > 1 && ring < 7 && (sector < 0.055 || sector > 0.945)) return null;
      const out = new Vector3(Math.cos(angle), Math.sin(angle), 0);
      const depth = 0.28 * Math.sin(ring * 1.9) + (layer ? -0.13 : 0);
      const hot = ring === 0 ? 1 : ring === 4 && layer === 0 && k % 6 === 0 ? 0.7 : ring === 7 && k % 10 === 0 ? 0.5 : 0;
      return {
        at: out.clone().multiplyScalar(r).setZ(depth),
        face: new Vector3(out.x * 0.35 * (ring % 2 ? 1 : -1), out.y * 0.35 * (ring % 2 ? 1 : -1), 1),
        up: out,
        size: [((Math.PI * 2 * r) / n) * 0.86, ring > 4 ? 0.2 : 0.16, 0.045],
        heat: hot,
        spin: [0.09, -0.06, 0, 0.03, -0.02, 0, 0, 0.012][ring],
      };
    }).filter((p): p is Plate => p !== null);
  });
}

/** legoOS: bricks with studs, pulled apart. */
function bricks(count: number): Plate[] {
  const cells = Array.from({ length: 27 }, (_, i) => [(i % 3) - 1, (Math.floor(i / 3) % 3) - 1, Math.floor(i / 9) - 1]);
  const each = Math.floor(count / 27);
  const sides = [[1, 0, 0], [-1, 0, 0], [0, 1, 0], [0, -1, 0], [0, 0, 1], [0, 0, -1]].map((s) => new Vector3(...s));
  const grid = Math.max(Math.floor(Math.sqrt(each / 6)), 2);
  return cells.flatMap(([cx, cy, cz], cell) => {
    const middle = new Vector3(cx, cy, cz).multiplyScalar(1.12);
    return sides.flatMap((side) => {
      const u = new Vector3(side.y, side.z, side.x);
      const v = new Vector3().crossVectors(side, u);
      return Array.from({ length: grid * grid }, (_, k): Plate => {
        const a = ((k % grid) + 0.5) / grid - 0.5;
        const b = (Math.floor(k / grid) + 0.5) / grid - 0.5;
        const w = 0.8 / grid;
        return {
          at: middle.clone().addScaledVector(side, 0.4).addScaledVector(u, a * 0.8).addScaledVector(v, b * 0.8),
          face: side,
          up: v,
          size: [w * 0.92, w * 0.92, side.y > 0 ? 0.13 : 0.05],
          heat: cell === 13 || (cell % 5 === 2 && side.y > 0 && k === 0) ? 0.8 : 0,
        };
      });
    });
  });
}

/** Klypup: a market drawn in candles. */
function candles(count: number): Plate[] {
  const next = seeded(23);
  const days = 23;
  const rows = 4;
  const each = Math.floor(count / (days * rows));
  return Array.from({ length: rows }).flatMap((_, row) => {
    let price = -0.5 + row * 0.12;
    return Array.from({ length: days }).flatMap((__, day) => {
      const move = (next() - 0.42) * 0.5;
      const [low, high] = [Math.min(price, price + move), Math.max(price, price + move) + 0.08];
      price += move;
      if (price > 1.4 || price < -1.2) price *= 0.7;
      return Array.from({ length: each }, (___, k): Plate => {
        const wick = k < 3;
        const t = (k + 0.5) / each;
        return {
          at: new Vector3((day - days / 2) * 0.21, wick ? (low + high) / 2 + (k - 1) * (high - low + 0.2) * 0.5 : low + (high - low) * t, 0.9 - row * 0.62),
          face: UP,
          up: FRONT,
          size: wick ? [0.02, 0.02, 0.3] : [0.14, 0.14, ((high - low) / each) * 0.8],
          heat: row === 0 && move > 0 ? 0.65 : 0,
        };
      });
    });
  });
}

/** OmniVault: a knowledge graph, nodes and the links between them. */
function graph(count: number): Plate[] {
  const next = seeded(5);
  const nodes = Array.from({ length: 17 }, (_, i) => {
    const y = 1 - (2 * (i + 0.5)) / 17;
    const turn = i * 2.399963;
    const ring = Math.sqrt(1 - y * y) * (0.75 + 0.35 * next());
    return i === 0 ? new Vector3() : new Vector3(Math.cos(turn) * ring * 2, y * 1.6, Math.sin(turn) * ring * 1.3);
  });
  const links = nodes.flatMap((from, i) =>
    nodes
      .map((to, j) => ({ j, far: from.distanceTo(to) }))
      .filter(({ j }) => j > i)
      .sort((a, b) => a.far - b.far)
      .slice(0, 2)
      .map(({ j }) => [from, nodes[j]] as const),
  );
  const onNode = Math.floor((count * 0.68) / nodes.length);
  const onLink = Math.floor((count * 0.32) / links.length);
  return [
    ...nodes.flatMap((node, n) => {
      const r = n === 0 ? 0.52 : 0.2 + 0.14 * next();
      return Array.from({ length: onNode }, (_, i): Plate => {
        const y = 1 - (2 * (i + 0.5)) / onNode;
        const ring = Math.sqrt(1 - y * y);
        const face = new Vector3(Math.cos(i * 2.399963) * ring, y, Math.sin(i * 2.399963) * ring);
        const w = r * 0.36;
        return { at: node.clone().addScaledVector(face, r), face, size: [w, w, 0.03], heat: n === 0 && i % 3 === 0 ? 0.9 : i % 19 === 0 ? 0.5 : 0 };
      });
    }),
    ...links.flatMap(([from, to]) => {
      const along = to.clone().sub(from);
      return Array.from({ length: onLink }, (_, i): Plate => ({
        at: from.clone().addScaledVector(along, (i + 0.5) / onLink),
        face: new Vector3(0, 0, 1).cross(along),
        up: along,
        size: [0.03, (along.length() / onLink) * 0.7, 0.03],
        heat: 0.25,
      }));
    }),
  ];
}

/** LexisLocal: a document fanned open into its pages. */
function pages(count: number): Plate[] {
  const sheets = 15;
  const cols = 9;
  const rows = Math.floor(count / sheets / cols);
  return Array.from({ length: sheets }).flatMap((_, sheet) => {
    const angle = (sheet / (sheets - 1) - 0.5) * 2.7;
    const out = new Vector3(Math.sin(angle), 0, Math.cos(angle));
    const face = new Vector3(Math.cos(angle), 0, -Math.sin(angle));
    return Array.from({ length: cols * rows }, (__, k): Plate => {
      const c = k % cols;
      const r = Math.floor(k / cols);
      const line = r % 3 !== 0;
      const at = out.clone().multiplyScalar(0.18 + ((c + 0.5) / cols) * 1.95);
      at.y = (r / (rows - 1) - 0.5) * 2.9;
      at.z -= 0.7;
      return {
        at,
        face,
        size: [(1.95 / cols) * (line ? 1 : 0.9), (2.9 / rows) * (line ? 0.55 : 0.8), 0.02],
        heat: sheet === 7 && line && c < 3 + ((r * 7) % 6) ? 0.55 : 0,
      };
    });
  });
}

/** The same emblem the hero lights in the sky, cut from armour. */
function signal(count: number): Plate[] {
  const strokes = THREADS.filter((t) => t.half > 0.02);
  const inFrame = strokes.map((t, i) => (i === 0 ? t.points.filter((p) => p.y > -0.95) : t.points));
  const each = Math.floor(count / strokes.length / 3);
  return inFrame.flatMap((points, s) =>
    Array.from({ length: each * 3 }, (_, k): Plate => {
      const layer = k % 3;
      const at = (Math.floor(k / 3) / (each - 1)) * (points.length - 1);
      const i = Math.min(Math.floor(at), points.length - 2);
      const p = points[i].clone().lerp(points[i + 1], at - i);
      const run = points[i + 1].clone().sub(points[i]);
      const wide = s === 0 ? 0.13 : 0.22;
      return {
        at: new Vector3(p.x * 2, p.y * 1.9 + 0.1, (1 - layer) * 0.14),
        face: FRONT,
        up: new Vector3(run.x, run.y, 0),
        size: [wide * (layer === 0 ? 0.36 : 1), 0.055, 0.1],
        heat: layer === 0 ? 1 : 0,
      };
    }),
  );
}

const BUILDERS: Record<string, (count: number) => Plate[]> = {
  intro: mask,
  experience: city,
  skills: reactor,
  "projects:0": bricks,
  "projects:1": candles,
  "projects:2": graph,
  "projects:3": pages,
  contact: signal,
};

export function createFormations(count: number) {
  const made = new Map<string, Formation>();
  return (name: string): Formation => {
    const known = made.get(name);
    if (known) return known;
    const builder = BUILDERS[name];
    if (!builder) throw new Error(`The machine has no formation called "${name}"`);
    const formation = build(count, builder(count));
    made.set(name, formation);
    return formation;
  };
}
