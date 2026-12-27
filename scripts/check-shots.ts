/** `npm run check:shots` fails when the camera loses the hero in the fight. */
import { PerspectiveCamera, Vector3 } from "three";
import { BOUTS, filmBout, sampleBout } from "../src/scene/bout";
import { createWorld } from "../src/scene/world";
import { createSaga, HITS, sampleSaga } from "../src/scene/saga";
import { createFrame, sampleShot } from "../src/scene/shots";

const saga = createSaga();
const shot = createFrame();
const camera = new PerspectiveCamera(38, 1.6, 0.1, 900);
const at = new Vector3();
const lost: string[] = [];
const sizes: string[] = [];
for (let act = 0; act <= 4.0001; act += 0.01) {
  sampleSaga(act, saga);
  sampleShot(act, saga.hero.at, shot);
  camera.position.fromArray(shot.eye);
  camera.up.set(0, 1, 0);
  camera.lookAt(at.fromArray(shot.look));
  camera.rotateZ(shot.roll);
  camera.fov = shot.fov;
  camera.updateProjectionMatrix();
  camera.updateMatrixWorld();
  const far = at.fromArray(saga.hero.at).setY(saga.hero.at[1] + 1).distanceTo(camera.position);
  at.project(camera);
  if (Math.abs(at.x) > 0.95 || Math.abs(at.y) > 0.95 || at.z > 1) lost.push(`${act.toFixed(2)} (${at.x.toFixed(2)}, ${at.y.toFixed(2)})`);
  if (Math.round(act * 100) % 10 === 0) sizes.push(`${act.toFixed(1)}:${Math.round((100 * 1.8) / (2 * far * Math.tan((shot.fov * Math.PI) / 360)))}%`);
}
for (const hit of HITS) {
  sampleSaga(hit.act, saga);
  sampleShot(hit.act, saga.hero.at, shot);
  camera.position.fromArray(shot.eye);
  camera.lookAt(at.fromArray(shot.look));
  camera.rotateZ(shot.roll);
  camera.fov = shot.fov;
  camera.updateProjectionMatrix();
  camera.updateMatrixWorld();
  at.fromArray(hit.at).project(camera);
  console.log("hit", hit.kind, at.x.toFixed(2), at.y.toFixed(2));
}
console.log("hero height in frame", sizes.join(" "));

/* The sections: he has to be in the picture at every beat, whatever the visitor does. Beats are named act/beat. */
const world = createWorld("full");
BOUTS.forEach((score, act) => {
  const places: string[] = [];
  for (let beat = 0; beat <= score.beats + 1.0001; beat += 0.05) {
    Object.assign(world, { act, time: beat * 7 });
    sampleSaga(act, world.saga);
    Object.assign(world.bout, { act, beat, open: true, ease: 1 });
    sampleBout(world);
    if (!filmBout(world, shot)) sampleShot(act, world.saga.hero.at, shot);
    camera.position.fromArray(shot.eye);
    camera.lookAt(at.fromArray(shot.look));
    camera.rotateZ(shot.roll);
    camera.fov = shot.fov;
    camera.updateProjectionMatrix();
    camera.updateMatrixWorld();
    at.fromArray(world.saga.hero.at).setY(world.saga.hero.at[1] + 1).project(camera);
    if (Math.abs(at.x) > 0.95 || Math.abs(at.y) > 0.95 || at.z > 1) lost.push(`${act}/${beat.toFixed(2)} (${at.x.toFixed(2)}, ${at.y.toFixed(2)})`);
    if (Math.abs(beat - Math.round(beat)) < 0.01) places.push(`${Math.round(beat)}:(${at.x.toFixed(2)}, ${at.y.toFixed(2)})`);
  }
  console.log(`section ${act}, hero at each beat`, places.join(" "));
});
if (lost.length) {
  console.error("hero out of frame at", lost.join(", "));
  process.exit(1);
}
