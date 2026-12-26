import { useFrame, useLoader } from "@react-three/fiber";
import { useEffect, useLayoutEffect, useMemo } from "react";
import { type BufferGeometry, Group, type Material, MeshStandardMaterial, SkinnedMesh } from "three";
import { MeshoptDecoder } from "three/examples/jsm/libs/meshopt_decoder.module.js";
import { type GLTF, GLTFLoader } from "three/examples/jsm/loaders/GLTFLoader.js";
import type { BodyProps, HeroBody, Tier, World } from "../world";
import { growHair } from "./hair";
import { bodyMaterial, type HairUniforms, hairMaterial, suitMaterial } from "./materials";
import { claimBody, HIPS, poseRig, writeBody } from "./pose";
import { bakeGeometry, createRig, findSkinned } from "./rig";
import { tailorSuit } from "./suit";

const MODEL = `${import.meta.env.BASE_URL}models/hero.glb`;
const BODY = "SuperHero_Male";

function buildHero(gltf: GLTF, tier: Tier) {
  const rig = createRig(gltf);
  const boneIndex = (name: string) => rig.skeleton.bones.indexOf(rig.bones[name]);
  const root = new Group();
  // The model is authored facing +Z; he looks towards the sun at -Z.
  const flight = new Group();
  flight.rotation.order = "YXZ";
  flight.add(root);
  root.rotation.y = Math.PI;
  root.add(rig.root);

  const owned: { dispose: () => void }[] = [rig.skeleton];
  const wear = (geometry: BufferGeometry, material: Material) => {
    const mesh = new SkinnedMesh(geometry, material);
    mesh.bind(rig.skeleton, root.matrixWorld);
    // The bones carry him a metre up, so the rest-pose bounds are wrong.
    mesh.frustumCulled = false;
    mesh.castShadow = mesh.receiveShadow = true;
    root.add(mesh);
    owned.push(geometry, material);
  };
  const authored = (name: string) => findSkinned(gltf, name).material as MeshStandardMaterial;

  const body = bakeGeometry(gltf, BODY);
  const suit = tailorSuit(body, boneIndex, rig.rest.spine_03);
  const hairUniforms: HairUniforms = { uTime: { value: 0 }, uWind: { value: 0 } };
  wear(body, bodyMaterial(tier, authored(BODY)));
  wear(suit.geometry, suitMaterial(tier));
  wear(growHair(body, boneIndex("Head")), hairMaterial(tier, hairUniforms));
  wear(bakeGeometry(gltf, "Eyes"), authored("Eyes").clone());
  wear(bakeGeometry(gltf, "Eyebrows"), authored("Eyebrows").clone());

  const update = (world: World, out: HeroBody) => {
    poseRig(rig, world);
    // He turns about his hips, not his feet.
    const { at, turn } = world.saga.hero;
    flight.rotation.set(-turn[0], turn[1], -turn[2]);
    root.position.set(0, -HIPS, 0);
    flight.position.set(at[0], at[1] + HIPS, at[2]);
    flight.updateMatrixWorld(true);
    writeBody(rig, suit.pins, out, world.saga.hero.at);
    hairUniforms.uTime.value = world.time;
    hairUniforms.uWind.value = world.wind;
  };
  return { root: flight, update, dispose: () => owned.forEach((o) => o.dispose()) };
}

export function Hero({ world, body }: BodyProps) {
  const gltf = useLoader(GLTFLoader, MODEL, (loader) => loader.setMeshoptDecoder(MeshoptDecoder));
  const hero = useMemo(() => buildHero(gltf, world.tier), [gltf, world.tier]);
  useEffect(() => hero.dispose, [hero]);
  // Runs before the cape's effects, so the cloth starts pinned to the real shoulders.
  useLayoutEffect(() => {
    claimBody(body);
    hero.update(world, body);
  }, [hero, world, body]);

  useFrame(() => hero.update(world, body));
  return <primitive object={hero.root} />;
}
