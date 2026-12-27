import { useCallback, useEffect, useRef, useState } from "react";
import { profile } from "@/content/profile";
import type { Command } from "@/scene/world";
import { Dawn } from "./Dawn";
import { Gap } from "./Gap";
import { useHand, useTuck } from "./hand";
import { Pattern } from "./Pattern";
import { Powers } from "./Powers";
import { Signal } from "./Signal";
import { Story } from "./Story";
import { Work } from "./Work";

export interface PageProps {
  /** True once the 3D scene is drawing. The page must stand on its own without it. */
  live: boolean;
  /** True when the 3D scene is running or on its way, so the page makes room for the fight. */
  story: boolean;
  dispatch: (command: Command) => void;
  scrollTo: (target: string) => void;
  /** Switches the whole site to the hacker theme. */
  onNight: () => void;
}

/** Where each live key leads. R opens the resume, the others travel down the page. */
const ROUTES = { p: { key: "P", target: "#projects" }, c: { key: "C", target: "#contact" } } as const;
export type Route = keyof typeof ROUTES;

/** Other projects share this origin, so the key carries the site name. */
const SHORTCUTS = "sanket-chauhan-portfolio:shortcuts";
/** Set to "paused" when the visitor stopped motion that runs by itself. Both themes read it. */
const MOTION = "sanket-chauhan-portfolio:motion";
/** The same condition that shows the hint, so nobody meets a shortcut they cannot see or switch off. */
const KEYBOARD = "(pointer: fine) and (min-width: 760px)";

export function Page({ live, story, dispatch, scrollTo, onNight }: PageProps) {
  const [flat, setFlat] = useState(false);
  const [shortcuts, setShortcuts] = useState(true);
  const [paused, setPaused] = useState(false);
  const main = useRef<HTMLElement>(null);
  const header = useRef<HTMLElement>(null);
  useHand(main);
  useTuck(main, header);

  useEffect(() => {
    if (!story) return;
    try {
      if (localStorage.getItem(MOTION) !== "paused") return;
    } catch {
      return;
    }
    setPaused(true);
    dispatch({ type: "pause", on: true });
  }, [story, dispatch]);
  const pause = (on: boolean) => {
    setPaused(on);
    dispatch({ type: "pause", on });
    try {
      if (on) localStorage.setItem(MOTION, "paused");
      else localStorage.removeItem(MOTION);
    } catch {
      // Storage is blocked: the choice lasts for this visit.
    }
  };

  useEffect(() => {
    try {
      setShortcuts(localStorage.getItem(SHORTCUTS) !== "off");
    } catch {
      // Storage is blocked: shortcuts stay on for this visit.
    }
  }, []);
  const chooseShortcuts = (on: boolean) => {
    setShortcuts(on);
    try {
      localStorage.setItem(SHORTCUTS, on ? "on" : "off");
    } catch {
      // Storage is blocked: the choice lasts for this visit.
    }
  };

  const go = useCallback(
    (route: Route) => {
      const { key, target } = ROUTES[route];
      // Closing hands focus back to the button, so it has to happen before the section takes it.
      main.current?.querySelector("dialog")?.close();
      dispatch({ type: "press", key });
      scrollTo(target);
      main.current?.querySelector<HTMLElement>(target)?.focus({ preventScroll: true });
    },
    [dispatch, scrollTo],
  );

  useEffect(() => {
    if (!shortcuts) return;
    const onKey = (e: KeyboardEvent) => {
      if (!matchMedia(KEYBOARD).matches || e.metaKey || e.ctrlKey || e.altKey || e.repeat) return;
      if (e.target instanceof Element && e.target.closest("input, textarea, select, [contenteditable]")) return;
      const key = e.key.toLowerCase();
      if (key === "r") {
        dispatch({ type: "press", key: "R" });
        window.open(profile.resume, "_blank", "noopener");
      } else if (key === "p" || key === "c") go(key);
    };
    addEventListener("keydown", onKey);
    return () => removeEventListener("keydown", onKey);
  }, [dispatch, go, shortcuts]);

  const travel = (route: Route) => (e: React.MouseEvent) => {
    e.preventDefault();
    go(route);
  };
  const skip = (e: React.MouseEvent, target: string) => {
    e.preventDefault();
    scrollTo(target);
    main.current?.querySelector<HTMLElement>(target)?.focus({ preventScroll: true });
  };
  const pressResume = () => dispatch({ type: "press", key: "R" });

  return (
    <main className="page" data-live={live} data-story={story} ref={main}>
      <header className="nav cloth" ref={header}>
        <nav aria-label="Main">
          <a className="link" href={profile.resume} target="_blank" rel="noreferrer" onClick={pressResume}>Resume</a>
          <a className="link" href="#projects" onClick={travel("p")}>Projects</a>
          <a className="link" href="#contact" onClick={travel("c")}>Contact</a>
        </nav>
        <button type="button" className="flat-button" aria-haspopup="dialog" onClick={() => setFlat(true)}>
          <svg viewBox="0 0 20 20" width="18" height="18" aria-hidden>
            <path d="M7 2.5h6l5 14.5c-5 1.6-11 1.6-16 0Z" fill="none" stroke="currentColor" strokeWidth="1.7" strokeLinejoin="round" />
            <path d="M10 5v11" stroke="currentColor" strokeWidth="1.7" strokeDasharray="2.4 2" />
          </svg>
          <b><span>Lay it </span>flat</b>
        </button>
        {story && (
          <button type="button" className="pause-button" onClick={() => pause(!paused)} aria-label={paused ? "Play motion" : "Pause motion"} title={paused ? "Play motion" : "Pause motion"}>
            <svg viewBox="0 0 20 20" width="18" height="18" aria-hidden>
              {paused ? <path d="M6 3.5v13l10.5-6.5Z" fill="currentColor" /> : <path d="M5 3.5h3.6v13H5zM11.4 3.5H15v13h-3.6z" fill="currentColor" />}
            </svg>
          </button>
        )}
        <button type="button" className="night-button" onClick={onNight} title="Hacker mode">
          <svg viewBox="0 0 20 20" width="17" height="17" aria-hidden>
            <path d="M16.8 12.4A7.4 7.4 0 0 1 7.6 3.2a7.4 7.4 0 1 0 9.2 9.2Z" fill="currentColor" />
          </svg>
          <b>Hacker<span> mode</span></b>
        </button>
      </header>
      <Dawn onResume={pressResume} onProjects={travel("p")} shortcuts={shortcuts} onShortcuts={chooseShortcuts} />
      <Gap says="This is Null. It breaks keyboards." next="#story" onSkip={skip} />
      <Story dispatch={dispatch} />
      <Gap says="He hits back." next="#powers" onSkip={skip} />
      <Powers dispatch={dispatch} />
      <Gap says="Null tears a thread out of the cape." next="#projects" onSkip={skip} />
      <Work dispatch={dispatch} />
      <Gap says="One thread is enough to tie it up." next="#contact" onSkip={skip} />
      <Signal dispatch={dispatch} />
      <Pattern open={flat} onClose={() => setFlat(false)} />
    </main>
  );
}
