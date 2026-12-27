import {
  BoxGeometry, BufferGeometry, CircleGeometry, Group, InstancedBufferAttribute, InstancedMesh, LinearMipmapLinearFilter, Matrix4, Mesh,
  Quaternion, SRGBColorSpace, Vector3, type Color, type Material, type Object3D, type Texture,
} from "three";
import { createCase } from "./case";
import dieData from "./die.json";
import { createCopper, createRibbons, type Trace } from "./copper";
import { createHorizon } from "./horizon";
import { createArrivals, up } from "./journey";
import layout from "./layout.json";
import { createOpening, hangFromLayout, type Seat } from "./opening";
import { createMaterials, type Uniforms } from "./materials";

type Spot = [part: string, x: number, y: number, z: number, turn: number, zone: string];
const UP = new Vector3(0, 1, 0);
const ONE = new Vector3(1, 1, 1);
const small = new Set(["ceramic", "resistor"]);
/** A wave through the machine makes these hop. */
const LOOSE = new Set([...small, "capacitor", "choke", "mosfet", "chip", "crystal", "screw", "core_tile", "core_tile_b", "cache_bank", "gpu_slice", "via_tower", "solder_bump"]);
/** These move on their own later, so they are not part of the crowd that locks in. */
const MOVERS = new Set(["cpu_lid", "cooler_fins", "cooler_pipes", "memory", "fan_rotor", "fan_frame"]);

/** One part drawn many times: a mesh per material, sharing where and when each copy lands. */
export interface Batch {
  group: Group;
  move: (i: number, matrix: Matrix4) => void;
  touch: () => void;
}

export function buildMachine(model: Object3D, floors: { board: Texture; supply: Texture }, uniforms: Uniforms, tier: "full" | "lite") {
  const materials = createMaterials(uniforms);
  const trash: { dispose: () => void }[] = [materials];
  const machine = new Group();
  const die = new Group();
  const gate = new Group();
  const arrival = createArrivals();

  const shapes = new Map<string, { geometry: BufferGeometry; material: string }[]>();
  for (const child of model.children) {
    const list: { geometry: BufferGeometry; material: string }[] = [];
    child.traverse((o) => {
      if (o instanceof Mesh) list.push({ geometry: o.geometry, material: (Array.isArray(o.material) ? o.material[0] : o.material).name });
    });
    shapes.set(child.name, list);
  }

  const batch = (part: string, spots: Matrix4[], land: (at: Vector3, i: number) => number, casts = true): Batch => {
    const list = shapes.get(part);
    if (!list) throw new Error(`machine.glb has no part called "${part}"`);
    const lock = new Float32Array(spots.length * 3);
    const at = new Vector3();
    spots.forEach((m, i) => {
      lock[i * 3] = land(at.setFromMatrixPosition(m), i);
      lock[i * 3 + 1] = (i * 0.618034 + part.length * 0.137) % 1;
      lock[i * 3 + 2] = LOOSE.has(part) ? 1 : 0;
    });
    const aLock = new InstancedBufferAttribute(lock, 3);
    const group = new Group();
    const meshes = list.map(({ geometry, material }) => {
      // Every batch needs its own lock times, but the vertices are shared.
      const own = new BufferGeometry();
      own.index = geometry.index;
      for (const name of Object.keys(geometry.attributes)) own.setAttribute(name, geometry.attributes[name]);
      own.setAttribute("aLock", aLock);
      const mesh = new InstancedMesh(own, materials.get(material), spots.length);
      spots.forEach((m, i) => mesh.setMatrixAt(i, m));
      mesh.frustumCulled = false;
      mesh.castShadow = casts && !small.has(part) && material !== "glass";
      mesh.receiveShadow = true;
      mesh.customDepthMaterial = materials.shadow;
      group.add(mesh);
      trash.push(own, mesh);
      return mesh;
    });
    return {
      group,
      move: (i, m) => meshes.forEach((mesh) => mesh.setMatrixAt(i, m)),
      touch: () => meshes.forEach((mesh) => (mesh.instanceMatrix.needsUpdate = true)),
    };
  };

  const turnTo = (degrees: number) => new Quaternion().setFromAxisAngle(UP, (degrees * Math.PI) / 180);
  const spotOf = ([part, x, y, z, turn]: Spot) => {
    const q = turnTo(turn);
    if (part.startsWith("fan")) q.multiply(new Quaternion().setFromAxisAngle(new Vector3(1, 0, 0), Math.PI / 2));
    return new Matrix4().compose(up(x, y, z), q, ONE);
  };
  const byPart = new Map<string, Spot[]>();
  /** The big parts of the power supply seat themselves in the opening. */
  const seats: Seat[] = [];
  for (const spot of layout.places as Spot[]) {
    if (tier === "lite" && small.has(spot[0]) && byPart.get(spot[0])?.length === 90) continue;
    if (spot[5] === "supply" && !small.has(spot[0])) {
      seats.push(hangFromLayout(spot[0], spot[1], spot[2], spot[3], spot[4], seats.length));
      continue;
    }
    byPart.set(spot[0], [...(byPart.get(spot[0]) ?? []), spot]);
  }
  const movers = new Map<string, Batch>();
  for (const [part, spots] of byPart) {
    const jitter = (i: number) => ((i * 0.7548777) % 1) * 0.1;
    // Whatever the first room shows is in place from the start; the rest lands just ahead of the camera.
    const land = MOVERS.has(part) ? () => -2 : (at: Vector3, i: number) => {
      const seen = arrival(at);
      return seen <= 0.02 ? -9 : Math.max(seen - 0.05 + jitter(i), 0.12);
    };
    const b = batch(part, spots.map(spotOf), land);
    machine.add(b.group);
    if (MOVERS.has(part)) movers.set(part, b);
  }

  const copper = createCopper(uniforms);
  trash.push(copper);
  const ribbons = (traces: Trace[], height: number) => {
    const shape = createRibbons(traces, height);
    trash.push(shape);
    const mesh = new Mesh(shape, copper);
    mesh.receiveShadow = true;
    mesh.frustumCulled = false;
    return mesh;
  };
  machine.add(ribbons(layout.traces as Trace[], 0.004));
  const [sx, sy] = layout.supply;
  const rails = Array.from({ length: 9 }, (_, i): Trace => ({ w: 0.3, k: 1, p: [[sx + 9, sy - 1.1 + i * 0.27], [sx - 9.6, sy - 1.1 + i * 0.27]] }));
  machine.add(ribbons(rails, 0.004));
  const opening = createOpening((part, spots) => batch(part, spots, () => -9), seats, copper, tier);
  machine.add(opening.group);
  trash.push(opening);
  const shell = createCase((part, spots) => batch(part, spots, () => -9), materials.get("alu"));
  machine.add(shell.group);
  trash.push(shell);
  const horizon = createHorizon(uniforms);
  machine.add(horizon.machine);
  die.add(horizon.die);
  trash.push(horizon);
  const plug = batch("net_plug", [new Matrix4()], () => -9);
  machine.add(plug.group);

  const floor = (w: number, h: number, x: number, y: number, shade: Texture) => {
    shade.colorSpace = SRGBColorSpace;
    shade.minFilter = LinearMipmapLinearFilter;
    shade.anisotropy = 8;
    const material = materials.get("pcb").clone() as ReturnType<typeof materials.get> & { map: Texture; vertexColors: boolean };
    material.onBeforeCompile = materials.get("pcb").onBeforeCompile;
    material.map = shade;
    material.vertexColors = false;
    const shape = new BoxGeometry(w, 0.157, h);
    const mesh = new Mesh(shape, material);
    mesh.position.copy(up(x, y, -0.0785));
    mesh.receiveShadow = true;
    trash.push(shape, material);
    machine.add(mesh);
  };
  floor(24.4, 30.5, 0, 0, floors.board);
  floor(21, 16, sx - 0.5, sy, floors.supply);

  // The tray both boards are screwed to, so the camera never looks past them into nothing.
  const steel = materials.get("alu").clone() as Material & { vertexColors: boolean; color: Color };
  steel.onBeforeCompile = materials.get("alu").onBeforeCompile;
  steel.vertexColors = false;
  steel.color.set("#23282f");
  const sheet = new BoxGeometry(130, 0.3, 110);
  const tray = new Mesh(sheet, steel);
  tray.position.copy(up(9, 0, -1.2));
  tray.receiveShadow = true;
  machine.add(tray);
  trash.push(steel, sheet);

  const dots = new CircleGeometry(1, 14).rotateX(-Math.PI / 2);
  const tin = materials.get("gold").clone();
  tin.onBeforeCompile = materials.get("gold").onBeforeCompile;
  (tin as { vertexColors?: boolean }).vertexColors = false;
  const rims = new InstancedMesh(dots, tin, layout.vias.length);
  const pits = new InstancedMesh(dots, materials.get("pcb"), layout.vias.length);
  const quiet = new InstancedBufferAttribute(Float32Array.from({ length: layout.vias.length * 3 }, (_, i) => (i % 3 ? 0 : -9)), 3);
  dots.setAttribute("aLock", quiet);
  dots.setAttribute("color", new InstancedBufferAttribute(Float32Array.from({ length: layout.vias.length * 3 }, (_, i) => (i % 3 ? 0 : 0.2)), 3));
  layout.vias.forEach(([x, y, r], i) => {
    rims.setMatrixAt(i, new Matrix4().makeScale(r, 1, r).setPosition(up(x, y, 0.009)));
    pits.setMatrixAt(i, new Matrix4().makeScale(r * 0.5, 1, r * 0.5).setPosition(up(x, y, 0.011)));
  });
  rims.frustumCulled = pits.frustumCulled = false;
  machine.add(rims, pits);
  trash.push(dots, tin, rims, pits);

  // The chip: tiles on polished silicon, with conductors running between them.
  const dieSpots = new Map<string, Matrix4[]>();
  for (const [part, x, y, z, turn] of dieData.die as [string, number, number, number, number][]) {
    dieSpots.set(part, [...(dieSpots.get(part) ?? []), new Matrix4().compose(up(x, y, z), turnTo(turn), ONE)]);
  }
  for (const [part, spots] of dieSpots) die.add(batch(part, spots, (at) => 2.64 + (at.x + 20) * 0.003 + ((at.z * 0.37) % 1) * 0.02).group);
  const streets: Trace[] = [];
  for (let i = 0; i < 22; i++) streets.push({ w: 0.07, k: 0, p: [[-20, -2.3 + i * 0.22], [20, -2.3 + i * 0.22]] });
  for (let i = 0; i < 150; i++) {
    const x = -19.8 + i * 0.266;
    streets.push({ w: 0.05, k: 0, p: i % 2 ? [[x, 13.8], [x, 2.6]] : [[x, -2.6], [x, -13.8]] });
  }
  die.add(ribbons(streets, 0.012));
  const silicon = materials.get("dark").clone() as ReturnType<typeof materials.get> & { vertexColors: boolean; roughness: number };
  silicon.onBeforeCompile = materials.get("dark").onBeforeCompile;
  silicon.vertexColors = false;
  silicon.roughness = 0.2;
  const plate = new BoxGeometry(41, 0.4, 29);
  const ground = new Mesh(plate, silicon);
  ground.position.y = -0.2;
  ground.receiveShadow = true;
  die.add(ground);
  trash.push(silicon, plate);

  const gateSpots = new Map<string, Matrix4[]>();
  for (const [part, x, y, z, turn] of dieData.gate as [string, number, number, number, number][]) {
    gateSpots.set(part, [...(gateSpots.get(part) ?? []), new Matrix4().compose(up(x, y, z), turnTo(turn), ONE)]);
  }
  for (const [part, spots] of gateSpots) gate.add(batch(part, spots, () => -9).group);

  const places = { machine, die, gate };
  return { places, movers, opening, shell, plug, outside: horizon.machine, dispose: () => trash.forEach((t) => t.dispose()) };
}
export type Built = ReturnType<typeof buildMachine>;
