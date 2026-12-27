import type { World } from "./world";
import { dawn } from "./bouts/dawn";
import { powers } from "./bouts/powers";
import { type Bout, YIELD } from "./bouts/score";
import { signal } from "./bouts/signal";
import { story } from "./bouts/story";
import { work } from "./bouts/work";
import { type HeroPose, type Mix, type NullPose, sampleHero, sampleNull } from "./saga";
import { type Frame, sampleTake } from "./shots";

export const BOUTS: Bout[] = [dawn, story, powers, work, signal];

const bump = (t: number) => Math.sin(Math.PI * Math.min(Math.max(t, 0), 1) ** 0.7);

/** Puts the section's own moment into the saga. Allocation-free. */
export function sampleBout(world: World) {
  const { bout, saga } = world;
  const score = BOUTS[bout.act];
  if (!bout.open) return;
  if (bout.beat > 0 && bout.beat < score.beats + 1) {
    sampleHero(score.hero, bout.beat, saga);
    sampleNull(score.foe, bout.beat, saga);
  }
  const calm = bout.ease * (1 - Math.min(Math.abs(bout.beat - Math.round(bout.beat)) / 0.3, 1));
  score.idle(world, calm);
  const { move } = bout;
  // The idle pose needs a moment to let go first, or the change of pose would show as a jump.
  if (!move || move.since < YIELD) return;
  const { hero, foe, lasts } = move.kind;
  const t = (move.since - YIELD) / (lasts - YIELD);
  const lift = bump(t) * bout.ease;
  if (hero) {
    for (let i = 0; i < 3; i++) {
      saga.hero.at[i] += hero.by[i] * lift;
      if (hero.turn) saga.hero.turn[i] += hero.turn[i] * lift;
    }
    strike(saga.hero.pose, hero.pose, lift);
    saga.hero.air = Math.min(Math.max(saga.hero.at[1] / 0.8, 0), 1);
  }
  if (foe) {
    for (let i = 0; i < 3; i++) saga.foe.at[i] += foe.by[i] * lift;
    saga.foe.yaw += (foe.yaw ?? 0) * lift;
    strike(saga.foe.pose, foe.pose, lift);
  }
}

/** Out of the pose he is in, into the move and back. */
function strike<P>(mix: Mix<HeroPose> | Mix<NullPose>, pose: P, lift: number) {
  const now = mix as Mix<P>;
  if (now.t > 0.5) now.from = now.to;
  now.to = pose;
  now.t = lift;
}

/** The camera while a section is read. Returns false when shots.ts has the picture. */
export function filmBout(world: World, out: Frame) {
  const { bout, saga } = world;
  const score = BOUTS[bout.act];
  if (!bout.open || bout.beat <= 0 || bout.beat >= score.beats + 1) return false;
  sampleTake(score.film, bout.beat, saga.hero.at, out);
  return true;
}
