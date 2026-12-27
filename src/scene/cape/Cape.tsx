import { useFrame, useThree } from "@react-three/fiber";
import { use, useEffect, useMemo } from "react";
import {
  type Camera,
  type CanvasTexture,
  Group,
  InstancedBufferAttribute,
  InstancedBufferGeometry,
  MathUtils,
  Mesh,
  PlaneGeometry,
  Vector3,
} from "three";
import type { BodyProps, HeroBody, Tier, World } from "../world";
import { createFabric, createShadowFabric, createUniforms, MAX_CAPSULES } from "./fabric";
import { CapeSim, type SimEnv } from "./sim";
import { BAND_LAYOUT, bandFor, CUT, loadTextile } from "./textile";

const DETAIL = {
  full: { nx: 34, ny: 38, substeps: 6, across: 220, down: 170, threads: 2600, joints: 32 },
  lite: { nx: 26, ny: 28, substeps: 6, across: 104, down: 84, threads: 800, joints: 16 },
} as const;

/** How the top edge sits: past the shoulders, behind the neck, in shallow pleats. Metres. */
const COLLAR = { width: 0.4, back: 0.075, rise: 0.045, pleat: 0.017 };

/** World wind is about scrolling. The opening shot and the flight between scenes add their own breeze. */
const BREEZE_AT_ACT = [0.62, 0.42, 0, 0.42, 0.5];
/** Weave 0.25..1 to the working edge. All project bands are done by the work act, the hem by the last one. */
const EDGE_AT_WEAVE = [0.76, 0.83, 0.91, 0.97, 1.1];

const sample = (stops: readonly number[], t: number) => {
  const i = Math.min(Math.max(Math.floor(t), 0), stops.length - 2);
  return MathUtils.lerp(stops[i], stops[i + 1], MathUtils.clamp(t - i, 0, 1));
};

function threadGeometry(tier: Tier) {
  const { threads, joints } = DETAIL[tier];
  const plane = new PlaneGeometry(2, 1, 1, joints);
  plane.translate(0, 0.5, 0);
  const geometry = new InstancedBufferGeometry();
  geometry.index = plane.index;
  geometry.setAttribute("position", plane.getAttribute("position"));
  geometry.setAttribute("normal", plane.getAttribute("normal"));
  const data = new Float32Array(threads * 3);
  for (let i = 0; i < threads; i++) {
    const u = (i + 0.5) / threads;
    const seed = MathUtils.seededRandom(i + 11);
    /* Long and short stretches flow into each other, so the fringe ends in soft waves. */
    const wave = 0.5 + 0.3 * Math.sin(u * 13 + 0.6) + 0.2 * Math.sin(u * 31 + 2);
    data.set([u, seed, 0.8 + 0.3 * wave - 0.32 * MathUtils.seededRandom(i * 7 + 3) ** 2], i * 3);
  }
  geometry.setAttribute("aThread", new InstancedBufferAttribute(data, 3));
  geometry.instanceCount = threads;
  return geometry;
}

class Rig {
  readonly group = new Group();
  private readonly sim: CapeSim;
  private readonly uniforms;
  private readonly env: SimEnv = {
    time: 0,
    wind: [0, 0, 0],
    gust: 0,
    spread: 0,
    axis: [1, 0],
    back: [0, 0, 1],
    wovenRow: 0,
    push: { p: [0, 1, 0.4], v: [0, 0, 0], radius: 0.34 },
    capsules: [],
    origin: [0, 0, 0],
  };
  private readonly ray = new Vector3();
  private readonly hand = new Vector3();
  private readonly spine = new Vector3();
  private readonly back = new Vector3();
  private breeze = -1;
  private cuts = 0;
  private readonly release: (() => void)[] = [];

  constructor(
    private readonly world: World,
    private readonly body: HeroBody,
    textile: CanvasTexture,
  ) {
    const { tier } = world;
    const { nx, ny, substeps, across, down } = DETAIL[tier];
    this.sim = new CapeSim({ nx, ny, substeps, ...CUT });
    this.uniforms = createUniforms(this.sim, textile, BAND_LAYOUT.count);

    const cape = new Mesh(
      new PlaneGeometry(1, 1, across, down),
      createFabric({ kind: "cape", tier, uniforms: this.uniforms }),
    );
    cape.castShadow = true;
    cape.customDepthMaterial = createShadowFabric(this.uniforms);
    const threads = new Mesh(threadGeometry(tier), createFabric({ kind: "threads", tier, uniforms: this.uniforms }));
    threads.renderOrder = 1;
    for (const mesh of [cape, threads]) {
      mesh.frustumCulled = false;
      this.group.add(mesh);
      this.release.push(() => {
        mesh.geometry.dispose();
        mesh.material.dispose();
        mesh.customDepthMaterial?.dispose();
      });
    }
    this.release.push(() => {
      this.uniforms.uCloth.value.dispose();
      textile.dispose();
    });
  }

  dispose() {
    for (const free of this.release) free();
  }

  /** Gathers the top edge in soft pleats from shoulder to shoulder, around the back of the neck. */
  private pin() {
    const { shoulderL: l, shoulderR: r } = this.body;
    const { nx } = this.sim.o;
    const dx = r[0] - l[0];
    const dz = r[2] - l[2];
    const span = Math.hypot(dx, dz) || 1;
    const reach = Math.max(COLLAR.width / span, 1);
    this.env.axis[0] = dx / span;
    this.env.axis[1] = dz / span;
    const [torso] = this.body.capsules;
    this.spine.fromArray(torso.b).sub(this.back.fromArray(torso.a));
    this.back.set(dx, r[1] - l[1], dz).cross(this.spine).normalize().toArray(this.env.back);
    for (let i = 0; i < nx; i++) {
      const side = (i / (nx - 1)) * 2 - 1;
      const arch = Math.cos((Math.PI / 2) * side);
      /* Flat across the spine so the code there can be read, gathered towards the shoulders. */
      const u = 0.5 + (0.5 * reach * Math.sin(1.5 * side)) / Math.sin(1.5);
      const pleat = COLLAR.pleat * MathUtils.smoothstep(Math.abs(side), 0.35, 0.85) * Math.cos(side * Math.PI * 6);
      const back = COLLAR.back * Math.sqrt(Math.max(arch, 0)) + 0.035 + pleat;
      this.sim.pins[i * 3] = l[0] + dx * u - (dz / span) * back;
      this.sim.pins[i * 3 + 1] = l[1] + (r[1] - l[1]) * u + COLLAR.rise * arch - 0.02 * side * side;
      this.sim.pins[i * 3 + 2] = l[2] + dz * u + (dx / span) * back;
    }
  }

  private feelPointer(camera: Camera, dt: number) {
    const { push } = this.env;
    this.ray.set(this.world.pointer.x, this.world.pointer.y, 0.5).unproject(camera).sub(camera.position).normalize();
    const { at } = this.world.saga.hero;
    const reach = (at[2] + 0.35 - camera.position.z) / this.ray.z;
    if (!Number.isFinite(reach) || reach <= 0) return;
    this.hand.copy(camera.position).addScaledVector(this.ray, reach);
    this.hand.x -= at[0];
    this.hand.y -= at[1];
    this.hand.z -= at[2];
    const rate = dt > 0 ? 1.6 / dt : 0;
    push.v[0] = MathUtils.clamp((this.hand.x - push.p[0]) * rate, -7, 7);
    push.v[1] = MathUtils.clamp((this.hand.y - push.p[1]) * rate, -7, 7);
    push.v[2] = -0.25 * Math.hypot(push.v[0], push.v[1]);
    this.hand.toArray(push.p);
  }

  update(camera: Camera, pixelsHigh: number) {
    const { world, body, env, sim, uniforms } = this;
    const { dt } = world;
    const target = Math.max(world.wind, sample(BREEZE_AT_ACT, world.act));
    /* Cloth dragged along when the page jumps ends up round his neck, so it starts again. */
    const jumped = world.cuts !== this.cuts;
    this.cuts = world.cuts;
    /* The body can hand over a broken pose for a frame; start the cloth again instead of keeping it. */
    const first = jumped || this.breeze < 0 || !Number.isFinite(sim.pos[sim.pos.length - 1]);
    this.breeze = first ? target : MathUtils.damp(this.breeze, target, 1.8, dt);
    const air = MathUtils.clamp((this.breeze - 0.16) / 0.84, 0, 1);
    const lull = 0.82 + 0.18 * Math.sin(world.time * 0.43) * Math.sin(world.time * 0.29 + 1.1);
    env.time = world.time;
    env.wind[0] = -7.8 * air * lull;
    env.wind[1] = 0.8 * air;
    env.wind[2] = 0.35 + 5.2 * air * lull;
    env.gust = 0.03 + 0.6 * air;
    env.spread = MathUtils.lerp(5.5, 6.5, air);
    // In flight the air comes at him from above his head, which is where he is going.
    const { at, turn, air: aloft } = world.saga.hero;
    const rush = 9 * aloft * Math.min(1.4 * (1 - Math.cos(turn[0])), 1);
    env.wind[0] += rush * Math.sin(turn[0]) * Math.sin(turn[1]);
    env.wind[1] -= rush * Math.cos(turn[0]);
    env.wind[2] += rush * Math.sin(turn[0]) * Math.cos(turn[1]);
    env.origin = at;
    env.capsules = body.capsules;

    const edge = sample(EDGE_AT_WEAVE, ((world.weave - 0.25) / 0.75) * (EDGE_AT_WEAVE.length - 1));
    env.wovenRow = Math.ceil(edge * (sim.o.ny - 1));
    uniforms.uWoven.value = edge;
    uniforms.uTime.value = world.time;
    uniforms.uFlutter.value = air;
    uniforms.uStir.value = world.bout.stir > 0.003 ? world.bout.stir : 0;
    uniforms.uPixel.value = 2 / (camera.projectionMatrix.elements[5] * pixelsHigh);

    this.feelPointer(camera, dt);
    this.pin();
    if (first) {
      sim.reset();
      env.time = world.time - 1.5;
      for (let i = 0; i < 90; i++) {
        sim.advance(1 / 60, env);
        env.time += 1 / 60;
      }
    }
    sim.advance(dt, env);
    uniforms.uCloth.value.needsUpdate = true;

    const focus = bandFor(world.focus);
    const glow = uniforms.uGlow.value;
    for (let i = 0; i < glow.length; i++) glow[i] = MathUtils.damp(glow[i], i === focus ? 1 : 0, 5, dt);
    uniforms.uQuiet.value = MathUtils.damp(uniforms.uQuiet.value, focus < 0 ? 0 : 1, 5, dt);

    const count = Math.min(body.capsules.length, MAX_CAPSULES);
    uniforms.uCaps.value = count;
    for (let i = 0; i < count; i++) {
      const { a, b, r } = body.capsules[i];
      uniforms.uCapA.value[i].set(a[0] + at[0], a[1] + at[1], a[2] + at[2], r);
      uniforms.uCapB.value[i].set(b[0] + at[0], b[1] + at[1], b[2] + at[2], r);
    }
  }
}

export function Cape({ world, body }: BodyProps) {
  const gl = useThree((s) => s.gl);
  const full = world.tier === "full";
  const textile = use(loadTextile(world.tier, Math.min(gl.capabilities.getMaxAnisotropy(), full ? 12 : 4)));
  const rig = useMemo(() => new Rig(world, body, textile), [world, body, textile]);
  useEffect(() => () => rig.dispose(), [rig]);
  useFrame(({ camera, size, viewport }) => rig.update(camera, size.height * viewport.dpr));

  return <primitive object={rig.group} />;
}
