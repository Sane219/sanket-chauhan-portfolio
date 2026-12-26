import { useMemo } from "react";
import { DataTexture, Group, LinearFilter, LinearMipmapLinearFilter, type Object3D, PerspectiveCamera, RepeatWrapping, SRGBColorSpace, type Texture, TextureLoader, Vector2 } from "three";
import { HITS } from "../saga";
import { type CreateRig, RigMount } from "../sky/rig";
import type { BodyProps, HeroBody } from "../world";
import { BURSTS, DOOMED } from "./bursts";
import { createPuffs } from "./puffs";
import { createShards, doomedKey, driftingChips, heapOf } from "./shards";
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

const createFx = (body: HeroBody): CreateRig => (gl, tier) => {
  const full = tier === "full";
  const tones = createTones();
  let rehearse = Infinity;
  const textures = loadTextures(() => (rehearse = REHEARSAL));
  const look = { uSide: textures.slots.uSide, uBody: textures.slots.uBody };
  const rock = { uRock: textures.slots.uRock, uRockRelief: textures.slots.uRockRelief };

  const blows = BURSTS.map((burst, i) => ({
    burst,
    puffs: createPuffs(burst, HITS[i].at, HITS[i].kind === "stone", tier, tones.uniforms, look),
    shards: createShards(heapOf(burst.chips, tier), "thrown", tones.uniforms, rock),
    ring: burst.ring ? createRing(burst.ring, HITS[i].at, tones.uniforms) : null,
  }));
  const key = createShards(doomedKey(), "cap", tones.uniforms, rock);
  const chips = createShards(heapOf(driftingChips(60), tier), "drift", tones.uniforms, rock);
  const specks = createSpecks(full ? 170 : 60, tones.uniforms);
  const wake = createWake(tones.uniforms);
  const thread = createThread(tones.uniforms);

  const parts = [...blows.flatMap((b) => [b.puffs, b.shards, ...(b.ring ? [b.ring] : [])]), key, chips, specks, wake, thread];
  const meshes: Object3D[] = parts.map((p) => p.mesh);
  const object = new Group().add(...meshes);
  const screen = new Vector2();

  return {
    object,
    update(world, camera) {
      const { act, saga } = world;
      const calm = 1 - Math.min(Math.abs(act - Math.round(act)) / 0.12, 1);
      const busy = 1 - calm;
      let live = busy > 0 || saga.thread.loose > 0.002;

      blows.forEach(({ burst, puffs, shards, ring }, i) => {
        const since = saga.since[i];
        const on = since < burst.life;
        live ||= on;
        puffs.mesh.visible = shards.mesh.visible = on;
        if (ring) ring.mesh.visible = on;
        if (!on) return;
        puffs.update(since);
        shards.uniforms.uSince.value = since;
        shards.uniforms.uHeat.value = burst.fire * 3 * Math.exp(-since * 1.8);
        ring?.update(since);
      });

      const burst = saga.since[2];
      const whole = burst === Infinity && act > DOOMED.from;
      key.mesh.visible = whole || burst < BURSTS[2].life;
      key.uniforms.uSince.value = whole ? -1 : burst;
      key.uniforms.uHold.value = 1;
      // It drifts up out of the clouds before he gets there.
      key.uniforms.uRise.value = whole ? 26 * (1 - ramp(DOOMED.from, DOOMED.from + 0.2, act)) + 0.12 * Math.sin(world.time * 0.5) : 0;

      chips.mesh.visible = specks.mesh.visible = busy > 0;
      chips.uniforms.uShow.value = busy;
      if (camera instanceof PerspectiveCamera) specks.update(busy, gl.getDrawingBufferSize(screen).y * 0.5 * camera.projectionMatrix.elements[5]);
      wake.update(world);
      thread.update(world, body);

      if (rehearse > 0) {
        // Every part is drawn once with nothing to show, which compiles its shader and sends its data.
        for (const mesh of meshes) mesh.visible = true;
        for (const { puffs, shards, ring } of blows) {
          puffs.update(-1);
          ring?.update(-1);
          shards.uniforms.uSince.value = -1;
        }
        if (!whole) {
          key.uniforms.uSince.value = -1;
          key.uniforms.uHold.value = 0;
        }
        rehearse--;
      }
      if (live || rehearse > 0) tones.update(world);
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
