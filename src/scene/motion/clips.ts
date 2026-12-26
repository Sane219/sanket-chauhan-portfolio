import { type Bone, MathUtils, Quaternion } from "three";
import type { HeroPose, Mix, NullPose } from "../saga";
import data from "./clips.json";

/**
 * Key moments of community motion clips, baked by art/motion/bake.py onto a rig whose bones start axis aligned
 * (see hero/rig.ts). A pose is a short run of frames that ends on the key moment, so a slam brings its wind-up along.
 */
const { frames, joints } = data;
const turns = new Int16Array(Uint8Array.from(atob(data.turns), (c) => c.charCodeAt(0)).buffer);
const hips = data.hips as Record<string, number[]>;
const start = new Map(data.poses.map((name, i) => [name, i * frames * joints.length * 4]));

export const isClip = (pose: HeroPose | NullPose) => start.has(pose);

const a = new Quaternion();
const b = new Quaternion();
const c = new Quaternion();

function read(pose: string, joint: number, t: number, out: Quaternion) {
  const f = MathUtils.clamp(t, 0, 1) * (frames - 1);
  const i = Math.min(Math.floor(f), frames - 2);
  const at = start.get(pose)! + (i * joints.length + joint) * 4;
  out.fromArray(turns, at).normalize();
  return out.slerp(c.fromArray(turns, at + joints.length * 4).normalize(), f - i);
}
const height = (pose: string, t: number) => {
  const f = MathUtils.clamp(t, 0, 1) * (frames - 1);
  const i = Math.min(Math.floor(f), frames - 2);
  return MathUtils.lerp(hips[pose][i], hips[pose][i + 1], f - i);
};

/**
 * Turns the bones to one moment between two poses. A side that is not a clip is taken from how the bones stand now.
 * Returns the height of the hips, where 1 is standing straight; `standing` is the height of a side that is not a clip.
 */
export function playClips(bones: Record<string, Bone>, { from, to, t }: Mix<HeroPose | NullPose>, standing = 1) {
  // The old pose is gone early, so most of the way belongs to the new clip and its own timing.
  const over = MathUtils.smoothstep(t, 0, 0.6);
  joints.forEach((name, j) => {
    const now = bones[name].quaternion;
    if (isClip(from)) read(from, j, 1, a);
    else a.copy(now);
    if (isClip(to)) read(to, j, t, b);
    else b.copy(now);
    now.slerpQuaternions(a, b, over);
  });
  return MathUtils.lerp(isClip(from) ? height(from, 1) : standing, isClip(to) ? height(to, t) : standing, over);
}
