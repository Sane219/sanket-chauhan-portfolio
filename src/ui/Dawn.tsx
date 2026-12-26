import type { MouseEvent } from "react";
import { profile } from "@/content/profile";
import { Backdrop } from "./Backdrop";
import { Stitch, useMagnet } from "./cloth";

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
  return (
    <section data-act="dawn" id="top" className="dawn">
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
          <svg className="cue-thread" viewBox="0 0 60 600" preserveAspectRatio="none" aria-hidden>
            <path d="M30 0c0 60-22 80-22 150s44 90 44 170-30 90-30 160 8 80 8 120" />
          </svg>
        </div>
      </div>
    </section>
  );
}
