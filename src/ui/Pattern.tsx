import { useEffect, useRef, useState } from "react";
import { jobs, profile } from "@/content/profile";
import { projects } from "@/content/projects";
import { External, Stitch } from "./cloth";
import { canMove, gsap, useGSAP } from "./motion";
import { Links } from "./Work";

/** Rows of project indexes, and the share of the cape each row takes. */
interface Layout {
  rows: { ids: number[]; share: number }[];
  /** Half the width at the shoulders and at the hem, as a share of the space. */
  neck: number;
  hem: number;
  sag: number;
  /** Where the centre back falls, as a share of the space. */
  centre: number;
}
const WIDE: Layout = {
  rows: [
    { ids: [0, 1], share: 28 },
    { ids: [2, 4], share: 25 },
    { ids: [3, 5, 6], share: 23 },
    { ids: [7, 8, 9, 10], share: 24 },
  ],
  neck: 0.19,
  hem: 0.375,
  sag: 26,
  centre: 0.475,
};
const NARROW: Layout = {
  rows: [
    { ids: [0], share: 15 },
    { ids: [1], share: 14 },
    { ids: [2], share: 14 },
    { ids: [4], share: 14 },
    { ids: [3, 5], share: 11 },
    { ids: [6, 7], share: 11 },
    { ids: [8, 9], share: 11 },
    { ids: [10], share: 10 },
  ],
  neck: 0.38,
  hem: 0.485,
  sag: 12,
  centre: 0.5,
};

type Point = [number, number];
const line = (points: Point[]) => points.map(([x, y]) => `${x.toFixed(1)} ${y.toFixed(1)}`).join("L");
const CUT = 7;
/** Cloth left outside the stitching at the edge of the cape. */
const ALLOWANCE = 9;

function draft(width: number, height: number, { rows, neck, hem, sag, centre }: Layout) {
  const pad = 14;
  const tall = height - pad * 2 - sag;
  const half = (v: number) => width * (neck + (hem - neck) * v ** 0.86);
  const at = (u: number, v: number): Point => [width * centre + u * half(v), pad + v * tall + sag * (1 - u * u)];
  const across = (v: number, from = -1, to = 1) => Array.from({ length: 17 }, (_, i) => at(from + ((to - from) * i) / 16, v));
  const down = (u: number, from: number, to: number) => Array.from({ length: 25 }, (_, i) => at(u, from + ((to - from) * i) / 24));

  const gaps = CUT * (rows.length - 1);
  const total = rows.reduce((sum, r) => sum + r.share, 0);
  let v = 0;
  const panels = rows.flatMap(({ ids, share }, r) => {
    const top = v + (r ? 0 : ALLOWANCE / tall);
    const bottom = v + ((share / total) * (tall - gaps)) / tall - (r === rows.length - 1 ? ALLOWANCE / tall : 0);
    const gap = r === rows.length - 1 ? 0 : CUT / tall;
    v = bottom + gap;
    return ids.map((id, i) => {
      const inset = CUT / 2 / half(top);
      const edge = ALLOWANCE / half(top);
      const from = -1 + (2 * i) / ids.length + (i ? inset : edge);
      const to = -1 + (2 * (i + 1)) / ids.length - (i < ids.length - 1 ? inset : edge);
      const upper = across(top, from, to);
      const lower = across(bottom, from, to);
      const left = down(from, top, bottom);
      const right = down(to, top, bottom);
      const x = Math.max(...left.map((p) => p[0]));
      const y = Math.max(...upper.map((p) => p[1]));
      return {
        id,
        path: `M${line(upper)}L${line(right)}L${line([...lower].reverse())}L${line([...left].reverse())}Z`,
        box: { left: x, top: y, width: Math.min(...right.map((p) => p[0])) - x, height: Math.min(...lower.map((p) => p[1])) - y },
      };
    });
  });
  const outline = `M${line(across(0))}L${line(down(1, 0, 1))}L${line(across(1).reverse())}L${line(down(-1, 0, 1).reverse())}Z`;
  const grain = `M${line(down(-1, 0.94, 0.62).map(([x, y]): Point => [x - 22, y]))}`;
  return { panels, outline, grain };
}

function Cape() {
  const ref = useRef<HTMLDivElement>(null);
  const [size, setSize] = useState<{ width: number; height: number } | null>(null);
  useEffect(() => {
    if (!ref.current) return;
    const observer = new ResizeObserver(([entry]) => setSize({ width: entry.contentRect.width, height: entry.contentRect.height }));
    observer.observe(ref.current);
    return () => observer.disconnect();
  }, []);
  const drawn = size !== null;
  const wide = drawn && size.width >= 1000;
  const cape = drawn ? draft(size.width, size.height, wide ? WIDE : NARROW) : null;

  useGSAP(
    () => {
      if (!drawn || !canMove()) return;
      gsap
        .timeline({ defaults: { ease: "expo.out" } })
        .from(ref.current, { scaleX: 0.16, duration: 0.9 })
        .from(".pattern-text", { opacity: 0, duration: 0.35, ease: "none" }, 0.3);
    },
    { scope: ref, dependencies: [drawn] },
  );

  return (
    <div className="pattern-cape" ref={ref}>
      {cape && (
        <>
          <svg aria-hidden width="100%" height="100%">
            <defs>
              <pattern id="crimson-weave" width="6" height="6" patternUnits="userSpaceOnUse">
                <path d="M0 0h6v6H0Z" fill="#a81029" />
                <path d="M0 1.5h3.2M3 4.5h3.2" stroke="#fff" strokeOpacity="0.09" strokeWidth="2.1" />
              </pattern>
            </defs>
            <path className="allowance" d={cape.outline} />
            {cape.panels.map(({ id, path }) => (
              <path key={id} className={projects[id].thread ? "piece main" : "piece"} d={path} />
            ))}
            {wide && (
              <>
                <defs>
                  <marker id="grain-end" viewBox="0 0 10 10" refX="8" refY="5" markerWidth="8" markerHeight="8" orient="auto-start-reverse">
                    <path d="M0 0 10 5 0 10Z" fill="var(--night-indigo)" />
                  </marker>
                </defs>
                <path className="grain" id="grain" d={cape.grain} markerStart="url(#grain-end)" markerEnd="url(#grain-end)" />
                <text dy="-9"><textPath href="#grain" startOffset="50%" textAnchor="middle">grain</textPath></text>
              </>
            )}
          </svg>
          <ol className="pattern-text">
            {cape.panels.map(({ id, box }) => {
              const project = projects[id];
              return (
                <li key={id} className={project.thread ? "main" : undefined} style={box}>
                  <strong>{project.title}</strong>
                  <span>{project.tagline}</span>
                  <p className="links"><Links project={project} /></p>
                </li>
              );
            })}
          </ol>
        </>
      )}
    </div>
  );
}

/** The recruiter's view: the whole cape on one sheet of pattern paper. */
export function Pattern({ open, onClose }: { open: boolean; onClose: () => void }) {
  const ref = useRef<HTMLDialogElement>(null);
  useEffect(() => {
    const dialog = ref.current;
    if (open && !dialog?.open) dialog?.showModal();
    if (!open && dialog?.open) dialog.close();
  }, [open]);

  return (
    <dialog className="pattern" ref={ref} onClose={onClose} aria-labelledby="pattern-title" data-lenis-prevent>
      {open && (
        <div className="sheet">
          <header>
            <h2 id="pattern-title">{profile.name}</h2>
            <p>
              {profile.role} at {profile.employer}. {profile.place}.
            </p>
            <ul aria-label="Experience">
              {jobs.map((job) => (
                <li key={job.org}>
                  <strong>{job.org}</strong>
                  {job.role.split(",")[0]}, {job.from} to {job.to}
                </li>
              ))}
            </ul>
          </header>
          <button type="button" className="fold" onClick={onClose}>
            Fold it up <kbd>Esc</kbd>
          </button>
          <Cape />
          <aside className="care cloth" aria-label="Resume and contact">
            <Stitch />
            <a className="link resume" href={profile.resume} target="_blank" rel="noreferrer">Resume (PDF)</a>
            <p>{profile.education.degree}, {profile.education.years}</p>
            <a className="link" href={`mailto:${profile.email}`}>{profile.email}</a>
            <p className="links">
              <External href={profile.github}>GitHub</External>
              <External href={profile.linkedin}>LinkedIn</External>
            </p>
          </aside>
        </div>
      )}
    </dialog>
  );
}
