import { useFrame } from "@react-three/fiber";
import { useEffect, useState } from "react";
import {
  BufferAttribute, BufferGeometry, Data3DTexture, DataTexture, DynamicDrawUsage, Euler, InstancedBufferAttribute, InstancedMesh, LinearFilter,
  LinearMipmapLinearFilter, Matrix4, type MeshStandardMaterial, Quaternion, RedFormat, RepeatWrapping, Vector3,
} from "three";
import type { SceneProps, Tier, World } from "../world";
import type { Carved } from "./carve";
import { Dust } from "./Dust";
import { ATLAS } from "./field";
import { type Cap, CAPS, SHAPES, type ShapeName, sinkOf, type Tie, TIES } from "./layout";
import { drawLegends, LEGENDS } from "./legends";
import { NOISE_SIZE } from "./noise";
import { loadPhotos } from "./photos";
import type { QuarryMessage, QuarryOrder } from "./quarry.worker";
import { createStone } from "./stone";
import { Threads } from "./Threads";

/** One cap in motion. `place` is its live matrix in world space. */
interface Piece {
  cap: Cap;
  place: Matrix4;
  base: Vector3;
  spin: Quaternion;
  down: Vector3;
  phase: number;
  /** 0..1, follows the key with weight: drops fast, rises slowly. */
  sunk: number;
}

/** All caps that share one carved shape, drawn in one call. */
interface Batch {
  mesh: InstancedMesh;
  pieces: Piece[];
}

const createPiece = (cap: Cap): Piece => {
  const spin = new Quaternion().setFromEuler(new Euler(...cap.turn, "YXZ"));
  return {
    cap, spin, place: new Matrix4(), base: new Vector3(...cap.at),
    down: new Vector3(0, -1, 0).applyQuaternion(spin), phase: cap.at[0] * 1.3 + cap.at[2] * 0.7, sunk: 0,
  };
};

function createBatch(name: ShapeName, tier: Tier, carved: Carved, stone: MeshStandardMaterial): Batch {
  const caps = CAPS.filter((c) => c.shape === name && (tier === "full" || !c.extra));
  const geometry = new BufferGeometry();
  geometry.setAttribute("position", new BufferAttribute(carved.position, 3));
  geometry.setAttribute("normal", new BufferAttribute(carved.normal, 3));
  geometry.setAttribute("aWear", new BufferAttribute(carved.wear, 3));
  geometry.setIndex(new BufferAttribute(carved.index, 1));
  geometry.setAttribute("aLegend", new InstancedBufferAttribute(Float32Array.from(caps.flatMap((c) =>
    c.legend ? [...(c.legendAt ?? [0, 0, 1.08]), LEGENDS.indexOf(c.legend)] : [0, 0, 0, 0])), 4));
  geometry.setAttribute("aLook", new InstancedBufferAttribute(Float32Array.from(caps.flatMap((c) =>
    [c.at[0] * 0.7 + c.at[2] * 0.31, 0, c.tone])), 3).setUsage(DynamicDrawUsage));
  const mesh = new InstancedMesh(geometry, stone, caps.length);
  mesh.instanceMatrix.setUsage(DynamicDrawUsage);
  mesh.receiveShadow = true;
  mesh.castShadow = caps.some((c) => c.at[2] > -12);
  mesh.frustumCulled = false;
  return { mesh, pieces: caps.map(createPiece) };
}

function createTextures(noiseTexels: Uint8Array<ArrayBuffer>, legendTexels: Uint8Array<ArrayBuffer>) {
  const noise = new Data3DTexture(noiseTexels, NOISE_SIZE, NOISE_SIZE, NOISE_SIZE);
  noise.wrapS = noise.wrapT = noise.wrapR = RepeatWrapping;
  const legends = new DataTexture(legendTexels, ATLAS, ATLAS, RedFormat);
  legends.anisotropy = 8;
  for (const texture of [noise, legends]) {
    texture.minFilter = LinearMipmapLinearFilter;
    texture.magFilter = LinearFilter;
    texture.generateMipmaps = true;
    texture.needsUpdate = true;
  }
  return { noise, legends };
}

interface QuarryEvents {
  onBatch: (batch: Batch) => void;
  onDone: () => void;
  onFailed: () => void;
}

/** Starts the worker and reports each batch as soon as it is cut. Returns the cleanup. */
function quarry(tier: Tier, { onBatch, onDone, onFailed }: QuarryEvents) {
  const worker = new Worker(new URL("./quarry.worker.ts", import.meta.url), { type: "module" });
  const photos = loadPhotos();
  const trash: { dispose: () => void }[] = [photos];
  let closed = false;
  /** Carved stone waits for its photographs, in order, so it never changes its look on screen. */
  const show = (reveal: () => void) => void photos.settled.then(() => closed || reveal());
  let stone: MeshStandardMaterial | null = null;
  const fail = (reason: unknown) => {
    console.error("Keycaps could not be carved", reason);
    onFailed();
  };
  worker.onerror = (e) => fail(e.message);
  worker.onmessage = ({ data }: MessageEvent<QuarryMessage>) => {
    if (data.kind === "textures") {
      const { noise, legends } = createTextures(data.noise, data.legends);
      stone = createStone(tier, noise, legends, photos.uniforms);
      trash.push(noise, legends, stone);
    }
    if (data.kind === "shape" && stone) {
      const batch = createBatch(data.name, tier, data.carved, stone);
      trash.push(batch.mesh, batch.mesh.geometry);
      show(() => onBatch(batch));
    }
    if (data.kind === "done") {
      worker.terminate();
      show(onDone);
    }
  };
  try {
    const ink = drawLegends();
    worker.postMessage({ tier, ink } satisfies QuarryOrder, [ink.buffer]);
  } catch (error) {
    fail(error);
  }
  return () => {
    closed = true;
    worker.terminate();
    for (const item of trash) item.dispose();
  };
}

const at = new Vector3(), sway = new Quaternion(), knock = new Quaternion(), scale = new Vector3(), tilt = new Euler();

/** On a tall screen the caps behind the platform shrink and close in, or they would be out of frame. */
const BEHIND = -4.8;

function animate({ mesh, pieces }: Batch, world: World, tall: boolean) {
  const look = mesh.geometry.getAttribute("aLook");
  for (let i = 0; i < pieces.length; i++) {
    const p = pieces[i];
    const { cap } = p;
    const pressed = cap.key ? world.keys[cap.key] : 0;
    p.sunk += (pressed - p.sunk) * (1 - Math.exp(-(pressed > p.sunk ? 16 : 2.2) * world.dt));
    const t = world.time * 0.42 + p.phase;
    at.copy(p.base).addScaledVector(p.down, sinkOf(cap.key) * p.sunk);
    const squeeze = tall && p.base.z < BEHIND;
    if (squeeze) {
      at.x = at.x * 0.4 + 0.8;
      at.y = Math.min(at.y * 0.55 + 0.4, 3.8);
      at.z -= 5;
    }
    at.y += Math.sin(t) * cap.bob;
    const roll = cap.bob === 0 ? 0 : 0.018;
    sway.setFromEuler(tilt.set(Math.sin(t * 0.8 + 1) * roll, 0, Math.cos(t * 0.7) * roll)).multiply(p.spin);
    if (cap.key === "Enter") {
      // The key he stands on gives under the fist and swings back.
      const since = world.saga.since[0];
      const give = since < 3 ? Math.exp(-since * 3.2) * Math.cos(since * 7) * Math.min(since * 25, 1) : 0;
      at.y -= 0.5 * give;
      sway.premultiply(knock.setFromEuler(tilt.set(-0.07 * give, 0, 0.05 * give)));
    }
    p.place.compose(at, sway, scale.setScalar(cap.scale * (squeeze ? 0.72 : 1)));
    mesh.setMatrixAt(i, p.place);
    if (cap.key) look.setY(i, p.sunk);
  }
  mesh.instanceMatrix.needsUpdate = true;
  look.needsUpdate = true;
}

interface Ruins {
  batches: Batch[];
  /** Null until every cap a thread could hold on to is in place. */
  web: { ties: Tie[]; places: Map<string, Matrix4> } | null;
}
const EMPTY: Ruins = { batches: [], web: null };

const tieUp = ({ batches }: Ruins): Ruins => {
  const places = new Map<string, Matrix4>();
  for (const { pieces } of batches) for (const p of pieces) if (p.cap.id) places.set(p.cap.id, p.place);
  return { batches, web: { places, ties: TIES.filter((t) => places.has(t.from[0]) && (!t.to || places.has(t.to[0]))) } };
};

interface KeycapsProps extends SceneProps {
  /** Called when the first cap, the one the hero stands on, is in the scene. */
  onGrounded: () => void;
  onFailed: () => void;
}

export function Keycaps({ world, onGrounded, onFailed }: KeycapsProps) {
  const [{ batches, web }, setRuins] = useState(EMPTY);

  useEffect(() => {
    const clear = quarry(world.tier, {
      onBatch: (batch) => setRuins((r) => ({ ...r, batches: [...r.batches, batch] })),
      onDone: () => setRuins(tieUp),
      onFailed,
    });
    return () => {
      clear();
      setRuins(EMPTY);
    };
  }, [world, onFailed]);

  const grounded = batches.length > 0;
  useEffect(() => {
    if (grounded) onGrounded();
  }, [grounded, onGrounded]);

  useFrame(({ size }) => {
    for (const batch of batches) animate(batch, world, size.width < size.height);
  });

  return (
    <>
      {batches.map(({ mesh }) => <primitive key={mesh.uuid} object={mesh} />)}
      {web && <Threads world={world} ties={web.ties} places={web.places} />}
      {batches.flatMap(({ pieces }) => pieces.map(({ cap, place }) => {
        const shape = SHAPES[cap.shape];
        return cap.key && shape.kind === "cap" ? <Dust key={cap.key} world={world} name={cap.key} shape={shape} place={place} /> : null;
      }))}
    </>
  );
}
