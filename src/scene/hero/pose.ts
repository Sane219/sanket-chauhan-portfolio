import { Euler, MathUtils, Matrix4, Quaternion, Vector3 } from "three";
import type { HeroBody, World } from "../world";
import type { Rig } from "./rig";

/**
 * A pose in model space: he faces +Z, his left is +X. Angles in radians, and feet
 * are ankle targets for the leg solver, so planted feet stay planted whatever the hips do.
 */
const STAND = {
  hipX: -0.042, hipY: 0.968, hipZ: 0.012, hipPitch: 0.03, hipYaw: 0.1, hipRoll: -0.075,
  spinePitch: -0.07, spineYaw: -0.08, spineRoll: 0.12,
  headPitch: -0.1, headYaw: 0.1, headRoll: -0.03,
  shrugL: -0.03, downL: 1.29, swingL: -0.1, twistL: -0.15, elbowL: 0.34, wristL: 0.12, curlL: 0.5,
  shrugR: -0.05, downR: 1.27, swingR: -0.12, twistR: -0.25, elbowR: 0.42, wristR: 0.05, curlR: 1.35,
  footLX: 0.215, footLY: 0.113, footLZ: 0.05, pitchL: 0, yawL: 0.5, toeL: 0,
  footRX: -0.115, footRY: 0.113, footRZ: -0.045, pitchR: 0, yawR: -0.22, toeR: 0,
};
type Pose = typeof STAND;
const KEYS = Object.keys(STAND) as (keyof Pose)[];

const CALM: Pose = { ...STAND, headPitch: 0.02, headYaw: 0.02, spinePitch: -0.03, curlR: 0.55, elbowR: 0.3, downR: 1.32, downL: 1.33 };
const HOVER: Pose = {
  ...STAND,
  hipX: 0, hipY: 2.03, hipZ: 0, hipPitch: 0.16, hipYaw: -0.12, hipRoll: 0.04,
  spinePitch: -0.2, spineYaw: 0.12, spineRoll: -0.04,
  headPitch: -0.06, headYaw: 0.05, headRoll: 0.03,
  shrugL: 0.02, downL: 0.86, swingL: -0.3, twistL: -0.1, elbowL: 0.4, wristL: 0.2, curlL: 0.3,
  shrugR: 0, downR: 0.98, swingR: -0.16, twistR: -0.2, elbowR: 0.55, wristR: 0.1, curlR: 1.3,
  footLX: 0.13, footLY: 1.5, footLZ: 0.02, pitchL: 0.75, yawL: 0.12, toeL: 0.1,
  footRX: -0.1, footRY: 1.15, footRZ: -0.16, pitchR: 1.0, yawR: -0.12, toeR: 0.15,
};
const BEHOLD: Pose = {
  ...STAND,
  headPitch: -0.52, headYaw: 0.12, spinePitch: -0.17, hipPitch: 0,
  curlL: 0.35, curlR: 0.6, downL: 1.24, elbowL: 0.28, elbowR: 0.32,
};
const ACT_POSES = [STAND, STAND, CALM, HOVER, BEHOLD];
const HOVER_ACT = 3;

const pose: Pose = { ...STAND };
const X = new Vector3(1, 0, 0);
const Y = new Vector3(0, 1, 0);
const Z = new Vector3(0, 0, 1);
const euler = new Euler();
const q = new Quaternion();
const thighQ = new Quaternion();
const shinQ = new Quaternion();
const hip = new Vector3();
const knee = new Vector3();
const ankle = new Vector3();
const along = new Vector3();
const pole = new Vector3();
const side = new Vector3();
const front = new Vector3();
const basis = new Matrix4();
const restBasis = new Matrix4();

const FINGERS = ["index", "middle", "ring", "pinky"] as const;

function blendPose(act: number) {
  const i = MathUtils.clamp(Math.floor(act), 0, ACT_POSES.length - 2);
  const t = MathUtils.clamp(act - i, 0, 1);
  const a = ACT_POSES[i];
  const b = ACT_POSES[i + 1];
  const body = MathUtils.smootherstep(t, 0, 1);
  for (const key of KEYS) pose[key] = a[key] + (b[key] - a[key]) * body;

  if (i !== HOVER_ACT && i + 1 !== HOVER_ACT) return 0;
  const ground = i === HOVER_ACT ? 1 - t : t;
  // Knees load before the feet leave the stone, and absorb the landing.
  const air = MathUtils.smootherstep(ground, 0.24, 1);
  const stand = i === HOVER_ACT ? b : a;
  const load = Math.sin(Math.PI * MathUtils.clamp(ground / 0.42, 0, 1)) ** 2;
  for (const key of LIFT_KEYS) pose[key] = stand[key] + (HOVER[key] - stand[key]) * air;
  pose.hipY -= 0.09 * load;
  pose.hipPitch += 0.14 * load;
  return air;
}
const LIFT_KEYS = [
  "hipX", "hipY", "hipZ", "footLX", "footLY", "footLZ", "pitchL", "yawL", "toeL",
  "footRX", "footRY", "footRZ", "pitchR", "yawR", "toeR",
] as const satisfies readonly (keyof Pose)[];

/** Breath, slow weight shift, and answers to the wind and the pointer. */
function addLife(world: World, air: number) {
  const { time, wind, pointer } = world;
  const breath = Math.sin(time * 1.5);
  const sway = Math.sin(time * 0.47) * 0.6 + Math.sin(time * 0.29 + 1.3) * 0.4;
  const gust = (Math.sin(time * 2.1) * 0.5 + Math.sin(time * 3.7 + 0.8) * 0.3) * wind;

  pose.hipX += sway * 0.009 - wind * 0.006;
  pose.hipY += breath * 0.0015 - Math.abs(sway) * 0.002;
  pose.hipRoll += sway * 0.012;
  pose.spineRoll -= sway * 0.018 + gust * 0.008;
  pose.spinePitch += -breath * 0.012 + wind * 0.05;
  pose.shrugL += breath * 0.012;
  pose.shrugR += breath * 0.012;
  pose.downL -= wind * 0.05 + gust * 0.015 + breath * 0.008;
  pose.downR -= wind * 0.04 - gust * 0.012 + breath * 0.008;
  pose.elbowL += gust * 0.03;
  pose.curlL += Math.sin(time * 0.8) * 0.05;
  pose.headPitch += breath * 0.008 - pointer.y * 0.13;
  pose.headYaw -= pointer.x * 0.24;
  pose.spineYaw -= pointer.x * 0.05;
  pose.headRoll += gust * 0.012;

  const bob = (Math.sin(time * 1.15) * 0.035 + Math.sin(time * 0.61) * 0.018) * air;
  pose.hipY += bob;
  pose.footLY += bob * 0.8;
  pose.footRY += bob * 0.9;
  pose.footLZ += Math.sin(time * 0.9) * 0.02 * air;
  pose.footRZ += Math.sin(time * 1.1 + 2) * 0.025 * air;
  pose.spineRoll += Math.sin(time * 0.7) * 0.02 * air;
}

const turn = (rig: Rig, name: string, x: number, y: number, z: number) =>
  rig.bones[name].quaternion.setFromEuler(euler.set(x, y, z, "YXZ"));

function poseArm(rig: Rig, s: "l" | "r", shrug: number, down: number, swing: number, twist: number, elbow: number, wrist: number, curl: number) {
  const m = s === "l" ? 1 : -1;
  const share = 0.14;
  turn(rig, `clavicle_${s}`, 0, 0, m * (shrug - (down - 1) * share));
  rig.bones[`upperarm_${s}`].quaternion
    .setFromAxisAngle(X, swing * -1)
    .multiply(q.setFromAxisAngle(Z, -m * down))
    .multiply(q.setFromAxisAngle(X, twist));
  rig.bones[`lowerarm_${s}`].quaternion.setFromAxisAngle(Y, -m * elbow).multiply(q.setFromAxisAngle(X, twist * 0.8));
  turn(rig, `hand_${s}`, twist * 0.3, 0, -m * wrist);
  FINGERS.forEach((finger, i) => {
    const bend = curl * (0.92 + i * 0.07);
    turn(rig, `${finger}_01_${s}`, 0, m * (0.05 - i * 0.045) * (1.4 - curl), -m * bend * 0.85);
    turn(rig, `${finger}_02_${s}`, 0, 0, -m * bend * 1.15);
    turn(rig, `${finger}_03_${s}`, 0, 0, -m * bend * 0.75);
  });
  turn(rig, `thumb_01_${s}`, curl * 0.35, m * curl * 0.28, -m * curl * 0.12);
  turn(rig, `thumb_02_${s}`, 0, m * curl * 0.4, -m * curl * 0.15);
  turn(rig, `thumb_03_${s}`, 0, m * curl * 0.45, 0);
}

/** Orientation that takes a limb's rest direction onto `to` while its knee side faces `toward`. */
function aim(out: Quaternion, restFrom: Vector3, restTo: Vector3, to: Vector3, toward: Vector3) {
  frame(restBasis, along.subVectors(restTo, restFrom), Z);
  frame(basis, along.copy(to), toward);
  return out.setFromRotationMatrix(basis.multiply(restBasis.transpose()));
}
function frame(out: Matrix4, down: Vector3, toward: Vector3) {
  down.normalize();
  side.crossVectors(down, toward).normalize();
  front.crossVectors(side, down);
  return out.makeBasis(side, down, front);
}

const segment = new Vector3();
function poseLeg(rig: Rig, s: "l" | "r", x: number, y: number, z: number, pitch: number, yaw: number, toe: number) {
  const { bones, rest } = rig;
  const pelvis = bones.pelvis;
  const thigh = rest[`thigh_${s}`];
  const calf = rest[`calf_${s}`];
  const foot = rest[`foot_${s}`];
  const upper = thigh.distanceTo(calf);
  const lower = calf.distanceTo(foot);
  hip.copy(bones[`thigh_${s}`].position).applyQuaternion(pelvis.quaternion).add(pelvis.position);
  ankle.set(x, y, z);
  segment.subVectors(ankle, hip);
  const reach = Math.min(segment.length(), (upper + lower) * 0.999);
  segment.normalize();
  pole.set(Math.sin(yaw * 0.8), 0, Math.cos(yaw * 0.8));
  pole.addScaledVector(segment, -pole.dot(segment)).normalize();
  const cos = (upper * upper + reach * reach - lower * lower) / (2 * upper * reach);
  const sin = Math.sqrt(Math.max(1 - cos * cos, 0));
  knee.copy(hip).addScaledVector(segment, upper * cos).addScaledVector(pole, upper * sin);
  ankle.copy(hip).addScaledVector(segment, reach);

  aim(thighQ, thigh, calf, segment.subVectors(knee, hip), pole);
  aim(shinQ, calf, foot, segment.subVectors(ankle, knee), pole);
  bones[`thigh_${s}`].quaternion.copy(pelvis.quaternion).invert().multiply(thighQ);
  bones[`calf_${s}`].quaternion.copy(thighQ).invert().multiply(shinQ);
  bones[`foot_${s}`].quaternion.copy(shinQ).invert().multiply(q.setFromEuler(euler.set(pitch, yaw, 0, "YXZ")));
  turn(rig, `ball_${s}`, toe, 0, 0);
}

export function poseRig(rig: Rig, world: World) {
  addLife(world, blendPose(world.act));
  const p = pose;
  rig.bones.pelvis.position.set(p.hipX, p.hipY, p.hipZ);
  turn(rig, "pelvis", p.hipPitch, p.hipYaw, p.hipRoll);
  turn(rig, "spine_01", p.spinePitch * 0.3, p.spineYaw * 0.3, p.spineRoll * 0.35);
  turn(rig, "spine_02", p.spinePitch * 0.35, p.spineYaw * 0.35, p.spineRoll * 0.35);
  turn(rig, "spine_03", p.spinePitch * 0.35, p.spineYaw * 0.35, p.spineRoll * 0.3);
  turn(rig, "neck_01", p.headPitch * 0.4, p.headYaw * 0.4, p.headRoll * 0.4);
  turn(rig, "Head", p.headPitch * 0.6, p.headYaw * 0.6, p.headRoll * 0.6);
  poseArm(rig, "l", p.shrugL, p.downL, p.swingL, p.twistL, p.elbowL, p.wristL, p.curlL);
  poseArm(rig, "r", p.shrugR, p.downR, p.swingR, p.twistR, p.elbowR, p.wristR, p.curlR);
  poseLeg(rig, "l", p.footLX, p.footLY, p.footLZ, p.pitchL, p.yawL, p.toeL);
  poseLeg(rig, "r", p.footRX, p.footRY, p.footRZ, p.pitchR, p.yawR, p.toeR);
}

/** Bone to bone, with the suit's thickness in the radius. */
const CAPSULES = [
  ["spine_01", "neck_01", 0.148],
  ["thigh_l", "thigh_r", 0.13],
  ["thigh_l", "calf_l", 0.09],
  ["thigh_r", "calf_r", 0.09],
  ["calf_l", "foot_l", 0.068],
  ["calf_r", "foot_r", 0.068],
  ["upperarm_l", "lowerarm_l", 0.068],
  ["upperarm_r", "lowerarm_r", 0.068],
  ["lowerarm_l", "hand_l", 0.056],
  ["lowerarm_r", "hand_r", 0.056],
] as const;

/** The cape may size its collision buffers from this, so it runs before the first frame. */
export function claimBody(body: HeroBody) {
  body.capsules.length = 0;
  for (const [, , r] of CAPSULES) body.capsules.push({ a: [0, 0, 0], b: [0, 0, 0], r });
}

const point = new Vector3();
export function writeBody(rig: Rig, pins: Record<"l" | "r", Vector3>, body: HeroBody) {
  const spine = rig.bones.spine_03.matrixWorld;
  point.copy(pins.l).applyMatrix4(spine).toArray(body.shoulderL);
  point.copy(pins.r).applyMatrix4(spine).toArray(body.shoulderR);
  CAPSULES.forEach(([a, b], i) => {
    const capsule = body.capsules[i];
    point.setFromMatrixPosition(rig.bones[a].matrixWorld).toArray(capsule.a);
    point.setFromMatrixPosition(rig.bones[b].matrixWorld).toArray(capsule.b);
  });
}
