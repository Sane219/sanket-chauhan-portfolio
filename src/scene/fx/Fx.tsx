import { useMemo } from "react";
import { DataTexture, Group, HalfFloatType, LinearFilter, LinearMipmapLinearFilter, type Object3D, PerspectiveCamera, RepeatWrapping, SRGBColorSpace, type Texture, TextureLoader, Vector2, Vector3, WebGLRenderTarget } from "three";
import { HITS } from "../saga";
import { type CreateRig, RigMount } from "../sky/rig";
import type { BodyProps, HeroBody } from "../world";
import { BURSTS, CLASH, DOOMED } from "./bursts";
import { createMist } from "./mist";
import { createPuffs } from "./puffs";
import { createShards, doomedKey, driftingChips, heapOf } from "./shards";
import { CLASHES, createClashSparks, createWishes } from "./sparks";
import { createThread } from "./thread";
import { createTones } from "./tones";
import { createRing, createSpecks, createWake } from "./veils";

/** What stands in for a texture until it loads, or for good if it fails. */
const FILES = {
  uSide: { file: "fx/puff-side.webp", flat: [150, 150, 150], tile: false, color: false },
  uBody: { file: "fx/puff-body.webp", flat: [150, 0, 150], tile: false, color: false },
  uRock: { file: "boulder.webp", flat: [157, 145, 129], tile: true, color: true },
  uRockRelief: { file: "boulder-relief.webp", flat: [128, 128, 255], tile: true, color: false },
} as const;
type Name = keyof typeof FILES;

function loadTextures(onSettled: () => void) {
  const loader = new TextureLoader().setPath(`${import.meta.env.BASE_URL}textures/`);
  let closed = false;
  const slots = {} as Record<Name, { value: Texture }>;
  const loads = (Object.keys(FILES) as Name[]).map(async (name) => {
    const { file, flat, tile, color } = FILES[name];
    const blank: Texture = new DataTexture(Uint8Array.of(...flat, 255), 1, 1);
    blank.needsUpdate = true;
    const slot = (slots[name] = { value: blank });
    try {
      const texture = await loader.loadAsync(file);
      if (closed) return texture.dispose();
      if (tile) texture.wrapS = texture.wrapT = RepeatWrapping;
      if (color) texture.colorSpace = SRGBColorSpace;
      // Mipmaps would mix neighbouring frames of the dust.
      texture.minFilter = tile ? LinearMipmapLinearFilter : LinearFilter;
      texture.generateMipmaps = tile;
      texture.anisotropy = tile ? 4 : 1;
      slot.value.dispose();
      slot.value = texture;
    } catch {
      console.warn(`${file} did not load; the fight goes on without it`);
    }
  });
  void Promise.all(loads).then(() => closed || onSettled());
  return {
    slots,
    dispose() {
      closed = true;
      for (const { value } of Object.values(slots)) value.dispose();
    },
  };
}

const ramp = (a: number, b: number, x: number) => {
  const t = Math.min(Math.max((x - a) / (b - a), 0), 1);
  return t * t * (3 - 2 * t);
};

/** Frames everything is drawn unseen after the textures arrive, so no shader or upload waits for a blow. */
const REHEARSAL = 3;

const createFx = (body: HeroBody): CreateRig => (gl, tier, scene) => {
  const full = tier === "full";
  const tones = createTones();
  let rehearse = Infinity;
  const textures = loadTextures(() => (rehearse = REHEARSAL));
  const look = { uSide: textures.slots.uSide, uBody: textures.slots.uBody };
  const rock = { uRock: textures.slots.uRock, uRockRelief: textures.slots.uRockRelief };

  const blows = BURSTS.map((burst, i) => ({
    burst,
    puffs: createPuffs(burst, HITS[i].at, HITS[i].kind === "stone" ? "FLOOR" : null, tier, tones.uniforms, look),
    shards: createShards(heapOf(burst.chips, tier), "thrown", tones.uniforms, rock),
    ring: burst.ring ? createRing(burst.ring, HITS[i].at, tones.uniforms) : null,
    /** Seconds since it landed, a frame ago. */
    last: Infinity,
    /** The page jumped away from it, so what is left in the air is dropped. */
    stale: false,
  }));
  const key = createShards(doomedKey(), "cap", tones.uniforms, rock);
  const chips = createShards(heapOf(driftingChips(60), tier), "drift", tones.uniforms, rock);
  const specks = createSpecks(full ? 170 : 60, tones.uniforms);
  const wake = createWake(tones.uniforms);
  const thread = createThread(tones.uniforms, tier);
  const mist = createMist(tier, tones.uniforms, look);
  const wishes = createWishes();
  const sparks = createClashSparks(full ? 26 : 12);
  const clashes = Array.from({ length: CLASHES }, () => {
    const shards = createShards(heapOf(CLASH.chips, tier), "thrown", tones.uniforms, rock);
    shards.uniforms.uGone.value = 0.7;
    return { puffs: createPuffs(CLASH, [0, 0, 0], "CLASH", tier, tones.uniforms, look), shards, last: Infinity, stale: false };
  });
  const spot = new Vector3();
  let cuts = 0;

  const parts = [...blows.flatMap((b) => [b.puffs, b.shards, ...(b.ring ? [b.ring] : [])]), key, chips, specks, wake, thread, mist, wishes, sparks, ...clashes.flatMap((c) => [c.puffs, c.shards])];
  const meshes: Object3D[] = parts.map((p) => p.mesh);
  const object = new Group().add(...meshes);
  const screen = new Vector2();

  return {
    object,
    update(world, camera) {
      const { act, saga } = world;
      const calm = 1 - Math.min(Math.abs(act - Math.round(act)) / 0.12, 1);
      const busy = 1 - calm;

      const jumped = world.cuts !== cuts;
      cuts = world.cuts;
      blows.forEach((blow, i) => {
        const { burst, puffs, shards, ring } = blow;
        const since = saga.since[i];
        blow.stale = (blow.stale || jumped) && since >= blow.last;
        blow.last = since;
        const on = since < burst.life && !blow.stale;
        puffs.mesh.visible = shards.mesh.visible = on;
        if (ring) ring.mesh.visible = on;
        if (!on) return;
        puffs.update(since);
        shards.uniforms.uSince.value = since;
        shards.uniforms.uHeat.value = burst.fire * 3 * Math.exp(-since * 1.8);
        ring?.update(since);
      });

      sparks.mesh.visible = false;
      world.bout.clashes.forEach(({ at, power, since }, i) => {
        const clash = clashes[i];
        const { puffs, shards } = clash;
        clash.stale = (clash.stale || jumped) && since >= clash.last;
        const on = since < CLASH.life && !clash.stale;
        puffs.mesh.visible = shards.mesh.visible = on;
        sparks.mesh.visible ||= on;
        sparks.ages[i] = on ? since : -1;
        if (on) {
          // A blow on the far giant has to be larger to be seen. Measured once, or it would swell as the camera moves.
          if (since < clash.last) {
            const far = camera.position.distanceTo(spot.fromArray(at));
            sparks.places[i].set(at[0], at[1], at[2], (0.3 + 0.6 * power) * Math.min(Math.max(far / 9, 0.6), 4.5));
            puffs.from.copy(sparks.places[i]);
            shards.uniforms.uFrom.value.copy(sparks.places[i]);
          }
          puffs.update(since);
          shards.uniforms.uSince.value = since;
        }
        clash.last = since;
      });
      wishes.update(world, body);
      mist.update(world);

      const burst = saga.since[2];
      const whole = burst === Infinity && act > DOOMED.from;
      key.mesh.visible = whole || burst < BURSTS[2].life;
      key.uniforms.uSince.value = whole ? -1 : burst;
      key.uniforms.uHold.value = 1;
      // It drifts up out of the clouds before he gets there.
      key.uniforms.uRise.value = whole ? 26 * (1 - ramp(DOOMED.from, DOOMED.from + 0.2, act)) + 0.12 * Math.sin(world.time * 0.5) : 0;

      chips.mesh.visible = specks.mesh.visible = busy > 0;
      chips.uniforms.uShow.value = busy;
      if (camera instanceof PerspectiveCamera) {
        const pixels = gl.getDrawingBufferSize(screen).y * 0.5 * camera.projectionMatrix.elements[5];
        specks.update(busy, pixels);
        wishes.uniforms.uPixel.value = sparks.uniforms.uPixel.value = 1 / pixels;
      }
      wake.update(world);
      thread.update(world, body);

      if (rehearse === REHEARSAL) {
        // Things that first appear in mid-fight, such as the signal in the night sky, would stop it to compile.
        const before = gl.getRenderTarget();
        // The full tier draws into a buffer without tone mapping, which is a different program.
        const buffer = full ? new WebGLRenderTarget(1, 1, { type: HalfFloatType }) : null;
        gl.setRenderTarget(buffer);
        void gl.compileAsync(scene, camera).then(() => buffer?.dispose());
        gl.setRenderTarget(before);
      }
      if (rehearse > 0) {
        // Every part is drawn once with nothing to show, which compiles its shader and sends its data.
        for (const mesh of meshes) mesh.visible = true;
        for (const { puffs, shards, ring } of blows) {
          puffs.update(-1);
          ring?.update(-1);
          shards.uniforms.uSince.value = -1;
        }
        for (const { puffs, shards } of clashes) {
          puffs.update(-1);
          shards.uniforms.uSince.value = -1;
        }
        sparks.ages.fill(-1);
        if (!whole) {
          key.uniforms.uSince.value = -1;
          key.uniforms.uHold.value = 0;
        }
        rehearse--;
      }
      tones.update(world);
    },
    dispose() {
      for (const part of parts) part.dispose();
      textures.dispose();
    },
  };
};

/** Everything a blow leaves in the air, and the gold thread. Reads `world.saga`. */
export function Fx({ world, body }: BodyProps) {
  const create = useMemo(() => createFx(body), [body]);
  return <RigMount world={world} create={create} />;
}
