import { useEffect, useRef } from "react";
import { projects, type Project } from "@/content/projects";
import { latestCommit } from "@/content/repos";
import { Backdrop } from "./Backdrop";
import { External, Stitch, type Dispatch } from "./cloth";
import { Unravel } from "./Unravel";

const indexed = projects.map((project, index) => ({ project, index }));
const featured = indexed.filter(({ project }) => project.thread);
const others = indexed.filter(({ project }) => !project.thread);
const DYES = ["crimson", "indigo", "", "violet"];

export const Links = ({ project }: { project: Project }) => (
  <>
    <External href={project.repo}>
      Code<span className="sr"> for {project.title}</span>
    </External>
    {project.live && (
      <External href={project.live}>
        Demo<span className="sr"> of {project.title}</span>
      </External>
    )}
  </>
);

const Scene = ({ project, index, dye, dispatch }: { project: Project; index: number; dye: string; dispatch: Dispatch }) => (
  <article className="scene" data-beat data-project={index} aria-labelledby={`project-${index}`}>
    <Unravel project={project} dye={dye} onPull={(amount) => dispatch({ type: "pull", amount })} onTouch={() => dispatch({ type: "touch", item: index })}>
      <h3 id={`project-${index}`}>{project.title}</h3>
      <p className="tagline">{project.tagline}</p>
      <p className="about">{project.description}</p>
      <p className="tools">{project.stack.join(", ")}</p>
      <p className="links">
        <Links project={project} />
      </p>
      <p className="commit">Last commit {latestCommit(project.slug)?.date}</p>
    </Unravel>
  </article>
);

export function Work({ dispatch }: { dispatch: Dispatch }) {
  const ref = useRef<HTMLElement>(null);
  useEffect(() => {
    let current = -1;
    const observer = new IntersectionObserver(
      (entries) => {
        const left = entries.some((e) => !e.isIntersecting && Number((e.target as HTMLElement).dataset.project) === current);
        const entered = entries.find((e) => e.isIntersecting);
        if (!entered && !left) return;
        current = entered ? Number((entered.target as HTMLElement).dataset.project) : -1;
        dispatch({ type: "focus", project: current });
      },
      { rootMargin: "-50% 0px -50% 0px" },
    );
    ref.current?.querySelectorAll(".scene").forEach((scene) => observer.observe(scene));
    return () => observer.disconnect();
  }, [dispatch]);
  const clear = () => dispatch({ type: "focus", project: -1 });
  return (
    <section data-act="work" id="projects" className="work" ref={ref} tabIndex={-1} aria-labelledby="work-title">
      <Backdrop act="work" />
      <h2 id="work-title" className="tape cloth gold">Projects</h2>
      {featured.map(({ project, index }, i) => (
        <Scene key={project.slug} project={project} index={index} dye={DYES[i]} dispatch={dispatch} />
      ))}
      <div className="others cloth" data-beat>
        <Stitch />
        <h3>More projects</h3>
        <ul onPointerLeave={clear} onBlur={clear}>
          {others.map(({ project, index }) => {
            const focus = () => {
              dispatch({ type: "focus", project: index });
              dispatch({ type: "touch", item: index });
            };
            return (
              <li key={project.slug} onPointerEnter={focus} onFocus={focus}>
                <h4>{project.title}</h4>
                <p>{project.tagline}</p>
                <span className="lang">{project.language}</span>
                <span className="links">
                  <Links project={project} />
                </span>
              </li>
            );
          })}
        </ul>
      </div>
    </section>
  );
}
