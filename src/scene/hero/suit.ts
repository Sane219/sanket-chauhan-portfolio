import { BufferAttribute, BufferGeometry, Color, Float32BufferAttribute, MathUtils, Matrix4, Uint16BufferAttribute, Vector3 } from "three";
import { sculpt, SOLE } from "./rig";

const { smoothstep, clamp } = MathUtils;

/** Skinning influences, bone index to weight. */
type Influence = Map<number, number>;

/** How a surface is shaded. `rib` is the pitch of the woven rib in metres, 0 for none. */
interface Fabric {
  color: Color;
  roughness: number;
  metalness: number;
  rib: number;
}
const fabric = (color: string, roughness: number, metalness: number, rib: number): Fabric => ({
  color: new Color(color), roughness, metalness, rib,
});
const FABRIC = {
  slate: fabric("#666b7e", 0.56, 0.12, 0.013),
  indigo: fabric("#474264", 0.62, 0.06, 0.011),
  leather: fabric("#3a3046", 0.46, 0.08, 0),
  sole: fabric("#241d2c", 0.8, 0, 0),
  lining: fabric("#8c1228", 0.8, 0, 0),
  gold: fabric("#e09a34", 0.5, 0.62, 0),
};

/** Growing buffers for everything he wears over the base cloth. One mesh, one draw call. */
class Garment {
  private position: number[] = [];
  private normal: number[] = [];
  private rest: number[] = [];
  private color: number[] = [];
  /** roughness, metalness, rib pitch, distance to the hem */
  private fabric: number[] = [];
  private skinIndex: number[] = [];
  private skinWeight: number[] = [];
  private index: number[] = [];

  get size() {
    return this.rest.length / 3;
  }
  /** Where the next piece starts, for `smooth`. */
  mark() {
    return { vertex: this.size, index: this.index.length };
  }
  /** `rest` is in rest space; sculpting happens here, once. */
  vertex(rest: Vector3, normal: Vector3, f: Fabric, hem: number, skin: Influence): number {
    const id = this.size;
    this.rest.push(rest.x, rest.y, rest.z);
    const p = sculpt(tmp.copy(rest));
    this.position.push(p.x, p.y, p.z);
    this.normal.push(normal.x, normal.y, normal.z);
    this.color.push(f.color.r, f.color.g, f.color.b);
    this.fabric.push(f.roughness, f.metalness, f.rib, hem);
    const top = [...skin].sort((a, b) => b[1] - a[1]).slice(0, 4);
    const total = top.reduce((sum, [, w]) => sum + w, 0);
    for (let i = 0; i < 4; i++) {
      this.skinIndex.push(top[i]?.[0] ?? 0);
      this.skinWeight.push((top[i]?.[1] ?? 0) / total);
    }
    return id;
  }
  face(...ids: number[]) {
    for (let i = 2; i < ids.length; i++) this.index.push(ids[0], ids[i - 1], ids[i]);
  }
  /** Derives the normals of everything added since `start` from its faces. */
  smooth(start: { vertex: number; index: number }) {
    const n = this.normal;
    n.fill(0, start.vertex * 3);
    const [a, b, c] = [new Vector3(), new Vector3(), new Vector3()];
    for (let i = start.index; i < this.index.length; i += 3) {
      const ids = this.index.slice(i, i + 3);
      a.fromArray(this.rest, ids[0] * 3);
      b.fromArray(this.rest, ids[1] * 3).sub(a);
      c.fromArray(this.rest, ids[2] * 3).sub(a);
      b.cross(c);
      for (const id of ids) {
        n[id * 3] += b.x;
        n[id * 3 + 1] += b.y;
        n[id * 3 + 2] += b.z;
      }
    }
    for (let i = start.vertex * 3; i < n.length; i += 3) a.fromArray(n, i).normalize().toArray(n, i);
  }
  build(): BufferGeometry {
    const g = new BufferGeometry();
    g.setIndex(this.index);
    g.setAttribute("position", new Float32BufferAttribute(this.position, 3));
    g.setAttribute("normal", new Float32BufferAttribute(this.normal, 3));
    g.setAttribute("aRest", new Float32BufferAttribute(this.rest, 3));
    g.setAttribute("color", new Float32BufferAttribute(this.color, 3));
    g.setAttribute("aFabric", new Float32BufferAttribute(this.fabric, 4));
    g.setAttribute("skinIndex", new Uint16BufferAttribute(this.skinIndex, 4));
    g.setAttribute("skinWeight", new Float32BufferAttribute(this.skinWeight, 4));
    return g;
  }
}
const tmp = new Vector3();

/** The body with UV seams welded, so panels can be cut across them. */
export interface Body {
  points: Vector3[];
  normals: Vector3[];
  /** The same surface with the muscle detail relaxed, for stiff cloth to lie on. */
  relaxed: Vector3[];
  skins: Influence[];
  faces: number[][];
  /** Original vertex to welded vertex. */
  weld: number[];
  /** 0..1 contact shadow the panels leave on the cloth beneath. */
  shade: Float32Array;
}

export function weldBody(geometry: BufferGeometry): Body {
  const { aRest, normal, skinIndex, skinWeight } = geometry.attributes;
  const ids = new Map<string, number>();
  const points: Vector3[] = [];
  const skins: Influence[] = [];
  const normals: Vector3[] = [];
  const weld: number[] = [];
  for (let i = 0; i < aRest.count; i++) {
    const p = new Vector3().fromBufferAttribute(aRest, i);
    const key = p.toArray().map((x) => Math.round(x * 1e4)).join();
    let id = ids.get(key);
    if (id === undefined) {
      id = points.length;
      ids.set(key, id);
      points.push(p);
      normals.push(new Vector3());
      const skin: Influence = new Map();
      for (let k = 0; k < 4; k++) {
        const w = skinWeight.getComponent(i, k);
        if (w > 0) skin.set(skinIndex.getComponent(i, k), w);
      }
      skins.push(skin);
    }
    normals[id].add(tmp.fromBufferAttribute(normal, i));
    weld.push(id);
  }
  normals.forEach((n) => n.normalize());

  const faces: number[][] = [];
  const near = points.map(() => new Set<number>());
  const index = geometry.index!;
  for (let i = 0; i < index.count; i += 3) {
    const f = [0, 1, 2].map((k) => weld[index.getX(i + k)]);
    if (new Set(f).size < 3) continue;
    faces.push(f);
    f.forEach((a, k) => near[a].add(f[(k + 1) % 3]).add(f[(k + 2) % 3]));
  }
  let relaxed = points.map((p) => p.clone());
  for (let pass = 0; pass < 16; pass++) {
    relaxed = relaxed.map((p, i) => {
      const mean = new Vector3();
      near[i].forEach((j) => mean.add(relaxed[j]));
      return mean.divideScalar(Math.max(near[i].size, 1)).lerp(p, 0.4);
    });
  }
  return { points, normals, relaxed, skins, faces, weld, shade: new Float32Array(points.length).fill(1) };
}

/** One round of Phong tessellation over the faces that touch a panel, for a round silhouette. */
function refine(body: Body, mask: (p: Vector3) => number): Body {
  const points = [...body.points];
  const normals = [...body.normals];
  const relaxed = [...body.relaxed];
  const skins = [...body.skins];
  const middles = new Map<number, number>();
  const curved = (a: Vector3, b: Vector3, na: Vector3, nb: Vector3) => {
    const m = a.clone().add(b).multiplyScalar(0.5);
    const da = tmp.subVectors(m, a).dot(na);
    const db = tmp.subVectors(m, b).dot(nb);
    return m.addScaledVector(na, -0.4 * da).addScaledVector(nb, -0.4 * db);
  };
  const middle = (a: number, b: number) => {
    const key = Math.min(a, b) * body.points.length + Math.max(a, b);
    let id = middles.get(key);
    if (id === undefined) {
      id = points.length;
      middles.set(key, id);
      points.push(curved(points[a], points[b], normals[a], normals[b]));
      relaxed.push(curved(relaxed[a], relaxed[b], normals[a], normals[b]));
      normals.push(normals[a].clone().add(normals[b]).normalize());
      skins.push(blend(skins[a], skins[b], 0.5));
    }
    return id;
  };
  const faces: number[][] = [];
  for (const [a, b, c] of body.faces) {
    if (Math.max(mask(points[a]), mask(points[b]), mask(points[c])) < -0.05) continue;
    const [ab, bc, ca] = [middle(a, b), middle(b, c), middle(c, a)];
    faces.push([a, ab, ca], [ab, b, bc], [ca, bc, c], [ab, bc, ca]);
  }
  return { ...body, points, normals, relaxed, skins, faces };
}

const blend = (a: Influence, b: Influence, t: number): Influence => {
  const out: Influence = new Map();
  a.forEach((w, k) => out.set(k, w * (1 - t)));
  b.forEach((w, k) => out.set(k, (out.get(k) ?? 0) + w * t));
  return out;
};

interface Panel {
  /** Signed distance to the hem in metres, positive inside the panel. */
  mask: (p: Vector3) => number;
  thickness: (p: Vector3) => number;
  fabric: Fabric;
  /** Doubles the mesh density. For panels that make the outline. */
  fine?: true;
  /** Radius of the gold cord sewn along the hem, 0 for a plain edge. */
  cord: (p: Vector3) => number;
}

interface Cut {
  p: Vector3;
  n: Vector3;
  skin: Influence;
  /** Neighbours along the hem. Faces share a winding, so every hem runs one way. */
  prev?: Cut;
  next?: Cut;
  /** Vertices on the panel and tucked into the body. */
  top: number;
  bottom: number;
}

/** Cuts a panel out of the body surface, lifts it, closes its edge and sews a cord along it. */
function cutPanel(out: Garment, body: Body, panel: Panel) {
  const { points, normals, relaxed, skins, faces } = body;
  const f = points.map(panel.mask);

  const cuts = new Map<number, Cut>();
  const cutAt = (a: number, b: number): Cut => {
    const [i, j] = a < b ? [a, b] : [b, a];
    const key = i * points.length + j;
    let cut = cuts.get(key);
    if (!cut) {
      const t = clamp(f[i] / (f[i] - f[j]), 0.02, 0.98);
      cut = {
        p: lifted(i, 0).lerp(lifted(j, 0), t),
        n: normals[i].clone().lerp(normals[j], t).normalize(),
        skin: blend(skins[i], skins[j], t),
        top: -1,
        bottom: -1,
      };
      cuts.set(key, cut);
    }
    return cut;
  };
  /** Stiff cloth bridges hollows in the muscle instead of following them. */
  const lifted = (i: number, extra: number) => {
    const bridge = Math.max(tmp.subVectors(relaxed[i], points[i]).dot(normals[i]), 0);
    return points[i].clone().addScaledVector(normals[i], bridge + extra);
  };

  const polygons: (number | Cut)[][] = [];
  const hems: [Cut, Cut][] = [];
  for (const face of faces) {
    if (!face.some((i) => f[i] > 0)) continue;
    const ring: (number | Cut)[] = [];
    let leave: Cut | undefined;
    let enter: Cut | undefined;
    face.forEach((a, k) => {
      const b = face[(k + 1) % 3];
      if (f[a] > 0) ring.push(a);
      if (f[a] > 0 === f[b] > 0) return;
      const cut = cutAt(a, b);
      ring.push(cut);
      if (f[a] > 0) leave = cut;
      else enter = cut;
    });
    if (leave && enter) {
      leave.next = enter;
      enter.prev = leave;
      hems.push([leave, enter]);
    }
    polygons.push(ring);
  }

  for (let pass = 0; pass < 22; pass++) {
    const steps = [...cuts.values()].map((c) => {
      const step = new Vector3();
      if (!c.prev || !c.next) return step;
      step.addVectors(c.prev.p, c.next.p).multiplyScalar(0.5).sub(c.p).multiplyScalar(0.5);
      // Slide along the surface only, or the hem would sink into the body.
      return step.addScaledVector(c.n, -step.dot(c.n));
    });
    [...cuts.values()].forEach((c, i) => c.p.add(steps[i]));
  }

  const start = out.mark();
  const inner = new Map<number, number>();
  for (const c of cuts.values()) {
    c.top = out.vertex(tmp2.copy(c.p).addScaledVector(c.n, panel.thickness(c.p)), c.n, panel.fabric, 0, c.skin);
  }
  for (const ring of polygons) {
    out.face(...ring.map((v) => {
      if (typeof v !== "number") return v.top;
      let id = inner.get(v);
      if (id === undefined) {
        id = out.vertex(lifted(v, panel.thickness(points[v])), normals[v], panel.fabric, f[v], skins[v]);
        inner.set(v, id);
      }
      return id;
    }));
  }
  out.smooth(start);
  for (const c of cuts.values()) {
    c.bottom = out.vertex(tmp2.copy(c.p).addScaledVector(c.n, -0.006), c.n, panel.fabric, 0, c.skin);
  }
  for (const [leave, enter] of hems) out.face(leave.top, leave.bottom, enter.bottom, enter.top);
  sewCord(out, [...cuts.values()], panel);
}
const tmp2 = new Vector3();

function sewCord(out: Garment, cuts: Cut[], { thickness, cord }: Panel) {
  const SIDES = 6;
  const rings = new Map<Cut, number[]>();
  for (const c of cuts) {
    const radius = cord(c.p);
    if (!c.prev || !c.next || radius === 0) continue;
    const along = new Vector3().subVectors(c.next.p, c.prev.p).normalize();
    const across = new Vector3().crossVectors(along, c.n).normalize();
    const centre = c.p.clone().addScaledVector(c.n, thickness(c.p) * 0.75);
    rings.set(c, Array.from({ length: SIDES }, (_, k) => {
      const a = (k / SIDES) * Math.PI * 2;
      const n = new Vector3().addScaledVector(across, Math.cos(a)).addScaledVector(c.n, Math.sin(a));
      return out.vertex(centre.clone().addScaledVector(n, radius), n, FABRIC.gold, 1, c.skin);
    }));
  }
  rings.forEach((from, c) => {
    const to = rings.get(c.next!);
    if (!to) return;
    for (let k = 0; k < SIDES; k++) {
      const j = (k + 1) % SIDES;
      out.face(from[k], from[j], to[j], to[k]);
    }
  });
}

/** A closed or open sheet over a grid of points; `at` returns the rest-space position. */
function loft(
  out: Garment, rows: number, cols: number, closed: boolean, flip: boolean, f: Fabric,
  at: (row: number, col: number) => Vector3, skin: (p: Vector3) => Influence, hem: (row: number) => number,
) {
  const start = out.mark();
  const grid: number[][] = [];
  const up = new Vector3(0, 1, 0);
  for (let r = 0; r < rows; r++) {
    grid.push(Array.from({ length: cols }, (_, c) => {
      const p = at(r / (rows - 1), c / (closed ? cols : cols - 1));
      return out.vertex(p, up, f, hem(r / (rows - 1)), skin(p));
    }));
  }
  for (let r = 0; r + 1 < rows; r++) {
    for (let c = 0; c < (closed ? cols : cols - 1); c++) {
      const d = (c + 1) % cols;
      const quad = [grid[r][c], grid[r][d], grid[r + 1][d], grid[r + 1][c]];
      out.face(...(flip ? quad.reverse() : quad));
    }
  }
  out.smooth(start);
}

const armY = 1.455;
/** Lower hem of the mantle: a point between the shoulder blades that climbs to the armpits. */
const mantleHem = (p: Vector3) => (p.z < -0.02 ? 1.262 + 0.62 * Math.abs(p.x) : 1.3 + 0.36 * Math.abs(p.x));
const onArm = (p: Vector3) => Math.abs(p.x) > 0.24 && p.y > 1.3;

const PANELS: Panel[] = [
  { // mantle and shoulder caps
    fine: true,
    mask: (p) => {
      const x = Math.abs(p.x);
      const cap = 0.308 + (p.y - armY) * 0.75 - x;
      return x > 0.23 ? cap : Math.min(cap, (p.y - mantleHem(p)) * 0.85, 1.578 - p.y + 0.12 * p.z);
    },
    thickness: () => 0.007,
    fabric: FABRIC.slate,
    cord: (p) => (p.y < 1.5 ? 0.0042 : 0),
  },
  { // torso, split by a channel along the spine and the sternum
    mask: (p) => {
      if (onArm(p)) return -1;
      const x = Math.abs(p.x);
      const waist = 1.075 + 0.25 * x;
      return Math.min(x - 0.017, (mantleHem(p) - 0.024 - p.y) * 0.85, p.y - waist);
    },
    thickness: () => 0.005,
    fabric: FABRIC.indigo,
    cord: () => 0,
  },
  { // belt
    mask: (p) => (Math.abs(p.x) > 0.3 ? -1 : 0.021 - Math.abs(p.y - 1.032 - 0.04 * p.z)),
    thickness: () => 0.011,
    fabric: FABRIC.leather,
    cord: () => 0.0032,
  },
  { // outer thigh
    fine: true,
    mask: (p) => {
      const x = Math.abs(p.x);
      if (p.y < 0.5 || p.y > 1.1) return -1;
      const back = p.z + 0.036;
      return Math.min(x - 0.132 - 0.25 * Math.max(0.72 - p.y, 0) + 0.12 * Math.abs(back), 0.985 - p.y, (p.y - 0.585 - 0.5 * Math.abs(back)) * 0.85);
    },
    thickness: () => 0.007,
    fabric: FABRIC.slate,
    cord: () => 0.0036,
  },
  { // boot shaft, notched behind the calf
    mask: (p) => {
      if (p.y > 0.6) return -1;
      const x = Math.abs(Math.abs(p.x) - 0.117);
      const notch = p.z < -0.06 ? 0.055 * Math.max(1 - x / 0.045, 0) : 0;
      return Math.min((0.395 + 0.32 * (p.z + 0.08) - notch - p.y) * 0.9, p.y - 0.012, 0.02 - p.z + Math.max(p.y - 0.09, 0) * 3);
    },
    thickness: (p) => 0.007 + 0.009 * smoothstep(p.y, 0.3, 0.4),
    fabric: FABRIC.leather,
    cord: (p) => (p.y > 0.2 ? 0.0042 : 0),
  },
  { // gauntlet, flared to a point at the elbow
    mask: (p) => {
      const x = Math.abs(p.x);
      if (x < 0.4 || p.y < 1.3) return -1;
      return Math.min(x - 0.545 + 0.9 * Math.max(-p.z - 0.075, 0), 0.722 - x);
    },
    thickness: (p) => 0.006 + 0.012 * smoothstep(-Math.abs(p.x), -0.62, -0.51),
    fabric: FABRIC.leather,
    cord: () => 0.0042,
  },
];

/** Skin of the welded vertex nearest to a point. */
const nearest = (body: Body, p: Vector3): number => {
  let best = 0;
  let distance = Infinity;
  body.points.forEach((v, i) => {
    const d = v.distanceToSquared(p);
    if (d < distance) [best, distance] = [i, d];
  });
  return best;
};

function addBoot(out: Garment, side: 1 | -1, bone: (name: string) => number) {
  const foot = bone(side > 0 ? "foot_l" : "foot_r");
  const ball = bone(side > 0 ? "ball_l" : "ball_r");
  const skin = (p: Vector3): Influence => {
    const t = smoothstep(p.z, 0.025, 0.075);
    return new Map([[foot, 1 - t], [ball, t]]);
  };
  const HEEL = -0.158;
  const TOE = 0.158;
  /** Half width and height of the upper at u, 0 heel to 1 toe. */
  const shape = (u: number) => {
    const end = Math.sqrt(Math.max(1 - Math.max((u - 0.84) / 0.16, 0) ** 2, 0)) * Math.sqrt(Math.max(1 - Math.max((0.13 - u) / 0.13, 0) ** 2, 0));
    const w = (0.037 + 0.019 * smoothstep(u, 0.25, 0.5) - 0.014 * smoothstep(u, 0.78, 1)) * end;
    const h = (0.03 + 0.06 * smoothstep(u, 0.2, 0.42) - 0.045 * smoothstep(u, 0.42, 0.82)) * end ** 0.6;
    const x = 0.114 + 0.016 * smoothstep(u, 0.35, 0.9);
    return { w, h, x, z: HEEL + (TOE - HEEL) * u };
  };
  const ease = (r: number) => (1 - Math.cos(r * Math.PI)) / 2;
  loft(out, 22, 18, true, side < 0, FABRIC.leather, (r, c) => {
    const s = shape(ease(r));
    const a = c * Math.PI * 2;
    const y = Math.sin(a);
    return new Vector3(side * (s.x + Math.sign(Math.cos(a)) * Math.abs(Math.cos(a)) ** 0.75 * s.w), y > 0 ? y ** 0.85 * s.h : y * 0.006, s.z);
  }, skin, () => 1);
  loft(out, 22, 16, true, side < 0, FABRIC.sole, (r, c) => {
    const s = shape(ease(r));
    const a = c * Math.PI * 2;
    const y = Math.sin(a);
    const grow = s.w + 0.0055 * Math.min(s.w / 0.02, 1);
    const flat = Math.sign(y) * Math.abs(y) ** 0.25;
    return new Vector3(side * (s.x + Math.sign(Math.cos(a)) * Math.abs(Math.cos(a)) ** 0.4 * grow), (0.011 - SOLE) / 2 + flat * (0.011 + SOLE) / 2, s.z * 1.03);
  }, skin, () => 1);
}

function addCollar(out: Garment, bone: (name: string) => number) {
  const chest = bone("spine_03");
  const neck = bone("neck_01");
  const skin = (p: Vector3): Influence => {
    const t = 0.45 * smoothstep(p.y, 1.53, 1.6);
    return new Map([[chest, 1 - t], [neck, t]]);
  };
  const OPEN = 0.62;
  /** r climbs the outside, folds over the rim and goes down the inside. */
  const at = (climb: number, c: number, inset: number) => {
    const a = OPEN + c * (Math.PI * 2 - OPEN * 2);
    const back = (1 - Math.cos(a)) / 2;
    const height = 0.05 + 0.036 * back;
    const tuck = 0.07 * Math.max(0.12 - climb, 0);
    const rx = 0.087 + 0.017 * climb - inset - tuck;
    const rz = 0.08 + 0.017 * climb - inset - tuck;
    return new Vector3(Math.sin(a) * rx, 1.494 + 0.028 * back + 0.012 * Math.sin(a) ** 2 + climb * height, -0.036 + Math.cos(a) * rz + 0.02 * (1 - back));
  };
  const COLS = 40;
  loft(out, 8, COLS, false, false, FABRIC.slate, (r, c) => at(r * 1.35 - 0.35, c, 0), skin, (r) => (1 - r) * 0.06);
  loft(out, 4, COLS, false, true, FABRIC.lining, (r, c) => at(r * 1.35 - 0.35, c, 0.007), skin, () => 1);
  loft(out, COLS, 8, true, true, FABRIC.gold, (r, c) => {
    const p = at(1, r, 0.0035);
    const outward = new Vector3(p.x, 0, p.z + 0.036).normalize();
    const a = c * Math.PI * 2;
    return p.addScaledVector(outward, Math.cos(a) * 0.0046).add(new Vector3(0, Math.sin(a) * 0.0036, 0));
  }, skin, () => 1);
}

/** Bevelled bar from a to b on a surface with normal n. */
function addBar(out: Garment, a: Vector3, b: Vector3, n: Vector3, width: number, height: number, skin: Influence) {
  const along = new Vector3().subVectors(b, a).normalize();
  const across = new Vector3().crossVectors(n, along).normalize();
  const profile = [[-1, 0], [-0.86, 0.7], [-0.4, 1], [0.4, 1], [0.86, 0.7], [1, 0]];
  const start = [a, b].map((end, e) => profile.map(([u, h]) => {
    const p = end.clone().addScaledVector(across, u * width).addScaledVector(n, h * height)
      .addScaledVector(along, (e ? 1 : -1) * (1 - h) * width * 0.4);
    const normal = across.clone().multiplyScalar(u * 0.8).add(n).normalize();
    return out.vertex(p, normal, FABRIC.gold, 1, skin);
  }));
  for (let k = 0; k + 1 < profile.length; k++) out.face(start[0][k + 1], start[0][k], start[1][k], start[1][k + 1]);
  out.face(...start[0]);
  out.face(...[...start[1]].reverse());
}

/** Two gold angle brackets hold the cape, the one place the suit says "code". */
function addClasp(out: Garment, body: Body, side: 1 | -1): Vector3 {
  const id = nearest(body, new Vector3(side * 0.128, 1.492, -0.125));
  const n = body.normals[id].clone().add(new Vector3(-side * 0.1, 0.1, -0.7)).normalize();
  const p = body.points[id].clone().addScaledVector(n, 0.016);
  const right = new Vector3().crossVectors(new Vector3(0, 1, 0), n).normalize();
  const up = new Vector3().crossVectors(n, right).normalize();
  const place = new Matrix4().makeBasis(right, up, n).setPosition(p);
  const skin = body.skins[id];
  const SIDES = 28;
  const disc = (radius: number, z: number, tilt: number, f: Fabric) => Array.from({ length: SIDES }, (_, k) => {
    const a = (k / SIDES) * Math.PI * 2;
    const q = new Vector3(Math.cos(a) * radius, Math.sin(a) * radius, z).applyMatrix4(place);
    const m = new Vector3(Math.cos(a) * tilt, Math.sin(a) * tilt, 1).normalize().transformDirection(place);
    return out.vertex(q, m, f, 1, skin);
  });
  const rings = [disc(0.034, -0.012, 9, FABRIC.gold), disc(0.033, 0.003, 1.2, FABRIC.gold), disc(0.029, 0.005, -0.4, FABRIC.gold),
    disc(0.028, 0.002, 0, FABRIC.leather), disc(0.001, 0.003, 0, FABRIC.leather)];
  for (let r = 0; r + 1 < rings.length; r++) {
    for (let k = 0; k < SIDES; k++) {
      const j = (k + 1) % SIDES;
      out.face(rings[r][k], rings[r][j], rings[r + 1][j], rings[r + 1][k]);
    }
  }
  // Seen from behind his left is on the left, so the pair reads < >.
  const at = (x: number, y: number) => new Vector3(side * x, y, 0.002).applyMatrix4(place);
  addBar(out, at(0.008, 0.0165), at(-0.0095, 0), n, 0.0036, 0.006, skin);
  addBar(out, at(-0.0095, 0), at(0.008, -0.0165), n, 0.0036, 0.006, skin);
  // The cloth hangs from the lower half of the disc, so the clasp stays in view.
  return p.addScaledVector(up, -0.03).addScaledVector(n, -0.004);
}

export interface Suit {
  geometry: BufferGeometry;
  /** Where the cape is pinned, in sculpted space relative to spine_03. */
  pins: Record<"l" | "r", Vector3>;
}

/** Dresses the body. Also writes the contact shadow onto the body geometry as `aShade`. */
export function tailorSuit(bodyGeometry: BufferGeometry, boneIndex: (name: string) => number, chest: Vector3): Suit {
  const body = weldBody(bodyGeometry);
  const out = new Garment();
  for (const panel of PANELS) {
    body.points.forEach((p, i) => {
      body.shade[i] = Math.min(body.shade[i], 0.45 + 0.55 * smoothstep(-panel.mask(p), 0, 0.022));
    });
    cutPanel(out, panel.fine ? refine(body, panel.mask) : body, panel);
  }
  addBoot(out, 1, boneIndex);
  addBoot(out, -1, boneIndex);
  addCollar(out, boneIndex);
  const l = sculpt(addClasp(out, body, 1)).sub(chest);
  const r = sculpt(addClasp(out, body, -1)).sub(chest);
  bodyGeometry.setAttribute("aShade", new BufferAttribute(Float32Array.from(body.weld, (id) => body.shade[id]), 1));
  return { geometry: out.build(), pins: { l, r } };
}
