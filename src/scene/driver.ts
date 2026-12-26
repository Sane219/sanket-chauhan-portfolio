import gsap from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";
import Lenis from "lenis";
import { ACTS, type Command, type KeyName, type World } from "./world";

gsap.registerPlugin(ScrollTrigger);

const DAY_AT_ACT = [0, 0.22, 0.42, 0.72, 1];

/** Dev only: `?act=2.5` holds one moment of the story for screenshots. */
const actParam = import.meta.env.DEV ? new URLSearchParams(location.search).get("act") : null;
const frozen = actParam === null ? null : Number(actParam);
/** Dev only: `?signal=1` holds the brightness of the night signal. */
const signalParam = import.meta.env.DEV ? Number(new URLSearchParams(location.search).get("signal")) : 0;

const damp = (from: number, to: number, rate: number, dt: number) =>
  from + (to - from) * (1 - Math.exp(-rate * dt));

const sample = (stops: number[], t: number) => {
  const i = Math.min(Math.floor(t), stops.length - 2);
  return stops[i] + (stops[i + 1] - stops[i]) * (t - i);
};

/** Reads section positions so the story follows the real layout at any height. */
const measureActs = () =>
  ACTS.map((act) => {
    const el = document.querySelector<HTMLElement>(`[data-act="${act}"]`);
    return el ? el.getBoundingClientRect().top + window.scrollY : 0;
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
  let tops = measureActs();
  let raw = { x: 0, y: 0 };
  let speed = 0;
  let last = 0;
  let signalTarget = 0;
  const pressed = new Map<KeyName, number>();

  const remeasure = () => {
    tops = measureActs();
  };
  const observer = new ResizeObserver(remeasure);
  observer.observe(document.body);
  const onPointer = (e: PointerEvent) => {
    raw = { x: (e.clientX / innerWidth) * 2 - 1, y: 1 - (e.clientY / innerHeight) * 2 };
  };
  addEventListener("pointermove", onPointer, { passive: true });
  lenis.on("scroll", ScrollTrigger.update);

  const readAct = () => {
    const y = window.scrollY + innerHeight * 0.35;
    for (let i = tops.length - 1; i > 0; i--) {
      if (y >= tops[i]) return i === tops.length - 1 ? i : i + smooth((y - tops[i]) / (tops[i + 1] - tops[i]));
    }
    return smooth(y / Math.max(tops[1], 1));
  };
  /** Holds each scene for most of its section, then travels to the next one. */
  const smooth = (t: number) => {
    const u = Math.min(Math.max((t - 0.55) / 0.45, 0), 1);
    return u * u * (3 - 2 * u);
  };

  const scroll = (t: number) => lenis.raf(t * 1000);
  const step = (t: number) => {
    const dt = Math.min(Math.max(t - last, 0), 1 / 20);
    last = t;
    world.time = t;
    world.dt = dt;
    world.act = damp(world.act, readAct(), 3.2, dt);
    const act = Math.min(frozen ?? world.act, ACTS.length - 1 - 1e-4);
    if (frozen !== null) world.act = frozen;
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
    scrollTo: (target) => lenis.scrollTo(target, { duration: 1.6 }),
    stop() {
      gsap.ticker.remove(scroll);
      gsap.ticker.remove(step);
      removeEventListener("pointermove", onPointer);
      observer.disconnect();
      lenis.destroy();
    },
  };
}
