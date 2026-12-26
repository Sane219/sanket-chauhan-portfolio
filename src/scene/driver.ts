import gsap from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";
import Lenis from "lenis";
import { HITS, sampleSaga } from "./saga";
import { ACTS, type Command, type KeyName, type World } from "./world";

gsap.registerPlugin(ScrollTrigger);

const DAY_AT_ACT = [0, 0.22, 0.42, 0.72, 1];

/** Dev only: `?act=2.5` holds one moment of the story for screenshots. Read every frame, so `history` can change it. */
const held = () => {
  const act = import.meta.env.DEV ? new URLSearchParams(location.search).get("act") : null;
  return act === null ? null : Number(act);
};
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
    ScrollTrigger.refresh();
  };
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

  const scroll = (t: number) => lenis.raf(t * 1000);
  const step = (t: number) => {
    const dt = Math.min(Math.max(t - last, 0), 1 / 20);
    last = t;
    world.time = t;
    world.dt = dt;
    const frozen = held();
    world.act = damp(world.act, readAct(), 6, dt);
    const act = Math.min(frozen ?? world.act, ACTS.length - 1 - 1e-4);
    if (frozen !== null) world.act = frozen;
    sampleSaga(act, world.saga);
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
      if (command.type === "press") pressed.set(command.key, world.time + 0.28);
      if (command.type === "light-signal") signalTarget = 1;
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
