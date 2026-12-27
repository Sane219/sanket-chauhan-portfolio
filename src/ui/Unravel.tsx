import { useMemo, useRef, useState, type CSSProperties, type PointerEvent, type ReactNode } from "react";
import corpus from "@/content/corpus.json";
import type { Project } from "@/content/projects";
import { Crease, Stitch } from "./cloth";
import { canMove, gsap, MOVES, useGSAP } from "./motion";

type Line = { file: string; line: string };
const source: Record<string, Line[] | undefined> = corpus;
const ROWS = 14;
/** Rows that are part-way out of the cloth at any moment. */
const LOOSE = 3;
/** Pointer travel, in px, that pulls the whole panel apart. */
const REACH = 260;
/** Letting go past this share of the way finishes the job. Before it, the cloth goes back. */
const ENOUGH = 0.4;

const linesOf = (project: Project) =>
  (source[project.slug.split("/")[1]] ?? []).filter(({ line }) => line.length > 22 && line.length < 58).slice(0, ROWS);

/** A cloth panel whose rows can be pulled out, leaving the code they are woven from. */
interface UnravelProps {
  project: Project;
  dye: string;
  /** How far the visitor has pulled it apart, 0..1. The weaving on arrival does not count. */
  onPull: (amount: number) => void;
  onTouch: () => void;
  children: ReactNode;
}

export function Unravel({ project, dye, onPull, onTouch, children }: UnravelProps) {
  const root = useRef<HTMLDivElement>(null);
  const front = useRef<HTMLDivElement>(null);
  const tag = useRef<HTMLButtonElement>(null);
  const yarn = useRef<SVGPathElement>(null);
  const pull = useRef({ amount: 0, x: 0, y: 0 });
  const grab = useRef<{ x: number; y: number; moved: boolean } | null>(null);
  const [open, setOpen] = useState(false);
  const lines = useMemo(() => linesOf(project), [project]);

  const paint = () => {
    const { amount, x, y } = pull.current;
    const reached = amount * (ROWS + LOOSE);
    root.current?.querySelectorAll<HTMLElement>("[data-row]").forEach((el) => {
      const fromHem = ROWS - 1 - Number(el.dataset.row);
      el.style.setProperty("--out", String(gsap.utils.clamp(0, 1, (reached - fromHem) / LOOSE)));
    });
    if (front.current) front.current.style.clipPath = `inset(0 0 ${Math.min(reached / ROWS, 1) * 100}% 0)`;
    if (tag.current) tag.current.style.transform = `translate(${x}px, ${y}px) rotate(${x * 0.04}deg)`;
    yarn.current?.setAttribute("d", `M0 0C${x * 0.1} ${22 + y * 0.7} ${14 + x * 0.6} ${y * 0.4 + 8} ${14 + x} ${34 + y}`);
  };

  const { contextSafe } = useGSAP(
    () => {
      paint();
      const mm = gsap.matchMedia();
      mm.add(MOVES, () => {
        gsap.fromTo(
          pull.current,
          { amount: 1 },
          { amount: 0, duration: 1.3, ease: "power2.inOut", onUpdate: paint, scrollTrigger: { trigger: root.current, start: "top 72%", once: true } },
        );
      });
    },
    { scope: root },
  );

  const settle = contextSafe((amount: number) => {
    gsap.killTweensOf(pull.current);
    if (!canMove()) {
      Object.assign(pull.current, { amount, x: 0, y: 0 });
      paint();
      return;
    }
    const tell = () => {
      paint();
      onPull(pull.current.amount);
    };
    gsap.to(pull.current, { amount, duration: amount ? 1.1 : 0.9, ease: "power2.inOut", onUpdate: tell });
    gsap.to(pull.current, { x: 0, y: 0, duration: 1, ease: "elastic.out(1, 0.45)", onUpdate: paint });
  });

  const onDown = (e: PointerEvent<HTMLButtonElement>) => {
    if (e.button !== 0) return;
    e.currentTarget.setPointerCapture(e.pointerId);
    gsap.killTweensOf(pull.current);
    grab.current = { x: e.clientX, y: e.clientY, moved: false };
  };
  const onMove = (e: PointerEvent) => {
    if (!grab.current || !e.buttons) return;
    const x = e.clientX - grab.current.x;
    const y = e.clientY - grab.current.y;
    const far = Math.hypot(x, y);
    if (far > 6) grab.current.moved = true;
    if (!grab.current.moved) return;
    Object.assign(pull.current, { x, y, amount: Math.abs((open ? 1 : 0) - Math.min(far / REACH, 1)) });
    paint();
    onPull(pull.current.amount);
  };
  const onUp = () => {
    if (!grab.current?.moved) return;
    const next = open ? pull.current.amount > 1 - ENOUGH : pull.current.amount > ENOUGH;
    setOpen(next);
    settle(next ? 1 : 0);
  };
  const onCancel = () => {
    grab.current = null;
    settle(open ? 1 : 0);
  };
  /** The tag gives a little under the pointer, so it is clear that it can be pulled. */
  const tug = contextSafe((e: PointerEvent, on: boolean) => {
    if (e.pointerType === "touch" || grab.current || !canMove()) return;
    gsap.to(pull.current, { x: on ? 1.5 : 0, y: on ? 5 : 0, duration: on ? 0.4 : 0.9, ease: on ? "back.out(3)" : "elastic.out(1, 0.45)", overwrite: "auto", onUpdate: paint });
  });
  const onClick = (e: React.MouseEvent) => {
    const dragged = grab.current?.moved && e.detail > 0;
    grab.current = null;
    if (dragged) return;
    setOpen(!open);
    settle(open ? 0 : 1);
  };

  return (
    <div className="panel" ref={root} onPointerEnter={onTouch} style={{ "--thread": project.thread } as CSSProperties}>
      <div className="lining">
        <ol aria-label={`Code from ${project.title}`} aria-hidden={!open}>
          {lines.map(({ file, line }, i) => (
            <li key={file + line} data-row={i}>
              <code>{line}</code>
              <span>{file}</span>
            </li>
          ))}
        </ol>
        {Array.from({ length: ROWS }, (_, i) => (
          <i key={i} data-row={i} className={`weft cloth ${dye}`} style={{ top: `${(i * 100) / ROWS}%` }} />
        ))}
        <div className={`front cloth ${dye}`} ref={front} inert={open}>
          <Crease />
          <Stitch />
          {children}
        </div>
      </div>
      <div className="pull">
        <svg aria-hidden>
          <path ref={yarn} />
        </svg>
        <button
          ref={tag}
          type="button"
          className="tag cloth"
          aria-pressed={open}
          onPointerEnter={(e) => tug(e, true)}
          onPointerLeave={(e) => tug(e, false)}
          onPointerDown={onDown}
          onPointerMove={onMove}
          onPointerUp={onUp}
          onPointerCancel={onCancel}
          onClick={onClick}
        >
          {open ? "Weave it back" : "Pull the thread"}
        </button>
      </div>
    </div>
  );
}
