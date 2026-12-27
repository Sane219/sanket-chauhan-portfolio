import { BoxGeometry, InstancedMesh, MathUtils, Matrix4, MeshBasicMaterial, Quaternion, Vector3 } from "three";
import type { Built } from "./build";
import { createBlocks, PIECES } from "./blocks";
import dieData from "./die.json";
import { BLOCKS, MEMORY_Y, up, type Place } from "./journey";
import layout from "./layout.json";
import { AMBER, PACKETS, type Uniforms } from "./materials";
import type { NightWorld } from "./world";

const { damp, smoothstep, clamp, lerp } = MathUtils;
const UPRIGHT = new Vector3(0, 1, 0);
const ONE = new Vector3(1, 1, 1);
const QUARTER = new Quaternion().setFromAxisAngle(UPRIGHT, Math.PI / 2);
const TURNED = new Quaternion().setFromAxisAngle(UPRIGHT, -Math.PI / 2);
/** The load runs the whole length of a memory stick. */
const LONG = new Vector3(1, 1, 0.09);

/** The first job is the stick nearest to the camera. */
const stickOf = (job: number) => 3 - job;
/** How far a stick comes out of its slot: its gold edge is clear, and its chips are above the sticks in front. */
const UNSEATED = 2.35;
/** Middle of each chip along the stick, the nearest one first. */
const CHIPS = Array.from({ length: 10 }, (_, i) => MEMORY_Y + (i < 5 ? i - 4 : i - 5) * 1.08 + (i < 5 ? -1.45 : 1.45));
/** Which piece of the cable each field drives. The last pair belongs to the message going out. */
const FIELDS = 3;
/** Layout data has Z up; three.js has Y up. */
const put = (out: Vector3, x: number, y: number, z: number) => out.set(x, z, -y);
const BEADS = 30;

/** How the camera leaves its resting place to look at what was chosen. */
export interface Frame {
  /** Turn round what it looks at, in radians. */
  yaw: number;
  /** How far it climbs and how much nearer it goes, as shares of its distance. */
  rise: number;
  push: number;
  /** Moves the camera along with its view, and the view alone. */
  slide: Vector3;
  aim: Vector3;
  /** A blow to the camera, in radians. */
  kick: number;
}

/** What the machine needs to know about this frame. */
export interface Moment {
  dt: number;
  /** Seconds of motion nobody asked for. 0 while the visitor has stopped it. */
  live: number;
  /** Clock of that motion. */
  time: number;
  p: number;
  near: number;
  /** 0..1: 1 when the camera rests in a room. */
  resting: number;
  place: Place;
  boot: number;
  /** Where the pointer is across the screen, -1..1. */
  pointer: number;
}

/** Seven tiles of the chip near the middle of the view from each project block, one for every other project. */
const DISTRICTS = BLOCKS.map(({ at, look }) => {
  const ahead = look.clone().sub(at).setY(0).normalize();
  const right = new Vector3(-ahead.z, 0, ahead.x);
  const seen = (dieData.die as [string, number, number, number, number][]).flatMap(([part, x, y]) => {
    if (!/^(core_tile|cache_bank|gpu_slice)/.test(part)) return [];
    const spot = up(x, y, 0.6);
    const gap = spot.clone().sub(at);
    const far = gap.dot(ahead);
    const side = gap.dot(right) / Math.max(far, 0.1);
    return far > 5 && spot.distanceTo(look) > 3.4 ? [{ spot, away: Math.abs(side - 0.05) * 14 + far }] : [];
  });
  return seen.sort((a, b) => a.away - b.away).slice(0, 7).map((s) => s.spot);
});

const count = (list: boolean[]) => {
  let n = 0;
  for (const yes of list) if (yes) n++;
  return n;
};

/** What every room does while it is read. The only place that turns the visitor's choices into motion. */
export function createRooms(built: Built, uniforms: Uniforms, tier: "full" | "lite") {
  const blocks = createBlocks();
  const pieces = uniforms.uPieces.value;
  const chips = uniforms.uChips.value;
  const phases = uniforms.uPhases.value;
  const packets = uniforms.uPackets.value;
  const surge = uniforms.uSurge.value;
  const lift = uniforms.uLift.value;

  const beadShape = new BoxGeometry(1, 1, 1);
  const beadPaint = new MeshBasicMaterial({ color: AMBER.clone().multiplyScalar(tier === "full" ? 5 : 1.3), fog: false });
  const beads = new InstancedMesh(beadShape, beadPaint, BEADS);
  beads.frustumCulled = false;

  const frame: Frame = { yaw: 0, rise: 0, push: 0, slide: new Vector3(), aim: new Vector3(), kick: 0 };
  const goal: Frame = { yaw: 0, rise: 0, push: 0, slide: new Vector3(), aim: new Vector3(), kick: 0 };
  const m = new Matrix4();
  const v = new Vector3();
  const size = new Vector3();
  /** Where the raised thing is, and how high it goes. */
  const risen = new Vector3();
  const s = {
    ready: false, job: 0, skill: 0, project: 0, strokes: 0, sent: 0, filled: 0, hour: -1, other: -1,
    play: 0, pointer: 0, effort: 0, idle: 0, beat: 0, head: 0, load: 0, share: 1, press: 0, flare: 0, blink: 0, nextPacket: 0, pair: 0, place: "machine" as Place,
    lift: new Float32Array(4), speed: new Float32Array(4), pairs: new Float32Array(FIELDS + 1), plug: 0, plugSpeed: 0,
  };
  const hot = new Vector3();
  const answer = {
    frame, hot,
    /** How far the current reaches round what was chosen, along which shape, and how strongly it lights the room. */
    reach: 1, shape: ONE, glow: 1,
    /** Current in the copper: 1 as usual, more while a message goes out. */
    power: 1,
    /** How fast the current and the fans run: 1 as usual. */
    pace: 1, wind: 1,
    beads,
    update,
    dispose: () => {
      beadShape.dispose();
      beadPaint.dispose();
      beads.dispose();
    },
  };

  const strike = (at: Vector3, strength: number) => {
    surge.set(at.x, at.y, at.z, 0);
    uniforms.uSurgeGain.value = strength;
  };

  const bead = (x: number, y: number, z: number, wide: number, tall: number) => {
    if (beads.count < BEADS && wide > 0.002) beads.setMatrixAt(beads.count++, m.compose(put(v, x, y, z), QUARTER, size.set(wide, tall, wide)));
  };

  let step = 0;
  const to = (from: number, want: number, rate: number) => damp(from, want, rate, step);

  function update(world: NightWorld, now: Moment) {
    const { dt, live, time, p, near, resting, place } = now;
    const still = !world.moving;
    // Damping over an endless step lands on the goal at once.
    step = still ? 1e6 : dt;
    const room = place === "die" ? 3 : near;
    const { point } = world;

    // How hard the visitor is at work, and for how long nothing was touched.
    const scrolled = Math.abs(world.play - s.play);
    s.play = world.play;
    s.effort = to(s.effort, clamp((scrolled / Math.max(dt, 0.004)) * 1.2, 0, 1), 3);
    const { pointer } = now;
    const touched = scrolled > 0.0005 || Math.abs(pointer - s.pointer) > 0.002 || point.kind !== "nothing" || world.strokes !== s.strokes;
    s.pointer = pointer;
    s.idle = touched ? 0 : s.idle + live;
    /** Left alone, a room slowly takes over and shows what it can do. */
    const alone = smoothstep(s.idle, 3, 6);

    // One choice, one blow. The wave starts where the choice is and runs through everything near it.
    goal.yaw = goal.rise = goal.push = goal.kick = 0;
    goal.slide.set(0, 0, 0);
    goal.aim.set(0, 0, 0);
    if (!s.ready) {
      Object.assign(s, { ready: true, job: world.job, skill: world.skill, project: world.project, strokes: world.strokes, sent: world.sent });
      blocks.enter(world.project, 0);
    }
    const chose = !still && resting > 0.2;
    let struck = 0;
    if (s.job !== world.job) {
      s.job = world.job;
      s.head = 0;
      struck = 1;
    }
    if (s.skill !== world.skill) {
      s.skill = world.skill;
      struck = 0.8;
    }
    if (s.project !== world.project) {
      s.project = world.project;
      blocks.enter(world.project, world.play);
      struck = 0.9;
    }
    const hour = point.kind === "hour" ? point.hour : -1;
    if (hour !== s.hour) {
      s.hour = hour;
      if (point.kind === "hour") struck = 0.25 + 0.75 * point.share;
    }
    const other = point.kind === "other" ? point.row : -1;
    if (other !== s.other) {
      s.other = other;
      if (other >= 0) struck = 0.8;
    }

    answer.shape = ONE;
    answer.power = 1;
    answer.pace = 1 + s.effort * 1.6;
    let wind = 1;
    beads.count = 0;

    if (room === 0) {
      // The coil carries as much current as there were commits in the hour under the pointer.
      s.share = to(s.share, point.kind === "hour" ? point.share : 0.75, 6);
      put(hot, layout.supply[0], layout.supply[1], 2.7);
      answer.reach = 1.4 + s.share * 1.1;
      answer.glow = 0.4 + s.share;
      answer.power = 0.55 + 0.75 * s.share;
      answer.pace += s.share * 0.8;
      wind = 0.5 + s.share * 1.8;
      goal.push = world.play * 0.16;
      goal.yaw = world.play * -0.1;
      goal.aim.y = world.play * -0.25;
    }

    // Experience. One live chip for every line of the job. Scrolling reads them, pointing at a line picks its chip out.
    const stick = stickOf(world.job);
    const x = layout.dimms[stick];
    const inside = room === 1 && place === "machine";
    const reading = world.play * (world.lines + 0.4);
    if (inside) s.head = reading > 0.05 ? to(s.head, Math.min(reading, world.lines), 9) : still ? 0 : (s.head + live * (0.5 + alone * 1.4)) % (world.lines + 1.5);
    for (let i = 0; i < chips.length; i++) {
      const gap = s.head - i - 0.5;
      const passing = Math.exp(-gap * gap * 2.2);
      const want = i >= world.lines || !inside ? 0 : point.kind === "line" ? (point.line === i ? 1.7 : 0.12) : 0.2 + passing * 1.1 + (reading > i + 0.5 ? 0.5 : 0);
      chips[i] = to(chips[i], want, 9);
    }
    const sticks = built.movers.get("memory");
    if (sticks) {
      for (let i = 0; i < layout.dimms.length; i++) {
        const want = inside && i === stick ? UNSEATED : 0;
        // It pulls free with a jerk, overshoots a little and hangs.
        s.speed[i] = still ? 0 : (s.speed[i] + (want - s.lift[i]) * 70 * dt) * Math.exp(-9.5 * dt);
        s.lift[i] = still ? want : Math.max(s.lift[i] + s.speed[i] * dt, 0);
        const land = smoothstep(p + (now.boot - 1) * 0.5, 0.42 + i * 0.07, 0.72 + i * 0.07);
        const hang = s.lift[i] > 1 ? Math.sin(time * 0.9) * 0.035 : 0;
        sticks.move(i, m.compose(put(v, layout.dimms[i], MEMORY_Y, 0.34 + s.lift[i] + hang + (1 - land) ** 2 * 9), QUARTER, ONE));
      }
      sticks.touch();
    }
    uniforms.uStick.value.set(x, inside ? smoothstep(s.lift[stick], 0.4, 1.6) : 0, still ? 1.5 : (uniforms.uStick.value.z + live + s.effort * dt * 3) % 900);
    if (inside) {
      const seen = point.kind === "line" ? Math.min(point.line, chips.length - 1) : clamp(s.head - 0.5, 0, world.lines - 1);
      const y = lerp(CHIPS[Math.floor(seen)], CHIPS[Math.min(Math.floor(seen) + 1, 9)], seen % 1);
      put(hot, x, y, 4.4);
      answer.reach = 1.5;
      answer.shape = point.kind === "line" || s.head > 0 ? ONE : LONG;
      answer.glow = 1 + s.effort * 0.5;
      const along = clamp(y - CHIPS[0], 0, 9) * (point.kind === "line" ? 0.2 : reading > 0.05 ? 0.32 : 0.05);
      put(goal.slide, (x - 5.8) * 0.55, along, 0);
      goal.aim.set((x - 5.8) * 0.45, 0.75, 0);
      goal.push = -0.1 + world.play * 0.24;
      goal.yaw = -world.play * 0.14;
      // What the chips hold runs out of the gold edge into the slot.
      const clear = s.lift[stick];
      if (clear > 0.6 && !still)
        for (let i = 0; i < world.lines; i++)
          for (let k = 0; k < 3; k++) {
            const fall = (uniforms.uStick.value.z * 0.75 + k / 3 + i * 0.37) % 1;
            const side = ((i * 0.618 + k * 0.29) % 1) - 0.5;
            bead(x, CHIPS[i] + side * 0.7, lerp(0.3 + clear, 1.35, fall * fall), 0.045 * Math.min(chips[i] * 1.5, 1.2), 0.1 + fall * 0.3);
          }
    }

    // Skills. The chosen coil heats, and fires once for each of the skill's tools. Scrolling runs the load down the row.
    const cooking = room === 2 && place === "machine";
    const busy = world.tools / 5;
    const cycle = (time * 0.42) % 1;
    const fire = still ? 0 : Math.exp(-((cycle * world.tools * 1.35) % 1) * 5) * (cycle * 1.35 < 1 ? 1 : 0);
    const roll = world.play * 9 - 1;
    s.load = to(s.load, cooking ? 1 : 0, 2);
    for (let i = 0; i < phases.length; i++) {
      const gap = roll - i;
      const passing = world.play > 0.02 && world.play < 0.98 ? Math.exp(-gap * gap * 0.9) : 0;
      const want = !cooking ? 0 : i === world.skill ? 0.78 + 0.3 * fire : 0.12 + 0.75 * passing + alone * 0.25 * Math.max(Math.sin(time * 1.3 - i * 0.9), 0);
      phases[i] = to(phases[i], want, i === world.skill ? 3.4 : 2.2);
    }
    uniforms.uVapour.value.x = (uniforms.uVapour.value.x + (still ? 0 : live * (0.14 + 0.16 * busy) + s.effort * dt * 0.5)) % 1;
    uniforms.uVapour.value.y = (place === "machine" ? 1 : 0) * smoothstep(s.load, 0.1, 1) * busy;
    if (cooking) {
      const y = layout.phases[world.skill];
      put(hot, -7.4, y, 0.5);
      answer.reach = 1.25;
      answer.glow = 0.75 + 0.5 * fire;
      wind = 1 + busy * 1.8 + s.effort * 2;
      const along = (y - layout.phases[0]) / (layout.phases[6] - layout.phases[0]);
      // For the far phases it climbs over the heatsink, because the cooler's pipes stand in the way on this side.
      const over = Math.min(along * 1.6, 1);
      put(goal.slide, over * -2.7 - 0.6, y + 4.3 - 14.9, over);
      put(goal.aim, over * 2.7 + 0.85, 6.7 - 4.3 + 0.5, 0.1 - over);
      goal.push = world.play * 0.14;
      goal.yaw = world.play * 0.12;
    }

    // Projects. The block works the way its project does.
    const near3 = place === "die";
    if (near3) blocks.run(world.project, still ? 0 : live * (1 + alone * 0.25), world.play, point.kind === "source" ? point.line : -1, still ? 1 : 1 - Math.exp(-9 * dt), still, pieces);
    let raise = 0;
    if (cooking) {
      // The coil that carries the load comes up on its leads, clear of its neighbours.
      put(risen, -7.35, layout.phases[world.skill], 0.82);
      raise = 0.85;
    }
    if (near3) {
      const { at } = BLOCKS[world.project];
      const side = world.project % 2 ? 1 : -1;
      hot.set(at.x + 6.6, 1, side * 5);
      answer.reach = 3.4;
      answer.glow = 1;
      goal.yaw = (world.play - 0.15) * 0.62 * side;
      goal.rise = world.play * 0.16;
      goal.push = 0.02 + world.play * 0.1 - (world.project === 0 ? 0.06 : 0);
      const district = other >= 0 ? DISTRICTS[world.project][other % DISTRICTS[world.project].length] : null;
      if (district) {
        risen.set(district.x, 1.15, district.z);
        raise = 3.1;
        hot.copy(district);
        goal.aim.copy(district).sub(BLOCKS[world.project].look).multiplyScalar(0.45);
        goal.rise += 0.1;
      }
      const { bead: b } = blocks;
      if (world.project === 2) bead(4 + b.x, 5 + b.y, b.z, 0.17 * b.size, 0.17 * b.size);
    }

    // Only one thing is up at a time: the last one is put back before the next one rises.
    const same = raise > 0 && Math.abs(lift.x - risen.x) + Math.abs(lift.y - risen.z) < 0.01;
    if (raise && !same && (still || lift.w < 0.06)) lift.set(risen.x, risen.z, raise, lift.w);
    lift.w = to(lift.w, raise && (same || still) ? risen.y : 0, same ? 6 : 11);

    // Contact. Every character is a packet on the cable, every finished field pushes the plug further home.
    const outside = place === "machine" && near === 4;
    const filled = count(world.filled);
    const field = point.kind === "field" ? point.field : -1;
    if (world.sent !== s.sent) {
      s.sent = world.sent;
      s.flare = 1;
      struck = 1.7;
      for (let i = 0; i < PACKETS; i++) packets[i] = 1.4 + i * 1.1;
    }
    if (world.strokes !== s.strokes) {
      s.strokes = world.strokes;
      packets[s.nextPacket++ % PACKETS] = still ? -9 : 6.4;
    }
    // Nobody is typing: the line keeps itself alive with a quiet knock.
    s.beat += live;
    if (outside && alone > 0.5 && s.beat > 2.6) {
      s.beat = 0;
      packets[s.nextPacket++ % PACKETS] = 6.4;
    }
    s.blink = to(s.blink, 0, 7);
    for (let i = 0; i < PACKETS; i++) {
      if (packets[i] < -1) continue;
      packets[i] -= dt * (s.flare > 0 ? 12 : 8.5);
      if (packets[i] < 0.4) {
        packets[i] = -9;
        s.blink = 1;
        s.press = 1;
      }
    }
    if (filled !== s.filled) {
      if (filled > s.filled) {
        struck = 0.7;
        s.press = 1.6;
      }
      s.filled = filled;
    }
    s.press = to(s.press, 0, 9);
    s.flare = Math.max(s.flare - dt * 0.3, 0);
    for (let i = 0; i <= FIELDS; i++) {
      const done = i < FIELDS ? world.filled[i] : world.sent > 0;
      s.pairs[i] = to(s.pairs[i], done ? 0.9 : i === field ? 0.32 + s.blink * 0.7 : 0.03, 8);
      pieces[(PIECES.pair + i) * 4 + 3] = s.pairs[i] + s.flare * 1.4;
    }
    pieces[PIECES.led * 4 + 3] = filled === FIELDS || world.sent > 0 ? 1.6 : filled * 0.25;
    pieces[(PIECES.led + 1) * 4 + 3] = s.blink * 2.2 + s.flare * 2;
    // It slides home under its own weight and stops against the port.
    const home = world.sent > 0 ? 1 : filled * 0.27;
    s.plugSpeed = still ? 0 : (s.plugSpeed + (home - s.plug) * (home === 1 ? 260 : 60) * dt) * Math.exp(-(home === 1 ? 16 : 10) * dt);
    s.plug = still ? home : Math.min(s.plug + s.plugSpeed * dt, 1);
    // It stays well back until the camera has come out past it.
    const clear = smoothstep(p, 3.83, 3.97);
    const gap = lerp(4.4, 2.5 * (1 - s.plug) + s.press * 0.05 * (1 - s.plug), clear);
    built.plug.move(0, m.compose(put(v, -10.85 - gap, layout.ports.ethernet, still || s.plug > 0.9 ? 0 : Math.sin(time * 0.8) * 0.03), TURNED, ONE));
    built.plug.touch();
    built.shell.leak(0.2 + (outside ? filled * 0.14 + s.blink * 0.12 : 0) + s.flare * 2.4);
    if (outside) {
      put(hot, -11.6, layout.ports.ethernet, 0.9);
      answer.reach = 1.1 + s.flare * 3;
      answer.glow = 0.35 + filled * 0.25 + s.blink * 0.5 + s.flare * 4;
      answer.power = 1 + s.flare;
      goal.push = filled * 0.05 + world.play * 0.14 + (field >= 0 ? 0.04 : 0) + s.flare * 0.1;
      goal.yaw = world.play * -0.34;
      goal.rise = world.play * 0.08;
      goal.kick = Math.sin(s.flare * 90) * Math.max(s.flare - 0.8, 0) * 0.05;
    }

    if (struck && chose) strike(hot, struck);
    // Left alone, the machine still has a pulse.
    else if (!still && resting > 0.9 && uniforms.uSurgeGain.value < 0.02 && s.idle > 5) {
      s.idle = 3;
      strike(hot, 0.4);
    }
    surge.w += dt * 11;
    uniforms.uSurgeGain.value = still ? 0 : damp(uniforms.uSurgeGain.value, 0, 1.5, dt);

    // The camera is never quite still: slow swings that never line up, and wider when nobody does anything.
    // The letters of the name hang close to the first camera, where a small turn already moves them a lot.
    const sway = still ? 0 : (1 + alone * 0.8) * (room === 0 ? 0.25 : 1);
    goal.yaw += Math.sin(time * 0.17) * 0.022 * sway;
    goal.rise += Math.sin(time * 0.113 + 1.7) * 0.014 * sway;
    goal.push += Math.sin(time * 0.071 + 0.6) * 0.016 * sway;
    frame.yaw = to(frame.yaw, goal.yaw, 2.6);
    frame.rise = to(frame.rise, goal.rise, 2.6);
    frame.push = to(frame.push, goal.push, 2.6);
    frame.kick = goal.kick;
    if (still) {
      frame.slide.copy(goal.slide);
      frame.aim.copy(goal.aim);
    } else {
      frame.slide.lerp(goal.slide, 1 - Math.exp(-2.8 * dt));
      frame.aim.lerp(goal.aim, 1 - Math.exp(-3.2 * dt));
    }
    answer.wind = to(answer.wind, wind, 1.6);
    beads.visible = beads.count > 0;
    if (beads.count) beads.instanceMatrix.needsUpdate = true;
    return answer;
  }
  return answer;
}
