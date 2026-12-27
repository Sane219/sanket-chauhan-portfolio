import gsap from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";
import Lenis from "lenis";
import { BOUTS, sampleBout } from "./bout";
import { HITS, sampleSaga } from "./saga";
import { ACTS, type Command, type KeyName, type World } from "./world";

gsap.registerPlugin(ScrollTrigger);

const DAY_AT_ACT = [0, 0.22, 0.42, 0.72, 1];

/** Dev only: `?act=2.5` holds one moment of the story for screenshots. Read every frame, so `history` can change it. */
const held = () => {
  const act = import.meta.env.DEV ? new URLSearchParams(location.search).get("act") : null;
  return act === null ? null : Number(act);
};
/** Dev only: `?act=2&beat=3.4` holds one moment of a section. */
const heldBeat = () => Number(new URLSearchParams(location.search).get("beat") ?? 0);
/** Dev only: `?signal=1` holds the brightness of the night signal. */
const signalParam = import.meta.env.DEV ? Number(new URLSearchParams(location.search).get("signal")) : 0;

const damp = (from: number, to: number, rate: number, dt: number) =>
  from + (to - from) * (1 - Math.exp(-rate * dt));

const sample = (stops: number[], t: number) => {
  const i = Math.min(Math.floor(t), stops.length - 2);
  return stops[i] + (stops[i + 1] - stops[i]) * (t - i);
};

/** The empty stretches of the page between two sections. Each one plays a scene of the fight. */
const measureGaps = () =>
  [...document.querySelectorAll<HTMLElement>("[data-gap]")].map((el) => {
    const { top, height } = el.getBoundingClientRect();
    return { top: top + window.scrollY, height };
  });

/** Where the page has to be for each item of each section to be read, in pixels, and the section's end. */
const measureBeats = () =>
  ACTS.map((act) =>
    [...document.querySelectorAll<HTMLElement>(`[data-act="${act}"] [data-beat]`)].map((el) => {
      const { top, height } = el.getBoundingClientRect();
      return top + window.scrollY + Math.min(height, innerHeight * 0.9) / 2 - innerHeight * 0.55;
    }),
  );

/** Most of the way between two items belongs to reading. The exchange happens in the middle. */
const dwell = (beat: number) => {
  const i = Math.floor(beat);
  const t = Math.min(Math.max((beat - i - 0.18) / 0.64, 0), 1);
  return i + t * t * (3 - 2 * t);
};

export interface Driver {
  dispatch: (command: Command) => void;
  scrollTo: (target: string) => void;
  stop: () => void;
}

/**
 * Owns the only frame loop: Lenis scroll, then GSAP tweens, then the world,
 * then `render`. Everything is released by `stop`.
 */
export function startDriver(world: World, render: (seconds: number) => void): Driver {
  const lenis = new Lenis({ autoRaf: false, anchors: true });
  let gaps = measureGaps();
  let beats = measureBeats();
  let raw = { x: 0, y: 0 };
  let speed = 0;
  let last = 0;
  let signalTarget = 0;
  /** False until the first frame, and again after a jump: hits already passed have long faded. */
  let settled = false;
  let cut: gsap.core.Timeline | null = null;
  const pressed = new Map<KeyName, number>();

  const remeasure = () => {
    gaps = measureGaps();
    beats = measureBeats();
    ScrollTrigger.refresh();
  };
  if (import.meta.env.DEV) beats.forEach((stops, n) => stops.length && stops.length !== BOUTS[n].beats && console.error(`${ACTS[n]}: ${stops.length} items, score has ${BOUTS[n].beats} beats`));
  if (import.meta.env.DEV) Object.assign(window, { __world: world });
  const observer = new ResizeObserver(remeasure);
  observer.observe(document.body);
  const onPointer = (e: PointerEvent) => {
    raw = { x: (e.clientX / innerWidth) * 2 - 1, y: 1 - (e.clientY / innerHeight) * 2 };
  };
  addEventListener("pointermove", onPointer, { passive: true });
  lenis.on("scroll", ScrollTrigger.update);

  const readAct = () => {
    // A scene starts when the last text is leaving the screen and ends as the next text comes in.
    const y = window.scrollY;
    return gaps.reduce((act, gap) => {
      const start = gap.top - innerHeight * 0.45;
      const end = gap.top + gap.height - innerHeight * 0.75;
      return act + Math.min(Math.max((y - start) / Math.max(end - start, 1), 0), 1);
    }, 0);
  };

  /** The step a section without scroll is on. */
  let stepped = 0;
  /** Seconds since the page last moved. */
  let idle = 0;
  const { bout } = world;
  const clash = (at: readonly number[], power: number) => {
    const oldest = bout.clashes.reduce((a, b) => (b.since > a.since ? b : a));
    for (let i = 0; i < 3; i++) oldest.at[i] = at[i];
    oldest.power = power;
    oldest.since = 0;
  };

  /** The item being read in section `n`, as a continuous beat. */
  const readBeat = (n: number) => {
    const stops = beats[n];
    if (!stops.length) return Math.min(stepped, BOUTS[n].beats);
    const y = window.scrollY;
    const gap = gaps[n];
    const before = gaps[n - 1];
    let from = before ? before.top + before.height - innerHeight * 0.75 : 0;
    const leave = gap ? gap.top - innerHeight * 0.45 : document.documentElement.scrollHeight - innerHeight;
    for (let i = 0; i <= stops.length; i++) {
      const to = i < stops.length ? Math.max(Math.min(stops[i], leave - 1), from + 1) : Math.max(leave, from + 1);
      if (y < to) return dwell(i + Math.max((y - from) / (to - from), 0));
      from = to;
    }
    return stops.length + 1;
  };

  /**
   * Moves the two clocks. `act` waits at a section until its last exchange is over, and the section's clock starts
   * from the side the page came from.
   */
  const wind = (dt: number) => {
    const goal = readAct();
    const n = Math.min(Math.max(Math.round(world.act), 0), ACTS.length - 1);
    const end = BOUTS[n].beats + 1;
    if (Math.abs(world.act - n) > 0.008) {
      bout.open = false;
      bout.move = null;
      bout.ease = 0;
      bout.act = n;
      bout.beat = world.act < n ? 0 : end;
      world.act = damp(world.act, goal, 6, dt);
      return;
    }
    if (bout.act !== n) {
      bout.act = n;
      bout.beat = goal > n ? end : 0;
    }
    bout.open = true;
    // Both ends of a section look the same, so leaving goes to whichever is nearer in time.
    const leaving = Math.abs(goal - n) > 1e-4;
    let to = leaving ? (goal < n ? 0 : beats[n].length ? end : bout.beat <= 0.002 ? 0 : end) : readBeat(n);
    const alone = !leaving && idle > 0.25;
    if (alone) to = Math.round(to);
    const from = bout.beat;
    const way = to - from;
    // Left alone, an exchange plays at its own speed. Otherwise the scrollbar drags it along.
    const most = alone ? 0.75 * dt : Infinity;
    const go = Math.sign(way) * Math.min(Math.abs(way), Math.max(Math.abs(way) * (1 - Math.exp(-7 * dt)), 0.25 * dt), most);
    bout.beat += go;
    if (way > 0) for (const hit of BOUTS[n].hits) if (from < hit.beat && bout.beat >= hit.beat) clash(hit.at, hit.power);
    bout.ease = damp(bout.ease, leaving ? 0 : 1, leaving ? 9 : 1.6, dt);
    const parked = leaving && bout.ease < 0.02 && (bout.beat <= 0.002 || bout.beat >= end - 0.002);
    world.act = damp(world.act, parked ? goal : n, 6, dt);
    if (parked) world.act += Math.sign(goal - n) * 0.0085;
  };

  /** Everything the visitor's hands do. */
  const feel = (dt: number) => {
    for (const c of bout.clashes) c.since += dt;
    bout.stir = damp(bout.stir, 0, 0.9, dt);
    const { move } = bout;
    if (!move) return;
    move.since += dt;
    const { hit, lasts } = move.kind;
    if (hit && !move.struck && move.since >= hit.after) {
      move.struck = true;
      const { at } = hit.from === "hero" ? world.saga.hero : world.saga.foe;
      clash([at[0] + hit.at[0], at[1] + hit.at[1], at[2] + hit.at[2]], hit.power);
    }
    if (move.since > lasts) bout.move = null;
  };

  const scroll = (t: number) => lenis.raf(t * 1000);
  const step = (t: number) => {
    const dt = Math.min(Math.max(t - last, 0), 1 / 20);
    last = t;
    if (!world.paused) world.time += dt;
    world.dt = world.paused ? 0 : dt;
    idle = Math.abs(lenis.velocity) > 0.05 ? 0 : idle + dt;
    const frozen = held();
    if (frozen === null) wind(dt);
    const act = Math.min(frozen ?? world.act, ACTS.length - 1 - 1e-4);
    if (frozen !== null) {
      world.act = frozen;
      bout.act = Math.round(frozen);
      bout.beat = heldBeat();
      bout.open = Number.isInteger(frozen);
      bout.ease = 1;
    }
    sampleSaga(act, world.saga);
    feel(dt);
    sampleBout(world);
    HITS.forEach((hit, i) => {
      // Scrolling back takes the blow back. One that was already past when the page opened has long faded.
      const { since } = world.saga;
      if (act < hit.act - 0.03) since[i] = Infinity;
      else if (frozen !== null) since[i] = act < hit.act ? Infinity : Number.isInteger(frozen) ? 60 : act - hit.act;
      else if (since[i] !== Infinity) since[i] += dt;
      else if (act >= hit.act) since[i] = settled ? 0 : 60;
    });
    settled = true;
    world.day = sample(DAY_AT_ACT, frozen ?? act);
    world.weave = 0.25 + 0.75 * (act / (ACTS.length - 1));
    speed = damp(speed, Math.min(Math.abs(lenis.velocity) / 40, 1), 4, dt);
    world.wind = damp(world.wind, 0.18 + 0.82 * speed, speed > world.wind ? 5 : 0.9, dt);
    world.pointer.x = damp(world.pointer.x, raw.x, 4, dt);
    world.pointer.y = damp(world.pointer.y, raw.y, 4, dt);
    world.signal = signalParam || damp(world.signal, signalTarget, 1.4, dt);
    for (const key of Object.keys(world.keys) as KeyName[]) {
      const until = pressed.get(key) ?? 0;
      world.keys[key] = damp(world.keys[key], t < until ? 1 : 0, 14, dt);
    }
    render(t);
  };
  gsap.ticker.add(scroll, false, true);
  gsap.ticker.add(step);
  gsap.ticker.lagSmoothing(0);

  return {
    dispatch(command) {
      if (command.type === "focus") world.focus = command.project;
      if (command.type === "press") pressed.set(command.key, last + 0.28);
      if (command.type === "light-signal") signalTarget = 1;
      if (command.type === "step") stepped = command.beat;
      if (command.type === "pull") bout.pull = command.amount;
      if (command.type === "pause") world.paused = command.on;
      if (command.type === "stroke") {
        bout.stir = Math.min(bout.stir + 0.22, 1);
        bout.strokes++;
      }
      if (command.type === "touch" && bout.open && !world.paused) {
        // A hand that sweeps over the list must not make them twitch: a move is seen through first.
        const { moves } = BOUTS[bout.act];
        if (moves.length && (!bout.move || bout.move.since > bout.move.kind.lasts * 0.6)) bout.move = { kind: moves[command.item % moves.length], item: command.item, since: 0, struck: false };
      }
    },
    /** A cut, not a ride: the fight must not whip past on the way to a section. */
    scrollTo(target) {
      cut?.kill();
      cut = gsap
        .timeline()
        .to(".page, .stage", { opacity: 0, duration: 0.22, ease: "power1.in" })
        .add(() => {
          lenis.scrollTo(target, { immediate: true });
          world.act = readAct();
          settled = false;
          world.cuts++;
          for (const c of bout.clashes) c.since = Infinity;
        })
        .to(".page, .stage", { opacity: 1, duration: 0.45, ease: "power1.out", clearProps: "opacity" });
    },
    stop() {
      cut?.kill();
      gsap.ticker.remove(scroll);
      gsap.ticker.remove(step);
      removeEventListener("pointermove", onPointer);
      observer.disconnect();
      lenis.destroy();
    },
  };
}
