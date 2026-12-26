import type { MouseEvent } from "react";
import { profile } from "@/content/profile";
import { Backdrop } from "./Backdrop";
import { Stitch, useMagnet } from "./cloth";
import { Loom } from "./Loom";

const words = profile.name.split(" ");

export function Dawn({ onResume, onProjects }: { onResume: () => void; onProjects: (e: MouseEvent) => void }) {
  const resume = useMagnet<HTMLAnchorElement>();
  const projects = useMagnet<HTMLAnchorElement>();
  return (
    <section data-act="dawn" id="top" className="dawn">
      <Backdrop act="dawn" />
      <div className="first">
        <Loom words={words} />
        <div className="intro cloth">
          <Stitch />
          <p className="pitch">
            {profile.role} at {profile.employer}, building inference services, LLM agents and the interfaces around them.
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
            Or press <kbd>R</kbd>, <kbd>P</kbd> or <kbd>C</kbd> for resume, projects and contact.
          </p>
        </div>
      </div>
    </section>
  );
}
