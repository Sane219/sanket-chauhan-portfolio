import { Component, lazy, Suspense, useCallback, useEffect, useRef, useState, type ReactNode } from "react";
import { startDriver, type Driver } from "./scene/driver";
import { createWorld, type Command, type Tier } from "./scene/world";
import { Page } from "./ui/Page";

const Stage = lazy(() => import("./scene/Stage"));

type StageState = { kind: "still" } | { kind: "loading"; tier: Tier } | { kind: "live"; tier: Tier };

function pickTier(): Tier | null {
  if (matchMedia("(prefers-reduced-motion: reduce)").matches) return null;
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

export default function App() {
  const [stage, setStage] = useState<StageState>({ kind: "still" });
  const [world, setWorld] = useState(() => createWorld("lite"));
  const driver = useRef<Driver | null>(null);
  /** Supplied by the lazy 3D chunk, so three.js stays out of the first download. */
  const render = useRef<(seconds: number) => void>(() => {});

  useEffect(() => {
    const tier = pickTier();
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
      <Page live={stage.kind === "live"} dispatch={dispatch} scrollTo={scrollTo} />
    </>
  );
}
