import { Bone, BufferAttribute, BufferGeometry, type InterleavedBufferAttribute, Matrix4, Skeleton, type SkinnedMesh, Vector3 } from "three";
import type { GLTF } from "three/examples/jsm/loaders/GLTFLoader.js";

/**
 * Rest space is the model as authored: T-pose, facing +Z, his left at +X, metres.
 * Masks and fabric patterns are written in rest space. `sculpt` maps it to the
 * proportions we render: longer legs, and 2.5 cm of boot sole under the feet.
 */
export const SOLE = 0.0245;
const HIP = 0.95;
const SCALE = 0.972;
const LEG = 1.045;

const HEAD = 1.06;
const NECK_TOP = 1.58;

export const sculpt = (v: Vector3): Vector3 => {
  if (v.y > NECK_TOP) {
    const grow = 1 + (HEAD - 1) * Math.min((v.y - NECK_TOP) / 0.08, 1);
    v.set(v.x * grow, NECK_TOP + (v.y - NECK_TOP) * grow, -0.01 + (v.z + 0.01) * grow);
  }
  // The authored waist is comic-book narrow.
  const waist = 1 + 0.085 * Math.exp(-(((v.y - 1.09) / 0.13) ** 2));
  v.x *= waist;
  v.z *= waist;
  v.y = v.y < HIP ? v.y * LEG : v.y + HIP * (LEG - 1);
  v.y += SOLE * LEG;
  return v.multiplyScalar(SCALE);
};

export interface Rig {
  root: Bone;
  bones: Record<string, Bone>;
  /** Rest position of each bone in sculpted space. */
  rest: Record<string, Vector3>;
  skeleton: Skeleton;
}

/** Same joints and order as the file, but every bone starts axis aligned, so poses are plain rotations. */
export function createRig(gltf: GLTF): Rig {
  gltf.scene.updateMatrixWorld(true);
  const source = findSkinned(gltf, "SuperHero_Male").skeleton.bones;
  const bones: Record<string, Bone> = {};
  const rest: Record<string, Vector3> = {};
  const list = source.map((from) => {
    const bone = new Bone();
    bone.name = from.name;
    bones[from.name] = bone;
    rest[from.name] = sculpt(new Vector3().setFromMatrixPosition(from.matrixWorld));
    return bone;
  });
  source.forEach((from) => {
    const bone = bones[from.name];
    const parent = from.parent ? bones[from.parent.name] : undefined;
    bone.position.copy(rest[from.name]);
    if (parent) {
      bone.position.sub(rest[parent.name]);
      parent.add(bone);
    }
  });
  bones.root.position.set(0, 0, 0);
  const inverses = source.map((b) => new Matrix4().makeTranslation(rest[b.name].clone().negate()));
  return { root: bones.root, bones, rest, skeleton: new Skeleton(list, inverses) };
}

export function findSkinned(gltf: GLTF, name: string): SkinnedMesh {
  const mesh = gltf.scene.getObjectByName(name) as SkinnedMesh | undefined;
  if (!mesh?.isSkinnedMesh) throw new Error(`hero.glb has no skinned mesh "${name}"`);
  return mesh;
}

/** Undoes quantisation: positions become rest-space metres, kept as `aRest`, plus a sculpted `position`. */
export function bakeGeometry(gltf: GLTF, name: string): BufferGeometry {
  const mesh = findSkinned(gltf, name);
  const from = mesh.geometry;
  const count = from.attributes.position.count;
  const rest = new Float32Array(count * 3);
  const position = new Float32Array(count * 3);
  const v = new Vector3();
  for (let i = 0; i < count; i++) {
    mesh.getVertexPosition(i, v).toArray(rest, i * 3);
    sculpt(v).toArray(position, i * 3);
  }
  const geometry = new BufferGeometry();
  geometry.setIndex(from.index!.clone());
  geometry.setAttribute("position", new BufferAttribute(position, 3));
  geometry.setAttribute("aRest", new BufferAttribute(rest, 3));
  for (const key of ["normal", "uv", "skinIndex", "skinWeight"]) {
    geometry.setAttribute(key, unpack(from.attributes[key]));
  }
  return geometry;
}

const unpack = (packed: BufferAttribute | InterleavedBufferAttribute) => {
  const { count, itemSize } = packed;
  const values = new Float32Array(count * itemSize);
  for (let i = 0; i < values.length; i++) values[i] = packed.getComponent(Math.floor(i / itemSize), i % itemSize);
  return new BufferAttribute(values, itemSize);
};
