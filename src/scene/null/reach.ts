import { type Bone, MathUtils, Quaternion, Vector3 } from "three";

const goal = new Vector3();
const from = new Vector3();
const to = new Vector3();
const tip = new Vector3();
const turn = new Quaternion();
const parent = new Quaternion();
const world = new Quaternion();
const still = new Quaternion();

/** Where a point of a bone is, in the space the bones hang in. */
export const placeOf = (bone: Bone, local: Vector3, out: Vector3) => out.copy(local).applyMatrix4(bone.matrixWorld);

export interface Limb {
  /** From the outermost bone inwards, with how much of each turn that bone may take. */
  chain: { bone: Bone; share: number }[];
  hand: Bone;
  /** The point of the hand that should arrive, measured from the hand. */
  tip: Vector3;
}

/**
 * Bends a limb so that its tip moves `weight` of the way to `target`. Starts from the pose the clip gave, so the arm
 * keeps its swing and only its aim changes.
 */
export function reach({ chain, hand, tip: local }: Limb, target: Vector3, weight: number) {
  if (weight <= 0) return;
  goal.lerpVectors(placeOf(hand, local, tip), target, MathUtils.clamp(weight, 0, 1));
  for (let pass = 0; pass < 10; pass++)
    for (const { bone, share } of chain) {
      placeOf(hand, local, tip);
      from.setFromMatrixPosition(bone.matrixWorld);
      to.subVectors(goal, from).normalize();
      from.subVectors(tip, from).normalize();
      turn.setFromUnitVectors(from, to);
      if (share < 1) turn.slerp(still, 1 - share);
      bone.parent!.getWorldQuaternion(parent);
      bone.getWorldQuaternion(world);
      bone.quaternion.copy(parent.invert()).multiply(turn).multiply(world);
      bone.updateMatrixWorld(true);
    }
}
