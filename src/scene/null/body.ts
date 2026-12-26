import { Bone, BufferAttribute, BufferGeometry, type InterleavedBufferAttribute, type Mesh, Vector3 } from "three";
import type { GLTF } from "three/examples/jsm/loaders/GLTFLoader.js";

/** Written by art/null/build.py. Rest space: metres, y up, +Z is its front, the hips at 0. */
interface Plan {
  /** Name, parent index or -1, place. Parents come first. */
  joints: [string, number, number, number, number][];
  /** Joint index, middle, radius, kind. */
  blocks: [number, number, number, number, number, number][];
  eye: [number, number, number];
  jaw: [number, number, number];
}
export const KINDS = ["rock", "ball", "cap", "slab", "head", "jaw", "eye"] as const;

export interface Block {
  /** Index into `joints`. */
  joint: number;
  /** Middle, in rest space. */
  at: Vector3;
  kind: (typeof KINDS)[number];
}
export interface Joint {
  name: string;
  bone: Bone;
  rest: Vector3;
}
export interface Body {
  geometry: BufferGeometry;
  blocks: Block[];
  joints: Joint[];
  /** The same bones by name, axis aligned at rest as playClips needs them. */
  bones: Record<string, Bone>;
  eye: Vector3;
  jaw: Vector3;
}

const floats = (from: BufferAttribute | InterleavedBufferAttribute, change: (v: Vector3) => Vector3) => {
  const out = new Float32Array(from.count * 3);
  const v = new Vector3();
  for (let i = 0; i < from.count; i++) change(v.fromBufferAttribute(from, i)).toArray(out, i * 3);
  return new BufferAttribute(out, 3);
};

export function readBody(gltf: GLTF): Body {
  gltf.scene.updateMatrixWorld(true);
  let plan: Plan | undefined;
  let mesh: Mesh | undefined;
  gltf.scene.traverse((o) => {
    if ("blocks" in o.userData) plan = o.userData as Plan;
    if ((o as Mesh).isMesh) mesh = o as Mesh;
  });
  if (!plan || !mesh) throw new Error("null.glb has no block table or no mesh");
  const { attributes, index } = mesh.geometry;
  const { matrixWorld } = mesh;
  const geometry = new BufferGeometry();
  geometry.setIndex(index);
  geometry.setAttribute("position", floats(attributes.position, (v) => v.applyMatrix4(matrixWorld)));
  geometry.setAttribute("normal", floats(attributes.normal, (v) => v.normalize()));
  geometry.setAttribute("aLegend", attributes.uv);
  // Block number, openness of the crevice, sharpness of the edge, depth inside the body.
  geometry.setAttribute("aLook", attributes.color);

  const bones: Record<string, Bone> = {};
  const joints: Joint[] = [];
  for (const [name, parent, x, y, z] of plan.joints) {
    const bone = new Bone();
    const rest = new Vector3(x, y, z);
    bone.name = name;
    bone.position.copy(rest);
    if (parent >= 0) {
      bone.position.sub(joints[parent].rest);
      joints[parent].bone.add(bone);
    }
    bones[name] = bone;
    joints.push({ name, bone, rest });
  }
  return {
    geometry, joints, bones,
    blocks: plan.blocks.map(([joint, x, y, z, , kind]) => ({ joint, at: new Vector3(x, y, z), kind: KINDS[kind] })),
    eye: new Vector3(...plan.eye),
    jaw: new Vector3(...plan.jaw),
  };
}
