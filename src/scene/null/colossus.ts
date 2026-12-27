import { AdditiveBlending, DataTexture, FloatType, Group, LinearFilter, LinearMipmapLinearFilter, MathUtils, Matrix4, Mesh, NearestFilter, Quaternion, RedFormat, RGBAFormat, Sprite, SpriteMaterial, Vector3, Vector4 } from "three";
import type { GLTF } from "three/examples/jsm/loaders/GLTFLoader.js";
import { ATLAS } from "../keycaps/field";
import { drawLegends } from "../keycaps/legends";
import type { Photos } from "../keycaps/photos";
import { playClips } from "../motion/clips";
import type { World } from "../world";
import { aside, bound, chin, curl, grab, open, slam } from "./aim";
import { type Block, KINDS, readBody } from "./body";
import { MASSES, nullStone, type NullUniforms } from "./material";
import { type Limb, placeOf, reach } from "./reach";

/** Scale of the model. Any larger and there is no room left between its arms for him to fly in. */
const SIZE = 0.82;
/** Height of the hips when it stands straight, so that the top of its head is at 22 m. */
const HIPS = 22 - 31 * SIZE;
/** Metres the hips drop from standing to the lowest crouch, at a hip height of 0. */
const CROUCH = 9;
/** Metres added to the hips once it is a heap, so that half of it clears the clouds. */
const RUIN = -4;
/** What it shades itself with: a joint, how far towards the next one, and the radius, all at full size. */
const MASS: [from: string, to: string, along: number, radius: number][] = [
  ["Head", "Head", 0, 4.6], ["spine_03", "neck_01", 0.35, 7.6], ["spine_02", "spine_03", 0.4, 6.6], ["pelvis", "spine_01", 0.3, 6.4],
  ...(["l", "r"] as const).flatMap((s): [string, string, number, number][] => [
    [`upperarm_${s}`, `lowerarm_${s}`, 0.05, 5.6], [`upperarm_${s}`, `lowerarm_${s}`, 0.6, 3.8], [`lowerarm_${s}`, `hand_${s}`, 0.45, 4.2], [`hand_${s}`, `middle_01_${s}`, 0.8, 3.6],
  ]),
  ["thigh_l", "thigh_r", 0.5, 7],
];
const FINGERS = ["index", "middle", "ring", "pinky"];

/** A steady value in 0..1 for a block. */
const chance = (block: number, salt: number) => {
  const h = Math.sin(block * 127.1 + salt * 311.7) * 43758.5453;
  return h - Math.floor(h);
};

/** What a block does when the colossus breaks. */
interface Fate {
  /** Where in 0..1 of `broken` it lets go. */
  from: number;
  /** Direction added to its way out from the chest. */
  stray: Vector3;
  axis: Vector3;
  spin: number;
  speed: number;
  /** It drops back into the heap that stays above the clouds. */
  stays: boolean;
}
const HEAP = /^(Head|neck|spine_03|clavicle|upperarm_l|hand_r|(index|middle|ring|pinky|thumb)_0\d_r)/;
const fateOf = ({ kind, at }: Block, i: number, joint: string): Fate => ({
  // The knot is round its chest, so the cracks run out from there.
  from: 0.03 + 0.3 * chance(i, 1) + 0.012 * Math.min(Math.abs(at.x) + Math.abs(at.y - 14), 24),
  stray: new Vector3(chance(i, 2) - 0.5, chance(i, 3) * 0.9, chance(i, 4) - 0.35),
  axis: new Vector3(chance(i, 5) - 0.5, chance(i, 6) - 0.5, chance(i, 7) - 0.5).normalize(),
  spin: (chance(i, 8) < 0.5 ? -1 : 1) * (2 + 5 * chance(i, 9)),
  speed: 13 + 22 * chance(i, 10),
  stays: HEAP.test(joint) && (kind !== "rock" || chance(i, 11) < 0.7),
});

/** Light round the cursor, for the tier without bloom. */
function createGlare() {
  const SIDE = 64;
  const texels = Uint8Array.from({ length: SIDE * SIDE * 4 }, (_, i) => {
    const x = ((i >> 2) % SIDE) / (SIDE - 1) * 2 - 1, y = Math.floor((i >> 2) / SIDE) / (SIDE - 1) * 2 - 1;
    const r = Math.min(Math.hypot(x, y), 1);
    return i % 4 === 3 ? 255 : 255 * (1 - r) ** 3 * [1, 0.42, 0.08][i % 4];
  });
  const map = new DataTexture(texels, SIDE, SIDE);
  map.magFilter = LinearFilter;
  map.needsUpdate = true;
  const glare = new Sprite(new SpriteMaterial({ map, blending: AdditiveBlending, depthWrite: false, fog: false, toneMapped: false }));
  glare.scale.set(8, 11, 1);
  return glare;
}

export function createColossus(gltf: GLTF, photos: Photos, tier: World["tier"]) {
  const body = readBody(gltf);
  const { blocks, joints, bones } = body;
  const stand = new Group();
  stand.rotation.order = "YXZ";
  stand.scale.setScalar(SIZE);
  stand.add(joints[0].bone);
  joints[0].bone.position.set(0, 0, 0);
  bones.pelvis.position.set(0, 0, 0);

  const rows = new Float32Array(blocks.length * 16);
  const table = new DataTexture(rows, 4, blocks.length, RGBAFormat, FloatType);
  table.minFilter = table.magFilter = NearestFilter;
  const legends = new DataTexture(drawLegends(), ATLAS, ATLAS, RedFormat);
  legends.minFilter = LinearMipmapLinearFilter;
  legends.magFilter = LinearFilter;
  legends.generateMipmaps = true;
  legends.anisotropy = 8;
  legends.needsUpdate = true;
  blocks.forEach(({ kind }, i) => {
    rows[i * 16 + 12] = chance(i, 12);
    rows[i * 16 + 13] = KINDS.indexOf(kind);
  });
  const fates = blocks.map((b, i) => fateOf(b, i, joints[b.joint].name));

  const uniforms: NullUniforms = {
    uBlocks: { value: table }, uLegends: { value: legends }, uEyeAt: { value: body.eye },
    uEye: { value: 0 }, uHeat: { value: 0 }, uTime: { value: 0 }, uMass: { value: Array.from({ length: MASSES }, () => new Vector4()) },
  };
  const material = nullStone(tier, photos, uniforms);
  const mesh = new Mesh(body.geometry, material);
  mesh.frustumCulled = false;
  const glare = tier === "lite" ? createGlare() : null;
  if (glare) mesh.add(glare);

  const limb = (side: "l" | "r", tip: Vector3): Limb => ({
    chain: [
      { bone: bones[`lowerarm_${side}`], share: 1 }, { bone: bones[`upperarm_${side}`], share: 1 },
      { bone: bones.spine_03, share: 0.1 }, { bone: bones.spine_01, share: 0.12 },
    ],
    hand: bones[`hand_${side}`],
    tip,
  });
  const knuckles = (side: "l" | "r") => joints.find((j) => j.name === `middle_01_${side}`)!.rest.clone().sub(joints.find((j) => j.name === `hand_${side}`)!.rest);
  // The bottom of the fist, and the middle of the closed hand.
  const fist = limb("l", knuckles("l").add(new Vector3(1, -3.2, 2)));
  const claw = limb("r", knuckles("r").add(new Vector3(-4.5, -3.6, 0)));
  const jawFromHead = body.jaw.clone().sub(joints.find((j) => j.name === "Head")!.rest);

  /** Before its face, or the brow would cut the glare off. */
  const brow = body.eye.clone().sub(joints.find((j) => j.name === "Head")!.rest).add(new Vector3(0, 0, 6));

  const trunk = [bones.pelvis, bones.spine_01, bones.spine_02, bones.spine_03, bones.neck_01];
  const upright = new Quaternion();

  const posed = joints.map(() => new Matrix4());
  const back = joints.map(({ rest }) => new Matrix4().makeTranslation(-rest.x, -rest.y, -rest.z));
  const target = new Vector3(), here = new Vector3(), heart = new Vector3(), out = new Vector3(), side = new Vector3(0, 0, 1);
  const twist = new Quaternion(), place = new Matrix4(), turn = new Matrix4();

  const pose = (world: World) => {
    const { act, saga, time } = world;
    const { foe, since } = saga;
    const high = playClips(bones, foe.pose);
    // Stone is never quite still, and a blow runs through all of it.
    const breath = Math.sin(time * 0.55);
    const blow = Math.min(since[1], 9);
    const hurt = Math.exp(-blow * 2.2) * Math.min(blow * 14, 1);
    bones.spine_03.rotateX(0.018 * breath);
    bones.Head.rotateZ(0.02 * Math.sin(time * 0.31 + 1) + hurt * 0.22 * Math.cos(blow * 11));
    bones.Head.rotateX(-hurt * 0.55);
    bones.neck_01.rotateX(-hurt * 0.2);
    bones.spine_03.rotateX(-hurt * 0.16);

    // It rears up with its arms torn wide, so there is a jaw to hit.
    const wide = open(act);
    if (wide > 0) for (const bone of trunk) bone.quaternion.slerp(upright, wide * 0.85);
    const tied = bound(act);
    if (tied > 0) for (const bone of trunk) bone.quaternion.slerp(upright, tied * 0.75);

    const closed = curl(foe.pose);
    for (const s of ["l", "r"])
      for (const f of FINGERS)
        for (let k = 1; k <= 3; k++) {
          const wide = k === 1 ? 1.25 : k === 2 ? 1.5 : 0.9;
          bones[`${f}_0${k}_${s}`].quaternion.setFromAxisAngle(side, (s === "l" ? -1 : 1) * wide * closed);
        }

    const heap = MathUtils.smoothstep(foe.broken, 0.5, 1);
    stand.position.set(foe.at[0], foe.at[1] + 14 + HIPS - (1 - high) * CROUCH + heap * RUIN, foe.at[2]);
    if (heap > 0) for (const bone of trunk) bone.quaternion.slerp(upright, heap * 0.7);
    stand.rotation.set(heap * 0.3, foe.yaw, heap * -0.42);
    stand.updateMatrixWorld(true);

    // The fist lets go of the jaw as the head snaps back.
    const met = chin.weight(act) * (1 - 0.7 * hurt);
    if (met > 0) {
      chin.at(target).sub(placeOf(bones.Head, jawFromHead, here));
      stand.position.addScaledVector(target, met);
      stand.updateMatrixWorld(true);
    }
    reach(fist, stand.localToWorld(target.set(27, 4, 9)), aside(act));
    if (tied > 0) {
      reach(fist, stand.localToWorld(target.set(15, -4, 11)), tied);
      reach(claw, stand.localToWorld(target.set(-15, -3, 11)), tied);
    }
    if (wide > 0) {
      reach(fist, stand.localToWorld(target.set(27, 9, 7)), wide);
      reach(claw, stand.localToWorld(target.set(-27, 13, 5)), wide);
    }
    reach(fist, slam.at(saga, act, target), slam.weight(act));
    reach(claw, grab.at(saga, act, target), grab.weight(act));
    const { l, r } = foe.fists;
    if (l.weight > 0) reach(fist, target.fromArray(l.at), l.weight);
    if (r.weight > 0) reach(claw, target.fromArray(r.at), r.weight);
  };

  const scatter = (i: number, broken: number) => {
    const { from, stray, axis, spin, speed, stays } = fates[i];
    const u = MathUtils.clamp((broken - from) / (1 - from), 0, 1);
    if (u <= 0) return;
    here.copy(blocks[i].at).applyMatrix4(place);
    out.subVectors(here, heart).normalize().add(stray).normalize();
    // It jumps, then drags through the air.
    const gone = 1 - (1 - u) ** 2.2;
    let angle: number;
    if (stays) {
      const hop = 4 * u * (1 - u);
      out.multiplyScalar(hop * speed * 0.35 + u * 0.7);
      angle = Math.sign(spin) * Math.PI * 2 * gone + spin * 0.07 * u;
    } else {
      out.multiplyScalar(gone * speed);
      out.y += 9 * u - 52 * u * u;
      angle = spin * gone;
    }
    turn.makeRotationFromQuaternion(twist.setFromAxisAngle(axis, angle));
    // About its own middle: there, turned, and out.
    place.premultiply(back0.makeTranslation(-here.x, -here.y, -here.z)).premultiply(turn).premultiply(back0.makeTranslation(here.x + out.x, here.y + out.y, here.z + out.z));
  };
  const back0 = new Matrix4();

  const update = (world: World) => {
    const { foe, since } = world.saga;
    pose(world);
    joints.forEach(({ bone }, j) => posed[j].multiplyMatrices(bone.matrixWorld, back[j]));
    heart.setFromMatrixPosition(bones.spine_03.matrixWorld);
    MASS.forEach(([from, to, along, radius], i) => {
      here.setFromMatrixPosition(bones[from].matrixWorld).lerp(target.setFromMatrixPosition(bones[to].matrixWorld), along);
      // In pieces it shades nothing.
      uniforms.uMass.value[i].set(here.x, here.y, here.z, radius * SIZE * Math.max(1 - foe.broken * 2, 0.01));
    });
    // Stones jump in their sockets when it hits or is hit.
    let jolt = 0;
    for (const { since: s, power } of world.bout.clashes) if (s < 2) jolt = Math.max(jolt, power * Math.exp(-s * 5) * Math.sin(Math.min(s * 30, Math.PI / 2)));
    for (const s of since) if (s < 2) jolt = Math.max(jolt, Math.exp(-s * 5) * Math.sin(Math.min(s * 30, Math.PI / 2)));
    const strain = world.saga.thread.tight * (1 - foe.broken);
    for (let i = 0; i < blocks.length; i++) {
      place.copy(posed[blocks[i].joint]);
      const loose = jolt * 0.35 + strain * 0.12 * Math.sin(world.time * 23 + i * 2.4);
      const e = place.elements;
      e[12] += loose * (chance(i, 20) - 0.5);
      e[13] += loose * (chance(i, 21) - 0.3);
      e[14] += loose * (chance(i, 22) - 0.5);
      if (foe.broken > 0) scatter(i, foe.broken);
      const o = i * 16;
      for (let r = 0; r < 3; r++) for (let c = 0; c < 4; c++) rows[o + r * 4 + c] = e[c * 4 + r];
    }
    table.needsUpdate = true;

    const alive = 1 - MathUtils.smoothstep(foe.broken, 0.02, 0.5);
    uniforms.uTime.value = world.time;
    uniforms.uHeat.value = foe.heat * (0.12 + 0.88 * alive);
    // A caret: slow and off half of the time while it waits, steady once it fights.
    const beat = MathUtils.smoothstep(Math.sin(world.time * 2.6), -0.25, 0.1);
    const steady = MathUtils.smoothstep(foe.heat, 0.62, 0.8);
    uniforms.uEye.value = alive * (0.12 + (1.6 + 2.4 * foe.heat) * MathUtils.lerp(beat, 1, steady));
    if (glare) {
      placeOf(bones.Head, brow, glare.position);
      glare.material.opacity = Math.min(uniforms.uEye.value * 0.2, 0.7);
    }
  };

  return {
    mesh, update,
    dispose() {
      for (const o of [body.geometry, material, table, legends]) o.dispose();
      glare?.material.map?.dispose();
      glare?.material.dispose();
    },
  };
}
export type Colossus = ReturnType<typeof createColossus>;
