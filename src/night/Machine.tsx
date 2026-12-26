import { Canvas, useFrame, useLoader, useThree } from "@react-three/fiber";
import { useEffect, useMemo, useRef } from "react";
import {
  AdditiveBlending, AgXToneMapping, BackSide, BoxGeometry, BufferAttribute, BufferGeometry, Color, DirectionalLight, FogExp2, MathUtils, Matrix4, Mesh, Object3D,
  HalfFloatType, LinearMipmapLinearFilter, MeshBasicMaterial, OrthographicCamera, PCFShadowMap, PMREMGenerator, PerspectiveCamera, PlaneGeometry, PointLight, Points, SpotLight, Quaternion, RepeatWrapping, Scene,
  ShaderMaterial, SphereGeometry, TextureLoader, Vector3, WebGLRenderTarget, type WebGLRenderer,
} from "three";
import { MeshoptDecoder } from "three/examples/jsm/libs/meshopt_decoder.module.js";
import { GLTFLoader } from "three/examples/jsm/loaders/GLTFLoader.js";
import { Governor } from "@/scene/governor";
import { buildMachine } from "./build";
import { createPose, DIE, DIE_TOP, frameStart, sampleJourney, startPose, up } from "./journey";
import layout from "./layout.json";
import { Lens, type Focus } from "./Lens";
import { createUniforms } from "./materials";
import { OPENING } from "./opening";
import { ROOMS, type Letter, type NightWorld, type Room } from "./world";

const BASE = import.meta.env.BASE_URL;

/** Soft boxes round a dark room. Metal is only as good as what it reflects. */
function createStudio(gl: WebGLRenderer) {
  const scene = new Scene();
  const parts: { dispose: () => void }[] = [];
  const box = new BoxGeometry();
  const panel = (at: [number, number, number], size: [number, number, number], color: string, power: number) => {
    const paint = new MeshBasicMaterial({ color: new Color(color).multiplyScalar(power) });
    const mesh = new Mesh(box, paint);
    mesh.position.set(...at);
    mesh.scale.set(...size);
    mesh.lookAt(0, 0, 0);
    parts.push(paint);
    scene.add(mesh);
  };
  const dome = new SphereGeometry(30);
  const dark = new MeshBasicMaterial({ color: "#04060a", side: BackSide });
  scene.add(new Mesh(dome, dark));
  parts.push(box, dome, dark);
  panel([-11, 9, -6], [1.4, 12, 0.1], "#cfe4f7", 9);
  panel([-13, 4, 6], [3, 5, 0.1], "#7fa9c9", 3);
  panel([12, 7, 3], [4, 5, 0.1], "#ffbd7d", 6);
  panel([10, 2, -10], [1, 8, 0.1], "#ff8f3d", 4);
  panel([0, 15, 0], [14, 1.6, 0.1], "#e8f0f8", 5);
  panel([3, 13, 8], [10, 0.7, 0.1], "#c8d6e2", 5);
  panel([0, 1.5, 16], [16, 0.8, 0.1], "#54687a", 1.6);
  const maker = new PMREMGenerator(gl);
  const target = maker.fromScene(scene, 0.015);
  maker.dispose();
  for (const p of parts) p.dispose();
  return target;
}

/** Dust hanging in the light gives the flight something to pass. */
function createDust(count: number) {
  const shape = new BufferGeometry();
  shape.setAttribute("position", new BufferAttribute(Float32Array.from({ length: count * 3 }, () => Math.random()), 3));
  const paint = new ShaderMaterial({
    uniforms: { uTime: { value: 0 }, uAt: { value: new Vector3() } },
    vertexShader: `uniform float uTime; uniform vec3 uAt; varying float vA;
      void main() {
        vec3 box = vec3(16.0, 9.0, 16.0);
        vec3 p = position * box + vec3(uTime * 0.09, uTime * 0.04 + sin(uTime * 0.3 + position.x * 40.0) * 0.2, uTime * -0.06);
        p = mod(p - uAt, box) - box * 0.5 + uAt;
        vec4 v = viewMatrix * vec4(p, 1.0);
        float far = -v.z;
        vA = smoothstep(0.3, 1.6, far) * smoothstep(9.0, 3.0, far) * step(0.02, p.y);
        gl_PointSize = clamp((9.0 + 14.0 * fract(position.y * 77.0)) / far, 1.0, 9.0);
        gl_Position = projectionMatrix * v;
      }`,
    fragmentShader: `varying float vA; void main() { float d = length(gl_PointCoord - 0.5) * 2.0; gl_FragColor = vec4(vec3(0.75, 0.62, 0.48) * 0.2 * vA * smoothstep(1.0, 0.3, d), 1.0); }`,
    transparent: true, depthWrite: false, blending: AdditiveBlending,
  });
  const points = new Points(shape, paint);
  points.frustumCulled = false;
  return { points, paint, dispose: () => { shape.dispose(); paint.dispose(); } };
}

const UPRIGHT = new Vector3(0, 1, 0);
const AXLE = new Vector3(1, 0, 0);
const ONE = new Vector3(1, 1, 1);
/** How strongly the current lights its surroundings in each room. */
const LAMP_POWER = [3, 34, 26, 10, 8];
/** The load runs the whole length of a memory stick. */
const STICK = new Vector3(1, 1, 0.09);

function Rig({ world, focus }: { world: NightWorld; focus: Focus }) {
  const gl = useThree((s) => s.gl);
  const scene = useThree((s) => s.scene);
  const setDpr = useThree((s) => s.setDpr);
  const size = useThree((s) => s.size);
  const governor = useMemo(() => new Governor(), []);
  useEffect(() => governor.reset(), [governor, size]);
  const gltf = useLoader(GLTFLoader, `${BASE}models/machine.glb`, (loader) => loader.setMeshoptDecoder(MeshoptDecoder));
  const [wear, board, supply] = useLoader(TextureLoader, [`${BASE}textures/wear.webp`, `${BASE}textures/floor-board.webp`, `${BASE}textures/floor-supply.webp`]);
  const uniforms = useMemo(() => {
    wear.wrapS = wear.wrapT = RepeatWrapping;
    wear.anisotropy = 8;
    return createUniforms(wear);
  }, [wear]);
  const built = useMemo(() => buildMachine(gltf.scene, { board, supply }, uniforms, world.tier), [gltf, board, supply, uniforms, world.tier]);
  /** A picture of the die from above, laid on the bare chip, so the dive has something to dive into. */
  const chip = useMemo(() => {
    const target = new WebGLRenderTarget(2048, Math.round((2048 * DIE.d) / DIE.w), { type: HalfFloatType, generateMipmaps: true, minFilter: LinearMipmapLinearFilter, samples: 4 });
    target.texture.anisotropy = 8;
    const shape = new PlaneGeometry(DIE.w, DIE.d).rotateX(-Math.PI / 2);
    const paint = new MeshBasicMaterial({ map: target.texture, fog: false });
    const mesh = new Mesh(shape, paint);
    mesh.position.copy(up(layout.cpu[0], layout.cpu[1], DIE_TOP));
    return { target, mesh, paint, dispose: () => { target.dispose(); shape.dispose(); paint.dispose(); } };
  }, []);
  const dust = useMemo(() => createDust(world.tier === "full" ? 420 : 140), [world.tier]);
  const sun = useRef<DirectionalLight>(null);
  const rim = useRef<DirectionalLight>(null);
  const lamp = useRef<PointLight>(null);
  const torch = useRef<PointLight>(null);
  const work = useRef<SpotLight>(null);

  useEffect(() => () => built.dispose(), [built]);
  useEffect(() => () => dust.dispose(), [dust]);
  useEffect(() => () => chip.dispose(), [chip]);
  useEffect(() => {
    const studio = createStudio(gl);
    scene.environment = studio.texture;
    scene.environmentIntensity = 1.05;
    scene.background = new Color("#04060a");
    scene.fog = new FogExp2("#04060a", 0.02);
    return () => {
      scene.environment = scene.fog = scene.background = null;
      studio.dispose();
    };
  }, [gl, scene]);

  const s = useMemo(
    () => ({ p: 0, last: 0, boot: 0, clock: OPENING, lit: 0, name: null as Letter[] | null, wide: 0, tall: 0, project: 0, pose: createPose(), lean: { x: 0, y: 0 }, shift: 0, lift: 0, hot: new Vector3(), m: new Matrix4(), q: new Quaternion(), spin: new Quaternion(), v: new Vector3(), sticks: [0, 0, 0, 0], link: 0, place: "machine", ready: false, drawn: false, frames: 0, room: null as Room | null }),
    [],
  );

  useFrame((state, delta) => {
    const dt = Math.min(delta, 0.05);
    const time = state.clock.elapsedTime;
    const camera = state.camera as PerspectiveCamera;
    if (!s.ready) {
      s.ready = true;
      s.p = s.last = world.target;
      s.boot = world.moving ? 0 : 1;
      s.clock = world.moving && s.p < 0.02 ? 0 : OPENING;
    }
    // Slow frames while everything is still landing say nothing about the GPU.
    const scale = s.boot === 1 ? governor.push(delta) : null;
    if (scale) setDpr(Math.max(Math.min(devicePixelRatio, world.tier === "full" ? 1.5 : 1.25) * scale, 0.75));
    s.boot = Math.min(s.boot + dt / 2.6, 1);
    if (world.moving) {
      // A jump across the menu still flies the whole way, faster the further it goes.
      const step = MathUtils.damp(s.p, world.target, 5.5, dt) - s.p;
      const most = (0.42 + 0.7 * Math.abs(world.target - s.p)) * dt;
      s.p += MathUtils.clamp(step, -most, most);
    } else s.p = world.target;
    const speed = Math.abs(s.p - s.last) / Math.max(dt, 1e-3);
    s.last = s.p;
    s.project = world.moving ? MathUtils.damp(s.project, world.project, 3.2, dt) : world.project;
    const { width, height } = state.size;
    const start = startPose(width, height);
    if (s.wide !== width || s.tall !== height || s.name !== world.name) {
      Object.assign(s, { wide: width, tall: height, name: world.name });
      frameStart(start);
      // It comes from above and in front, higher than the lamp you can see.
      work.current?.position.copy(start.lamp);
      built.opening.setName(world.name, width, height);
    }
    // Leaving early hurries the opening along, and it is always over before the camera reaches the coil.
    if (s.frames > 6) s.clock = Math.min(Math.max(s.clock + dt * (world.target > 0.02 ? 5 : 1), (s.p / 0.16) * OPENING), OPENING);
    const beat = built.opening.play(s.clock, world.moving ? time : 4);
    /** 1 in the first room, 0 once the flight is under way. */
    const dusk = 1 - MathUtils.smoothstep(s.p, 0.22, 0.6);
    built.opening.group.visible = s.frames < 4 || s.p < 0.95;
    const pose = sampleJourney(s.p, s.project, s.pose);
    const resting = 1 - MathUtils.clamp(Math.abs(s.p - Math.round(s.p)) * 7, 0, 1);

    const near = Math.round(s.p);
    const away = Math.abs(s.p - near);
    // Leaves later than it arrives, so a camera that hovers at the edge does not flicker the panels.
    const here = away < (s.room === ROOMS[near] ? 0.07 : 0.035) && Math.abs(world.target - near) < 0.5 ? ROOMS[near] : null;
    if (here !== s.room) world.arrive((s.room = here));

    const { machine, die, gate } = built.places;
    // Not on the very first frame: the shadow maps and the studio are not there yet.
    if (!s.drawn && s.frames === 3 && sun.current) {
      s.drawn = true;
      machine.visible = gate.visible = chip.mesh.visible = false;
      die.visible = true;
      uniforms.uReach.value = 9;
      uniforms.uPower.value = 1;
      uniforms.uHot.value.set(-12, 1, -5);
      uniforms.uHotSize.value = 3.4;
      sun.current.position.set(-9, 15, -7);
      sun.current.target.position.set(0, 0, 0);
      sun.current.target.updateMatrixWorld();
      sun.current.intensity = 2.6;
      scene.environmentIntensity = 1.05;
      const half = (20 * DIE.d) / DIE.w;
      const above = new OrthographicCamera(-20, 20, half, -half, 1, 60);
      above.position.set(0, 40, 0);
      above.up.set(0, 0, -1);
      above.lookAt(0, 0, 0);
      above.updateMatrixWorld();
      gl.setRenderTarget(chip.target);
      gl.render(scene, above);
      gl.setRenderTarget(null);
    }
    // The first frames are hidden by the shutters. Drawing every scene then saves a hitch at each change of scale.
    const warming = s.frames++ < 4;
    machine.visible = warming || pose.place === "machine";
    die.visible = warming || pose.place === "die";
    gate.visible = warming || pose.place === "gate";

    // Camera: the path, plus a hand that breathes and follows the pointer a little.
    const ease = 1 - Math.exp(-4 * dt);
    s.lean.x += ((world.moving ? state.pointer.x : 0) - s.lean.x) * ease;
    s.lean.y += ((world.moving ? state.pointer.y : 0) - s.lean.y) * ease;
    const reach = pose.at.distanceTo(pose.look);
    camera.position.copy(pose.at);
    camera.up.copy(UPRIGHT);
    camera.lookAt(pose.look);
    if (world.moving) {
      const sway = reach * 0.03;
      camera.translateX((s.lean.x * 1.1 + Math.sin(time * 0.31) * 0.35) * sway * (0.3 + resting));
      camera.translateY((s.lean.y * 0.7 + Math.sin(time * 0.43) * 0.25) * sway * (0.3 + resting));
      camera.lookAt(pose.look);
    }
    camera.rotateZ(MathUtils.degToRad(pose.roll));
    camera.rotateX(beat.kick);
    camera.translateY(beat.kick * 4);
    camera.fov = pose.fov * (width < height ? MathUtils.lerp(1.28, 1, dusk) : 1);
    camera.near = pose.place === "machine" ? 0.05 : 0.1;
    // Text sits on the left, so at rest the picture slides right without turning the camera.
    s.shift += ((world.beside ? (near ? 0.21 : start.shift) * resting : 0) - s.shift) * ease;
    s.lift += (((near ? (world.beside ? 0 : 0.2) : start.lift) * resting) - s.lift) * ease;
    camera.setViewOffset(width, height, -s.shift * width, s.lift * height, width, height);

    uniforms.uReach.value = world.moving ? -0.8 + s.boot * 0.8 + s.p + 0.12 * s.boot : 9;
    uniforms.uTime.value = world.moving ? time : 4;
    uniforms.uPower.value = Math.min(MathUtils.smoothstep(s.boot, 0.55, 1), s.clock < OPENING ? beat.power : 1) * (1 + world.flare);
    uniforms.uFront.value = s.clock < OPENING ? beat.front : 1e4;

    // What the visitor picked carries the load.
    const { hot } = s;
    const room = near;
    if (pose.place === "die") hot.set(MathUtils.lerp(-12, 12, s.project / 3), 1, world.project % 2 ? 5 : -5);
    else if (room === 0) hot.copy(up(layout.supply[0], layout.supply[1], 2.7));
    else if (room === 1) hot.copy(up(layout.dimms[3 - world.job], 7, 4.4));
    else if (room === 4) hot.copy(up(-11.6, 2.2, 0.9));
    else hot.copy(up(-7.4, layout.phases[world.skill], 0.5));
    if (s.place === pose.place) uniforms.uHot.value.lerp(hot, 1 - Math.exp(-7 * dt));
    else uniforms.uHot.value.copy(hot);
    s.place = pose.place;
    uniforms.uHotSize.value = pose.place === "die" ? 3.4 : room === 0 ? 2.1 : room === 1 ? 1.5 : 1.1;

    const stretch = room === 1 && pose.place === "machine" ? STICK : ONE;
    uniforms.uHotShape.value.lerp(stretch, s.place === pose.place ? 1 - Math.exp(-7 * dt) : 1);
    if (pose.place === "machine") built.shell.turn(uniforms.uTime.value);

    // The plug waits outside the port. Every field that is filled in brings it nearer.
    const link = Math.max(world.link * 0.8, Math.min(world.flare * 6, 1));
    s.link = world.moving ? MathUtils.damp(s.link, link, link > 0.9 ? 16 : 4, dt) : link;
    // It stays well back until the camera has come out past it.
    const out = MathUtils.smoothstep(s.p, 3.83, 3.97);
    built.plug.move(0, s.m.compose(up(-10.85 - MathUtils.lerp(4.4, 2.5 * (1 - s.link), out), layout.ports.ethernet, 0), s.q.setFromAxisAngle(UPRIGHT, -Math.PI / 2), ONE));
    built.plug.touch();

    // Memory: the stick for the open job stands proud of the others.
    const sticks = built.movers.get("memory");
    if (sticks) {
      layout.dimms.forEach((x, i) => {
        const raise = room === 1 && i === 3 - world.job ? 1.9 : 0;
        s.sticks[i] = MathUtils.damp(s.sticks[i], raise, 6, dt);
        const land = MathUtils.smoothstep(s.p + (s.boot - 1) * 0.5, 0.42 + i * 0.07, 0.72 + i * 0.07);
        s.m.compose(up(x, 7, 0.34 + s.sticks[i] + (1 - land) ** 2 * 9), s.q.setFromAxisAngle(UPRIGHT, Math.PI / 2), ONE);
        sticks.move(i, s.m);
      });
      sticks.touch();
    }
    // The cooler and the lid lift away to let the camera into the chip, and are back when it comes out.
    const open = s.p > 3.3 ? 0 : MathUtils.smoothstep(s.p, 2.04, 2.42);
    const lid = s.p > 3.3 ? 0 : MathUtils.smoothstep(s.p, 2.24, 2.52);
    const lift = (part: string, height: number, along: number) => {
      const b = built.movers.get(part);
      if (b) b.group.position.set(along, height, 0);
    };
    for (const part of ["cooler_fins", "fan_frame", "fan_rotor"]) lift(part, open * open * 26, -open * 5);
    lift("cooler_pipes", open * open * 19, -open * 5);
    lift("cpu_lid", lid * lid * 9, lid * lid * 7);
    const fan = built.movers.get("fan_rotor");
    if (fan) {
      s.q.setFromAxisAngle(AXLE, Math.PI / 2);
      s.spin.setFromAxisAngle(UPRIGHT, uniforms.uTime.value * 7);
      fan.move(0, s.m.compose(up(layout.cpu[0], layout.cpu[1] - 3.83, 9.39), s.q.multiply(s.spin), ONE));
      fan.touch();
    }
    chip.paint.color.setScalar(MathUtils.smoothstep(s.p, 2.22, 2.6));
    chip.mesh.visible = warming || pose.place === "machine" && s.p > 2.2 && s.p < 2.7;

    if (sun.current) {
      const middle = s.v.copy(pose.look).lerp(pose.at, 0.35);
      sun.current.target.position.copy(middle);
      sun.current.position.copy(middle).add({ x: -9, y: 15, z: -7 });
      sun.current.target.updateMatrixWorld();
    }
    if (sun.current) sun.current.intensity = MathUtils.lerp(MathUtils.lerp(2.6, 0.9, MathUtils.smoothstep(s.p, 3.7, 3.86)), 0.4 * (0.15 + 0.85 * beat.lamp), dusk);
    // In the first room the sun is almost out, so its old shadows will do.
    if (sun.current) sun.current.shadow.autoUpdate = warming || dusk < 1;
    if (rim.current) rim.current.intensity = MathUtils.lerp(0.9, 0.3 * beat.lamp, dusk);
    scene.environmentIntensity = MathUtils.lerp(1.05, 0.1 + 0.32 * beat.lamp, dusk);
    if (work.current) {
      work.current.intensity = 420 * dusk * beat.lamp;
      // Nothing under the lamp moves once the parts have seated, so its shadows are kept.
      // While they fall, every second frame is enough.
      work.current.shadow.autoUpdate = warming || (s.clock < OPENING && s.frames % 2 === 0);
      work.current.shadow.needsUpdate ||= s.clock >= OPENING && s.lit < OPENING;
      s.lit = s.clock;
    }
    if (torch.current) {
      torch.current.position.copy(camera.position).lerp(pose.look, 0.25).add({ x: 0, y: reach * 0.22 + 0.3, z: 0 });
      // The sticks turn their backs to the sun, so the camera brings its own light there.
      const aisle = MathUtils.smoothstep(s.p, 0.6, 0.95) * (1 - MathUtils.smoothstep(s.p, 1.5, 1.75));
      torch.current.intensity = (5 + reach * 3.2) * (1 + 1.8 * aisle) * MathUtils.lerp(1, 0.12, dusk);
    }
    if (lamp.current) {
      lamp.current.position.copy(uniforms.uHot.value).add({ x: 0, y: room === 0 ? 0 : 0.9, z: 0 });
      if (room === 1) lamp.current.position.add({ x: 1.5, y: 0.2, z: 3.5 });
      if (room === 4) lamp.current.position.set(-13.9, 2.1, -layout.ports.ethernet);
      lamp.current.intensity = LAMP_POWER[room] * uniforms.uPower.value * (0.9 + 0.1 * Math.sin(time * 5));
      // Until the current wakes, this light belongs to the sparks.
      if (beat.flash > 0.02 && beat.power < 0.3) {
        lamp.current.position.copy(beat.spot).add({ x: 1.2, y: 0.5, z: 0.6 });
        lamp.current.intensity = 70 * beat.flash;
      }
    }
    dust.points.visible = pose.place === "machine";
    dust.paint.uniforms.uTime.value = time;
    dust.paint.uniforms.uAt.value.copy(camera.position);

    focus.distance = reach * (world.beside ? 0.94 : 0.9);
    focus.shallow = 0.35 + 0.65 * resting;
    focus.veil = world.moving ? pose.veil : 0;
    focus.rush = world.moving ? MathUtils.clamp(speed * 0.55, 0, 1) * (1 - resting) : 0;
    world.flare = Math.max(world.flare - dt * 0.3, 0);
  });

  const shadows = world.tier === "full";
  const aim = useMemo(() => {
    const o = new Object3D();
    o.position.copy(up(layout.supply[0] - 0.6, layout.supply[1] - 1.8, 2.4));
    return o;
  }, []);
  return (
    <>
      <primitive object={built.places.machine} />
      <primitive object={built.places.die} />
      <primitive object={built.places.gate} />
      <primitive object={dust.points} />
      <primitive object={chip.mesh} />
      <pointLight ref={torch} distance={26} decay={1.5} color="#cfe0f0" />
      <directionalLight ref={sun} intensity={2.6} color="#cfe3f5" castShadow={shadows} shadow-mapSize={[2048, 2048]} shadow-bias={-0.0004} shadow-normalBias={0.02}>
        <orthographicCamera attach="shadow-camera" args={[-13, 13, 13, -13, 1, 46]} />
      </directionalLight>
      <directionalLight ref={rim} position={[14, 5, 9]} intensity={0.9} color="#ffb572" />
      <spotLight ref={work} angle={0.74} penumbra={0.75} decay={2} distance={30} color="#ffe2bd" castShadow={shadows} shadow-mapSize={[1024, 1024]} shadow-bias={-0.0006} shadow-normalBias={0.03} target={aim} />
      <primitive object={aim} />
      <pointLight ref={lamp} distance={12} decay={1.8} color="#ff8a2a" />
    </>
  );
}

/** Tells the page the first frame is on screen. */
function Ready({ onReady }: { onReady: () => void }) {
  const told = useRef(0);
  useFrame(() => {
    if (++told.current === 6) onReady();
  });
  return null;
}

export default function Machine({ world, onReady, onLost }: { world: NightWorld; onReady: () => void; onLost: () => void }) {
  const focus = useMemo<Focus>(() => ({ distance: 9, shallow: 1, veil: 0, rush: 0 }), []);
  return (
    <Canvas
      eventSource={document.documentElement}
      eventPrefix="client"
      dpr={world.tier === "full" ? [1, 1.5] : [1, 1.25]}
      shadows={world.tier === "full" ? { type: PCFShadowMap } : false}
      camera={{ fov: 32, near: 0.05, far: 90 }}
      gl={{ antialias: world.tier === "lite", powerPreference: "high-performance", toneMapping: AgXToneMapping, toneMappingExposure: 1.2 }}
      onCreated={({ gl }) =>
        gl.domElement.addEventListener("webglcontextlost", (e) => {
          e.preventDefault();
          onLost();
        })
      }
    >
      <Rig world={world} focus={focus} />
      <Ready onReady={onReady} />
      {world.tier === "full" && <Lens focus={focus} />}
    </Canvas>
  );
}
