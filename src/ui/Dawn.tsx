import { useRef, type MouseEvent } from "react";
import { profile } from "@/content/profile";
import { Backdrop } from "./Backdrop";
import { Stitch, useMagnet } from "./cloth";
import { gsap, MOVES, useGSAP } from "./motion";

/** The gold thread that leaves the hem and leads down into the fight, in px. */
const THREAD = "M30 0C30 60 6 84 10 140S52 220 48 290 24 350 30 420";

const words = profile.name.split(" ");

interface DawnProps {
  onResume: () => void;
  onProjects: (e: MouseEvent) => void;
  shortcuts: boolean;
  onShortcuts: (on: boolean) => void;
}

export function Dawn({ onResume, onProjects, shortcuts, onShortcuts }: DawnProps) {
  const resume = useMagnet<HTMLAnchorElement>();
  const projects = useMagnet<HTMLAnchorElement>();
  const ref = useRef<HTMLElement>(null);
  useGSAP(
    () => {
      const mm = gsap.matchMedia();
      mm.add(MOVES, () => {
        // Scrolling sews: the needle runs ahead, and both are gone before the hem reaches the header.
        gsap
          .timeline({ defaults: { ease: "none" }, scrollTrigger: { trigger: ref.current, start: 0, end: () => innerHeight * 0.78, scrub: 0.3, invalidateOnRefresh: true } })
          .fromTo(".cue-thread", { "--sewn": 12 }, { "--sewn": 100, duration: 0.7 })
          .to(".cue-thread", { opacity: 0, duration: 0.2 }, 0.8);
      });
    },
    { scope: ref },
  );
  return (
    <section data-act="dawn" id="top" className="dawn" ref={ref}>
      <Backdrop act="dawn" />
      <div className="first">
        <h1 className="name">
          {words.map((word) => (
            <span key={word}>{word} </span>
          ))}
        </h1>
        <div className="hem cloth">
          <p className="pitch">
            {profile.role} at {profile.employer}. I build Coot AI: agents, voice and local models that run on your own machine.
          </p>
          <div className="actions">
            <a ref={resume} className="button fabric cloth crimson" href={profile.resume} target="_blank" rel="noreferrer" onClick={onResume}>
              <Stitch />
              Resume
            </a>
            <a ref={projects} className="button stone" href="#projects" onClick={onProjects}>
              <span>Projects</span>
            </a>
          </div>
          <p className="keys">
            {shortcuts ? (
              <>Or press <kbd>R</kbd>, <kbd>P</kbd> or <kbd>C</kbd>. </>
            ) : (
              "Key shortcuts are off. "
            )}
            <button type="button" className="link" onClick={() => onShortcuts(!shortcuts)}>
              {shortcuts ? "Turn off" : "Turn on"}<span className="sr"> key shortcuts for resume, projects and contact</span>
            </button>
          </p>
          <p className="cue">Scroll for the fight</p>
          <div className="cue-thread" aria-hidden>
            <svg width="60" height="420">
              <path d={THREAD} pathLength="100" />
              <path className="ply" d={THREAD} pathLength="100" />
            </svg>
            <svg className="cue-needle" viewBox="0 0 64 12" width="64" height="12" style={{ offsetPath: `path("${THREAD}")` }}>
              <path d="M1 6C14 2.4 36 3.4 63 6 36 8.6 14 9.6 1 6Z" />
              <path d="M6 6h9" />
            </svg>
          </div>
        </div>
      </div>
    </section>
  );
}
