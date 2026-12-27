import type { Vec3 } from "../saga";
import { type Bout, ends, type Move } from "./score";
import { type Blow, type Feint, frame, held, landed, prowl } from "./story";

const BEATS = 7;
const { hero, foe, shot } = ends(2, BEATS);

/** Where he is while each power is read. */
const AGENTS: Vec3 = [0, 3.4, -0.4];
const INFERENCE: Vec3 = [-0.2, 1.4, -0.6];
const VISION: Vec3 = [0.2, 1, 0.4];
const BACKENDS: Vec3 = [0, 0, 0.2];
const DEPLOYS: Vec3 = [0, 5.4, -2.4];
const INTERFACES: Vec3 = [-0.2, 2.6, -1];
const DATA: Vec3 = [0, 0, 0];

const blows: Blow[] = [
  // Agents: both its arms are sent after him, and meet each other.
  { beat: 0.6, at: [-3.2, 3, -5], power: 0.9, hand: "r" },
  { beat: 0.6, at: [3, 1.2, -5], power: 0, hand: "l" },
  // Inference: three quick ones on its guard.
  { beat: 1.4, at: [0, 3.2, -5], power: 0.45 },
  { beat: 1.53, at: [0.6, 2.8, -5], power: 0.5 },
  { beat: 1.66, at: [-0.4, 3.4, -5.4], power: 0.8 },
  // Vision: he sees it coming and it goes past.
  { beat: 2.52, at: [0.4, 5, -1], power: 0, hand: "r" },
  // Backends: the whole weight, carried.
  { beat: 3.5, at: [0, 1.2, 0.6], power: 1, hand: "l" },
  // Deploys: straight up from the stone.
  { beat: 4.54, at: [-3, 11.5, -17.5], power: 1 },
  // Interfaces: one open hand.
  { beat: 5.46, at: [-0.2, 3.4, -4.4], power: 0.6, hand: "r" },
  // Data: he finds the one spot.
  { beat: 6.58, at: [-4, 7, -22], power: 1 },
];
const feints: Feint[] = [
  { foe: "grasp", far: 0.6, lunge: 4, hero: "block", by: [0, 0.1, 0.4] },
  { foe: "crouch", far: 0.5, lunge: 5, hero: "brace", by: [0.2, 0, 0.2] },
  { foe: "pound", far: 0.65, lunge: 3, hero: "land", by: [-0.3, -0.5, 0.2] },
  { foe: "reach", far: 0.5, lunge: 5, hero: "jab", by: [0, 0.1, -0.3] },
];
const moves: Move[] = [
  // Agents.
  { lasts: 1.6, hero: { pose: "vault", by: [0.5, 1.8, 0.2], turn: [0.1, 0, 0.3] }, foe: { pose: "grasp", by: [1, 0, 9] }, hit: { after: 0.55, from: "hero", at: [-0.4, -0.6, -3], power: 0.6 } },
  // Inference.
  { lasts: 1.1, hero: { pose: "jab", by: [0, 0.3, -2.6], turn: [0.2, 0, 0] }, foe: { pose: "guard", by: [0, 0, 6] }, hit: { after: 0.4, from: "foe", at: [3, 17, 31], power: 0.5 } },
  // Vision.
  { lasts: 1.5, hero: { pose: "land", by: [-0.5, -0.4, 0.2], turn: [0.05, 0, -0.1] }, foe: { pose: "swat", by: [2, 0, 9] }, hit: { after: 0.55, from: "hero", at: [-1.5, 6.5, -5], power: 0 } },
  // Backends.
  { lasts: 1.6, hero: { pose: "block", by: [0, 0, 0.7], turn: [-0.2, 0, 0] }, foe: { pose: "reach", by: [2, 0, 11] }, hit: { after: 0.5, from: "hero", at: [-0.4, 1.4, -2.8], power: 0.8 } },
  // Deploys.
  { lasts: 1.6, hero: { pose: "burst", by: [-0.6, 3, -5], turn: [0.15, 0, 0] }, foe: { pose: "reel", by: [-2, 0, -6], yaw: 0.2 }, hit: { after: 0.5, from: "foe", at: [0, 25, 16], power: 0.8 } },
  // Interfaces.
  { lasts: 1.7, hero: { pose: "blast", by: [0, 0.2, -1.4] }, foe: { pose: "stagger", by: [-2, 0, -9], yaw: 0.2 }, hit: { after: 0.4, from: "foe", at: [0, 20, 11], power: 0.7 } },
  // Data.
  { lasts: 1.5, hero: { pose: "hook", by: [-0.8, 1.2, -4], turn: [0.25, 0, 0.15] }, foe: { pose: "scratch", by: [-1, 0, -5], yaw: -0.2 }, hit: { after: 0.45, from: "foe", at: [3, 22, 14], power: 0.7 } },
];

/** Seven moves in one flowing round. Each is a nod to its power, never needed to read it. */
export const powers: Bout = {
  beats: BEATS,
  hero: [
    hero[0],
    { p: 0.32, at: [0, 0, 0], turn: [0.1, 0, 0], pose: "brace" },
    { p: 0.6, at: [0, 5.8, -0.8], turn: [0.2, 0, 0.1], pose: "leap" },
    ...held({ p: 1, at: AGENTS, turn: [0, 0.1, 0], pose: "hover", rest: true }),
    { p: 1.26, at: [-0.4, 1.8, -1], turn: [0.1, 0, 0], pose: "wind" },
    { p: 1.4, at: [-0.4, 1.7, -2.6], turn: [0.1, 0, 0], pose: "jab" },
    { p: 1.53, at: [0, 1.6, -2.7], turn: [0.1, 0, 0.1], pose: "hook" },
    { p: 1.66, at: [-0.2, 1.9, -3], turn: [0.2, 0, 0], pose: "punch" },
    ...held({ p: 2, at: INFERENCE, turn: [0, -0.1, 0], pose: "hover", rest: true }),
    { p: 2.34, at: [-0.1, 1.1, 0], turn: [0, 0, 0], pose: "calm" },
    { p: 2.54, at: [-0.8, 0, 0.8], turn: [0.05, 0, -0.1], pose: "land" },
    ...held({ p: 3, at: VISION, turn: [0, 0.1, 0], pose: "hover", rest: true }),
    { p: 3.3, at: [0, 0, 0], turn: [0, 0, 0], pose: "brace" },
    { p: 3.48, at: [0, 0, 0], turn: [0, 0, 0], pose: "fly", rest: true },
    { p: 3.7, at: [0, 0, 0], turn: [0.06, 0, 0], pose: "fly", rest: true },
    ...held({ p: 4, at: BACKENDS, turn: [0, 0, 0], pose: "calm", rest: true }),
    { p: 4.26, at: [0, 0, 0], turn: [0.1, 0, 0], pose: "land", rest: true },
    { p: 4.4, at: [-0.8, 5, -8], turn: [0.7, 0.1, 0], pose: "fly" },
    { p: 4.54, at: [-2.6, 10, -16], turn: [0.1, 0.1, 0], pose: "burst" },
    { p: 4.74, at: [-1, 10, -9], turn: [-1, 0, 0.1], pose: "flip" },
    ...held({ p: 5, at: DEPLOYS, turn: [0.05, 0.1, 0], pose: "hover", rest: true }),
    { p: 5.42, at: [-0.2, 2.4, -0.8], turn: [0.1, 0, 0], pose: "blast" },
    { p: 5.64, at: [-0.2, 2.6, -2.4], turn: [0.2, 0, 0], pose: "blast" },
    ...held({ p: 6, at: INTERFACES, turn: [0, -0.1, 0], pose: "hover", rest: true }),
    { p: 6.3, at: [-0.6, 3, -5], turn: [0.6, 0.1, -0.3], pose: "vault" },
    { p: 6.44, at: [-2, 4.8, -13], turn: [1.2, 0.1, 0.2], pose: "fly" },
    { p: 6.58, at: [-3.4, 5.4, -20], turn: [0.4, 0.1, 0], pose: "punch" },
    { p: 6.78, at: [-0.8, 4, -7], turn: [-0.6, 0, 0], pose: "flip" },
    ...held({ p: 7, at: DATA, turn: [0, 0, 0], pose: "calm", rest: true }),
    hero[1],
  ],
  foe: [
    foe[0],
    { p: 0.34, at: [-6, -14, -46], yaw: 0.1, pose: "loom" },
    { p: 0.6, at: [0, -14, -34], yaw: 0, pose: "grasp", rest: true },
    ...held({ p: 1, at: [-5, -14, -44], yaw: 0.1, pose: "loom" }, [-5, -14, -43]),
    { p: 1.32, at: [-3, -14, -35], yaw: 0, pose: "guard" },
    { p: 1.62, at: [-3, -14, -36], yaw: 0, pose: "guard" },
    { p: 1.78, at: [-5, -14, -42], yaw: -0.1, pose: "stagger" },
    ...held({ p: 2, at: [-13, -14, -45], yaw: 0.2, pose: "watch" }, [-12, -14, -44]),
    { p: 2.3, at: [-3, -14, -38], yaw: -0.15, pose: "reach" },
    { p: 2.56, at: [-1, -14, -34], yaw: 0, pose: "swat" },
    ...held({ p: 3, at: [3, -14, -46], yaw: 0, pose: "loom" }, [2, -14, -45]),
    { p: 3.3, at: [-3, -14, -36], yaw: 0, pose: "pound" },
    { p: 3.5, at: [-3, -14, -31], yaw: 0, pose: "slam", rest: true },
    { p: 3.72, at: [-3, -14, -32], yaw: 0, pose: "slam", rest: true },
    ...held({ p: 4, at: [-15, -14, -43], yaw: 0.3, pose: "watch" }, [-14, -14, -42]),
    { p: 4.4, at: [-3, -14, -35], yaw: 0, pose: "watch", rest: true },
    { p: 4.68, at: [-5, -14, -44], yaw: 0.2, pose: "reel" },
    ...held({ p: 5, at: [-6, -14, -47], yaw: 0.1, pose: "stagger" }, [-6, -14, -45]),
    { p: 5.44, at: [-3, -14, -35], yaw: 0, pose: "reach", rest: true },
    { p: 5.62, at: [-3, -14, -36], yaw: 0, pose: "reach" },
    { p: 5.8, at: [-6, -14, -45], yaw: 0.2, pose: "stagger" },
    ...held({ p: 6, at: [-6, -14, -46], yaw: 0.1, pose: "guard" }, [-6, -14, -45]),
    { p: 6.5, at: [-3, -14, -36], yaw: 0, pose: "grasp" },
    { p: 6.72, at: [-6, -14, -48], yaw: 0.2, pose: "reel" },
    ...held({ p: 7, at: [-10, -14, -56], yaw: 0.2, pose: "guard" }, [-10.5, -14, -57]),
    foe[1],
  ],
  film: [
    shot[0],
    frame(0.3, { side: 0.35, up: -0.05, far: 5.4, fov: 46, x: -0.5, y: -0.3, roll: -0.05 }),
    frame(0.6, { side: 0.45, up: 0.22, far: 7.4, fov: 56, x: -0.45, y: 0.1, roll: 0.14 }),
    frame(1, { side: 0.15, up: 0.08, far: 6.8, fov: 42, x: -0.64, y: -0.2, feet: AGENTS }),
    frame(1.4, { side: 0.8, up: -0.04, far: 5, fov: 46, x: -0.55, y: -0.1, roll: -0.08 }),
    frame(1.66, { side: 0.95, up: -0.08, far: 4.8, fov: 48, x: -0.6, y: -0.2, roll: 0.06 }),
    frame(2, { side: 0.4, up: -0.22, far: 6.6, fov: 46, x: -0.64, y: -0.2, feet: INFERENCE }),
    frame(2.52, { side: 0, up: -0.1, far: 5.2, fov: 58, x: -0.6, y: -0.4, roll: 0.18 }),
    frame(3, { side: -0.1, up: 0.16, far: 7.6, fov: 46, x: -0.64, y: -0.18, feet: VISION }),
    frame(3.5, { side: 1.25, up: -0.12, far: 6, fov: 50, x: -0.55, y: -0.25, roll: -0.06 }),
    frame(4, { side: 0.5, up: -0.08, far: 7, fov: 42, x: -0.64, y: -0.3, feet: BACKENDS }),
    frame(4.28, { side: 0.2, up: 0.1, far: 5, fov: 48, x: -0.55, y: -0.3, roll: -0.08 }),
    frame(4.42, { side: 0.2, up: -0.3, far: 5.4, fov: 62, x: -0.5, y: 0, roll: 0.2 }),
    frame(4.56, { side: 0.8, up: -0.15, far: 5.8, fov: 54, x: -0.45, y: -0.1, roll: -0.1 }),
    frame(4.76, { side: 0.4, up: 0.1, far: 7, fov: 48, x: -0.55, y: 0, roll: 0.06 }),
    frame(5, { side: 0.1, up: 0.25, far: 7.4, fov: 42, x: -0.64, y: -0.15, feet: DEPLOYS }),
    frame(5.4, { side: 1.05, up: -0.08, far: 5.4, fov: 48, x: -0.6, y: -0.1, roll: 0.06 }),
    frame(6, { side: 0.3, up: 0.02, far: 6.8, fov: 42, x: -0.64, y: -0.25, feet: INTERFACES }),
    frame(6.42, { side: 0.2, up: 0.1, far: 5.2, fov: 62, x: -0.5, y: -0.2, roll: 0.24 }),
    frame(6.6, { side: 0.65, up: -0.1, far: 5.6, fov: 52, x: -0.45, y: -0.2, roll: -0.08 }),
    frame(6.8, { side: 0.4, up: 0.05, far: 7, fov: 44, x: -0.55, y: -0.1 }),
    frame(7, { side: 0.3, up: 0.02, far: 6.6, fov: 38, x: -0.64, y: -0.25, feet: DATA }),
    shot[1],
  ],
  hits: landed(blows),
  moves,
  idle: (world, calm) => prowl(world, calm, 2, blows, feints),
};
