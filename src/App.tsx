import { Component, lazy, Suspense, useCallback, useEffect, useLayoutEffect, useRef, useState, type ReactNode } from "react";
import { gsap } from "gsap";
import Night from "./night/Night";
import { startDriver, type Driver } from "./scene/driver";
import { createWorld, type Command, type Tier } from "./scene/world";
import { Page } from "./ui/Page";

const Stage = lazy(() => import("./scene/Stage"));

type Theme = "day" | "night";
/** Other projects share this origin, so the key carries the site name. */
const THEME = "sanket-chauhan-portfolio:theme";
const stillness = () => matchMedia("(prefers-reduced-motion: reduce)").matches;

type StageState = { kind: "still" } | { kind: "loading"; tier: Tier } | { kind: "live"; tier: Tier };

function pickTier(): Tier | null {
  const gl = document.createElement("canvas").getContext("webgl2", { failIfMajorPerformanceCaveat: true });
  if (!gl) return null;
  gl.getExtension("WEBGL_lose_context")?.loseContext();
  const small = matchMedia("(pointer: coarse)").matches || innerWidth < 760;
  return small || navigator.hardwareConcurrency <= 4 ? "lite" : "full";
}

/** A failed 3D chunk or shader must never take the page down with it. */
class StageBoundary extends Component<{ onError: () => void; children: ReactNode }, { failed: boolean }> {
  state = { failed: false };
  static getDerivedStateFromError = () => ({ failed: true });
  componentDidCatch(error: unknown) {
    console.error("3D scene stopped", error);
    this.props.onError();
  }
  render() {
    return this.state.failed ? null : this.props.children;
  }
}

function Day({ onNight }: { onNight: () => void }) {
  const [stage, setStage] = useState<StageState>({ kind: "still" });
  const [world, setWorld] = useState(() => createWorld("lite"));
  const driver = useRef<Driver | null>(null);
  /** Supplied by the lazy 3D chunk, so three.js stays out of the first download. */
  const render = useRef<(seconds: number) => void>(() => {});

  useEffect(() => {
    const tier = stillness() ? null : pickTier();
    if (!tier) return;
    const next = createWorld(tier);
    setWorld(next);
    setStage({ kind: "loading", tier });
    driver.current = startDriver(next, (t) => render.current(t));
    return () => {
      driver.current?.stop();
      driver.current = null;
    };
  }, []);

  const story = stage.kind !== "still";
  useEffect(() => {
    // Making room for the fight moved the section that the address points at.
    if (story && location.hash) document.getElementById(location.hash.slice(1))?.scrollIntoView();
  }, [story]);

  const dispatch = useCallback((c: Command) => driver.current?.dispatch(c), []);
  const scrollTo = useCallback((target: string) => {
    if (driver.current) driver.current.scrollTo(target);
    else document.querySelector(target)?.scrollIntoView();
  }, []);
  const fallBack = useCallback(() => {
    render.current = () => {};
    setStage({ kind: "still" });
  }, []);
  const ready = useCallback((draw: (seconds: number) => void) => {
    render.current = draw;
  }, []);
  const grounded = useCallback(() => {
    setStage((s) => (s.kind === "loading" ? { kind: "live", tier: s.tier } : s));
  }, []);

  return (
    <>
      {stage.kind !== "still" && (
        <div className="stage" data-live={stage.kind === "live"} aria-hidden>
          <StageBoundary onError={fallBack}>
            <Suspense fallback={null}>
              <Stage world={world} shown={stage.kind === "live"} onReady={ready} onGrounded={grounded} onLost={fallBack} />
            </Suspense>
          </StageBoundary>
        </div>
      )}
      <Page live={stage.kind === "live"} story={story} dispatch={dispatch} scrollTo={scrollTo} onNight={onNight} />
    </>
  );
}

type Change = { kind: "settled" } | { kind: "closing"; to: Theme } | { kind: "opening" };

/** Two identities, one engineer. Armoured shutters close over one and open on the other. */
export default function App() {
  const [theme, setTheme] = useState<Theme>("night");
  /** The prerendered page is the hacker theme asleep: no machine, and nothing read from the browser yet. */
  const [night, setNight] = useState<{ awake: boolean; tier: Tier | null; moving: boolean }>({ awake: false, tier: null, moving: true });
  const [change, setChange] = useState<Change>({ kind: "settled" });
  const shutters = useRef<HTMLDivElement>(null);

  const become = useCallback((to: Theme) => {
    if (to === "night") setNight({ awake: true, tier: pickTier(), moving: !stillness() });
    setTheme(to);
    try {
      localStorage.setItem(THEME, to);
    } catch {
      // Storage is blocked: the choice lasts for this visit.
    }
  }, []);

  useLayoutEffect(() => {
    let saved: string | null = null;
    try {
      saved = localStorage.getItem(THEME);
    } catch {
      // Storage is blocked: start in the hacker theme.
    }
    become(saved === "day" ? "day" : "night");
  }, [become]);

  const swap = useCallback(
    (to: Theme) => {
      if (stillness()) {
        history.replaceState(null, "", location.pathname);
        scrollTo(0, 0);
        become(to);
        return;
      }
      setChange((now) => (now.kind === "settled" ? { kind: "closing", to } : now));
    },
    [become],
  );
  const open = useCallback(() => setChange((now) => (now.kind === "closing" ? { kind: "opening" } : now)), []);

  useEffect(() => {
    const box = shutters.current;
    if (!box || change.kind === "settled") return;
    const slats = [...box.children];
    const away = (i: number) => (i < 8 ? -101 : 101);
    const from = { grid: [2, 8] as [number, number], from: "center" as const, amount: 0.22 };
    if (change.kind === "closing") {
      const { to } = change;
      const tl = gsap
        .timeline()
        .set(box, { visibility: "visible" })
        .fromTo(slats, { yPercent: away }, { yPercent: 0, duration: 0.46, ease: "power4.in", stagger: from })
        .add(() => {
          history.replaceState(null, "", location.pathname);
          scrollTo({ top: 0, behavior: "instant" });
          become(to);
        });
      // Daylight has a still frame ready at once. The machine reports in, but nobody waits for it for ever.
      const limit = setTimeout(open, to === "day" ? 1100 : 5000);
      return () => {
        clearTimeout(limit);
        tl.kill();
      };
    }
    const tl = gsap
      .timeline({ onComplete: () => setChange({ kind: "settled" }) })
      .to(slats, { yPercent: away, duration: 0.7, ease: "expo.inOut", stagger: from }, 0.12)
      .set(box, { visibility: "hidden" });
    return () => void tl.kill();
  }, [change, become, open]);

  return (
    <>
      {theme === "day" ? (
        <Day onNight={() => swap("night")} />
      ) : (
        <Night key={night.awake ? "awake" : "asleep"} {...night} onReady={open} onLeave={() => swap("day")} />
      )}
      <div className="shutters" ref={shutters} aria-hidden>
        {Array.from({ length: 16 }, (_, i) => <i key={i} />)}
      </div>
    </>
  );
}
