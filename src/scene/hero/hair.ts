import { BufferGeometry, Float32BufferAttribute, MathUtils, Uint16BufferAttribute, Vector3 } from "three";
import { sculpt } from "./rig";

const CROWN = new Vector3(0.012, 1.792, -0.052);
const CENTRE = new Vector3(0, 1.715, -0.012);

/** Repeatable, so the haircut is the same on every visit. */
const random = (seed: number) => () => {
  seed = (seed * 16807) % 2147483647;
  return seed / 2147483647;
};

/** Signed height above the hairline: low at the nape, up over the ears, high at the forehead. */
const hairline = (d: Vector3) => {
  const forward = d.z / Math.max(Math.hypot(d.x, d.z), 1e-4);
  const line = forward < 0.05 ? -0.62 + 0.5 * Math.max(forward + 0.45, 0) : -0.38 + 0.95 * forward;
  return d.y - line;
};

/**
 * Short windswept hair: overlapping tapered locks combed out from the crown.
 * Each lock hugs the skull and lifts off at the tip. `aTip` drives the wind.
 */
export function growHair(body: BufferGeometry, headBone: number): BufferGeometry {
  const rest = body.attributes.aRest;
  const skull: { d: Vector3; r: number }[] = [];
  for (let i = 0; i < rest.count; i++) {
    const v = new Vector3().fromBufferAttribute(rest, i);
    if (v.y < 1.56 || Math.abs(v.x) > 0.079) continue;
    v.sub(CENTRE);
    skull.push({ r: v.length(), d: v.normalize() });
  }
  /** Distance from the centre of the skull to its surface, softened over a few degrees. */
  const radius = (d: Vector3) => {
    let sum = 0;
    let total = 1e-9;
    for (const s of skull) {
      const near = d.dot(s.d) - 1;
      if (near < -0.02) continue;
      const w = Math.exp(near * 350);
      sum += s.r * w;
      total += w;
    }
    return sum / total;
  };

  const position: number[] = [];
  const normal: number[] = [];
  const lock: number[] = [];
  const faces: number[] = [];
  const rand = random(20261);
  const ROOTS = 460;
  const RINGS = 7;
  const SECTION = [[-1, 0], [-0.55, 0.75], [0, 1], [0.55, 0.75], [1, 0]];
  const crown = CROWN.clone().sub(CENTRE).normalize();

  for (let i = 0; i < ROOTS; i++) {
    const y = 1 - (2 * (i + 0.5)) / ROOTS;
    const a = i * 2.399963 + rand() * 0.25;
    const s = Math.sqrt(1 - y * y);
    const d = new Vector3(Math.cos(a) * s, y, Math.sin(a) * s);
    const above = hairline(d);
    if (above < 0) continue;

    const fromCrown = Math.min(d.distanceTo(crown), 1.4);
    const top = MathUtils.smoothstep(d.y, 0.1, 0.85);
    const length = (0.042 + 0.034 * top + 0.016 * rand()) * (0.55 + 0.45 * Math.min(above / 0.5, 1));
    const width = 0.0095 + 0.009 * rand() ** 2 + 0.004 * top;
    const lift = 0.004 + 0.026 * top * (0.3 + 0.7 * rand());
    // Combed out from the crown and down, then pushed to his left by the prevailing wind.
    const comb = d.clone().sub(crown).multiplyScalar(0.9 / (fromCrown + 0.25));
    comb.add(new Vector3(0.55 * top + 0.12, -0.55, -0.1 + 0.55 * top * Math.sign(d.z + 0.2)));
    comb.add(new Vector3(rand() - 0.5, rand() - 0.5, rand() - 0.5).multiplyScalar(0.3));

    const base = position.length / 3;
    const here = d.clone();
    let r = radius(here);
    const flow = new Vector3();
    const across = new Vector3();
    const up = new Vector3();
    const centre = new Vector3();
    for (let k = 0; k < RINGS; k++) {
      const t = k / (RINGS - 1);
      flow.copy(comb).addScaledVector(here, -comb.dot(here)).normalize();
      if (k > 0) {
        here.multiplyScalar(r).addScaledVector(flow, length / (RINGS - 1)).normalize();
        r = r * 0.5 + radius(here) * 0.5;
      }
      up.copy(here);
      across.crossVectors(flow, up).normalize();
      centre.copy(CENTRE).addScaledVector(here, r + 0.001 + 0.006 * top + lift * t * t + 0.004 * Math.sin(Math.PI * t));
      const taper = Math.min(0.55 + 1.6 * t, 1) * (1 - t ** 2.4);
      for (const [u, h] of SECTION) {
        const p = centre.clone().addScaledVector(across, u * width * taper).addScaledVector(up, (h - 0.45) * width * 0.62 * taper);
        sculpt(p).toArray(position, position.length);
        across.clone().multiplyScalar(u * 1.05).addScaledVector(up, 0.35 + h * 0.65).addScaledVector(flow, 0.25 * t).normalize().toArray(normal, normal.length);
        lock.push(u, t, rand());
      }
      if (k === 0) continue;
      const w = SECTION.length;
      for (let c = 0; c + 1 < w; c++) {
        const q = base + (k - 1) * w + c;
        faces.push(q, q + 1, q + w + 1, q, q + w + 1, q + w);
      }
    }
  }

  const count = position.length / 3;
  const g = new BufferGeometry();
  g.setIndex(faces);
  g.setAttribute("position", new Float32BufferAttribute(position, 3));
  g.setAttribute("normal", new Float32BufferAttribute(normal, 3));
  g.setAttribute("aLock", new Float32BufferAttribute(lock, 3));
  g.setAttribute("skinIndex", new Uint16BufferAttribute(Array.from({ length: count * 4 }, (_, i) => (i % 4 ? 0 : headBone)), 4));
  g.setAttribute("skinWeight", new Float32BufferAttribute(Array.from({ length: count * 4 }, (_, i) => (i % 4 ? 0 : 1)), 4));
  return g;
}
