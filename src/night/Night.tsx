import { Component, Suspense, lazy, useCallback, useEffect, useLayoutEffect, useMemo, useRef, useState, type CSSProperties, type FormEvent, type ReactNode } from "react";
import corpus from "@/content/corpus.json";
import log from "@/content/log.json";
import { jobs, powers, profile } from "@/content/profile";
import { projects } from "@/content/projects";
import { latestCommit } from "@/content/repos";
import { gsap } from "@/ui/motion";
import { Flip } from "gsap/Flip";
import { ScrambleTextPlugin } from "gsap/ScrambleTextPlugin";
import { NOTHING, REST, ROOMS, type Letter, type NightWorld, type Point, type Room } from "./world";
import "./night.css";

gsap.registerPlugin(Flip, ScrambleTextPlugin);
const Machine = lazy(() => import("./Machine"));

const NAMES: Record<Room, string> = { intro: "Start", experience: "Experience", skills: "Skills", projects: "Projects", contact: "Contact" };
const featured = projects.flatMap((p, i) => (p.thread ? [{ ...p, index: i }] : []));
const others = projects.filter((p) => !p.thread);
const code: Partial<Record<string, { file: string; line: string }[]>> = corpus;

const hours = Array.from({ length: 24 }, (_, h) => Object.values(log).reduce((sum, repo) => sum + repo[h], 0));
const commits = hours.reduce((a, b) => a + b, 0);
const busiest = hours.indexOf(Math.max(...hours));
const clock = (h: number) => `${String(h).padStart(2, "0")}:00`;

/** Tells the machine what the pointer or the focus is on, and that it has left again. */
const pointing = (world: NightWorld, point: Point) => {
  const on = () => void (world.point = point);
  const off = () => void (world.point = NOTHING);
  return { onPointerEnter: on, onPointerLeave: off, onFocus: on, onBlur: off };
};

const Out = ({ href, children }: { href: string; children: ReactNode }) => (
  <a className="n-link" href={href} target="_blank" rel="noreferrer">{children}</a>
);

const hourRange = (h: number) => `${clock(h)} to ${clock((h + 1) % 24)}`;

/** An instrument for one quantity: every commit is one mark, stacked over the hour it was made in. */
function HourStrip({ world }: { world: NightWorld }) {
  const top = Math.max(...hours);
  const [read, setRead] = useState(busiest);
  const point = (e: React.PointerEvent<HTMLElement>) => {
    const box = e.currentTarget.getBoundingClientRect();
    const hour = Math.min(Math.max(Math.floor(((e.clientX - box.left) / box.width) * 24), 0), 23);
    if (world.point.kind !== "hour" || world.point.hour !== hour) world.point = { kind: "hour", hour, share: hours[hour] / top };
    setRead(hour);
  };
  return (
    <figure className="n-hours" data-deal>
      <div
        className="n-dial"
        role="img"
        aria-label={`${commits} commits in my public projects by hour of the day, India time. Most, ${hours[busiest]}, were made between ${hourRange(busiest)}.`}
        style={{ "--top": top, "--read": read } as CSSProperties}
        onPointerMove={point}
        onPointerDown={point}
        onPointerLeave={() => {
          world.point = NOTHING;
          setRead(busiest);
        }}
      >
        {hours.map((n, h) => (
          <i key={h} style={{ "--n": n } as CSSProperties} data-read={h === read || undefined} />
        ))}
        <b />
      </div>
      <div className="n-scale" aria-hidden>{[0, 6, 12, 18].map((h) => <span key={h}>{clock(h)}</span>)}<span>24:00</span></div>
      <figcaption>
        <strong>{hours[read]}</strong> of {commits} commits made {hourRange(read)}, India time{read === busiest ? ", my busiest hour" : ""}
      </figcaption>
    </figure>
  );
}

/** Where the page set each letter of the name. The baseline follows from the font: 0.9 em up, 0.3 em down. */
function measureName(h1: HTMLElement): Letter[] {
  const em = parseFloat(getComputedStyle(h1).fontSize);
  const range = document.createRange();
  const letters: Letter[] = [];
  const walk = document.createTreeWalker(h1, NodeFilter.SHOW_TEXT);
  while (walk.nextNode()) {
    const text = walk.currentNode;
    [...(text.textContent ?? "")].forEach((char, i) => {
      range.setStart(text, i);
      range.setEnd(text, i + 1);
      const box = range.getBoundingClientRect();
      letters.push({ char: char.toUpperCase(), x: box.left + scrollX, base: box.top + (box.height * 0.9) / 1.2 + (getComputedStyle(h1.closest(".n-stage")!).position === "fixed" ? 0 : scrollY), em });
    });
  }
  return letters;
}

/** The measured results inside a sentence stand out, so a file can be skimmed. */
const FIGURE = /((?<![A-Za-z\d.])\d[\d.]*(?:%|[KB]\b)?(?: (?:seconds|GB GPU|tokens a second))?)/;
const Said = ({ text }: { text: string }) => <>{text.split(FIGURE).map((part, i) => (i % 2 ? <strong key={i}>{part}</strong> : part))}</>;

/** Three case files in one stack. The top one is dealt to the back. */
function CaseFiles({ world, moving }: { world: NightWorld; moving: boolean }) {
  const [order, setOrder] = useState([0, 1, 2]);
  const ref = useRef<HTMLDivElement>(null);
  const dealt = useRef(false);
  const open = (job: number) => {
    if (order[0] === job) return;
    dealt.current = true;
    world.job = job;
    world.lines = jobs[job].points.length;
    setOrder([job, ...order.filter((j) => j !== job)]);
  };
  useLayoutEffect(() => {
    if (!dealt.current || !moving) return;
    const files = gsap.utils.toArray<HTMLElement>(".n-file", ref.current);
    const shown = files.filter((f) => f.dataset.place === "0");
    gsap.fromTo(shown, { xPercent: 26, rotation: 5, rotationY: -38, zIndex: 9 }, { xPercent: 0, rotation: 0, rotationY: 0, duration: 0.6, ease: "expo.out", clearProps: "all" });
    gsap.fromTo(shown[0].querySelectorAll("li"), { x: 26 }, { x: 0, duration: 0.5, stagger: 0.035, ease: "expo.out", clearProps: "all" });
  }, [order, moving]);
  return (
    <div className="n-files" ref={ref} data-deal>
      <div className="n-tabs" role="group" aria-label="Choose a job">
        {jobs.map((job, i) => (
          <button key={job.org} type="button" aria-pressed={order[0] === i} onClick={() => open(i)}>{job.org}</button>
        ))}
      </div>
      <div className="n-stack">
        {jobs.map((job, i) => {
          const place = order.indexOf(i);
          return (
            <article key={job.org} className="n-file n-plate" data-place={place} inert={place > 0}>
              <h3>{job.org}</h3>
              <p className="n-post">{job.role}. {job.from} to {job.to}.</p>
              <ul style={{ "--n": job.points.length } as CSSProperties}>
                {job.points.map((p, line) => (
                  <li key={p} style={{ "--i": line } as CSSProperties} {...pointing(world, { kind: "line", line })}><Said text={p} /></li>
                ))}
              </ul>
              {job.links && <p className="n-links">{job.links.map((l) => <Out key={l.href} href={l.href}>{l.label}</Out>)}</p>}
            </article>
          );
        })}
      </div>
    </div>
  );
}

/** Seven tiles on a grid. The one you pick takes the large slot and the rest shuffle round it. */
function Loadout({ world, moving }: { world: NightWorld; moving: boolean }) {
  const [order, setOrder] = useState(() => powers.map((_, i) => i));
  const ref = useRef<HTMLUListElement>(null);
  const before = useRef<Flip.FlipState | null>(null);
  const carry = (skill: number) => {
    world.skill = skill;
    world.tools = powers[skill].tools.length;
  };
  const pick = (skill: number) => {
    if (order[0] === skill) return;
    if (moving) before.current = Flip.getState(gsap.utils.toArray<HTMLElement>(".n-tile", ref.current));
    const rest = order.filter((s) => s !== skill);
    setOrder([skill, ...rest.slice(3), ...rest.slice(0, 3)]);
    carry(skill);
  };
  useLayoutEffect(() => {
    if (!before.current) return;
    Flip.from(before.current, { duration: 0.75, ease: "expo.inOut", stagger: { amount: 0.16, from: "random" }, absolute: true, scale: false });
    before.current = null;
  }, [order]);
  return (
    <ul className="n-tiles" ref={ref} data-deal>
      {order.map((skill, place) => {
        const { name, does, tools } = powers[skill];
        return (
          <li key={name} className="n-tile n-plate" data-lead={place === 0 || undefined} onPointerMove={(e) => {
              // Tiles slide under a resting pointer when they reshuffle. Only a real move picks one.
              if (e.movementX || e.movementY) carry(skill);
            }} onPointerLeave={() => carry(order[0])} onFocus={() => carry(skill)} onBlur={() => carry(order[0])}>
            <button type="button" aria-pressed={place === 0} onClick={() => pick(skill)}>{name}</button>
            <p className="n-does">{does}</p>
            <p className="n-tools">{tools.join(", ")}</p>
          </li>
        );
      })}
    </ul>
  );
}

/** Pick a project: the camera flies to its block on the chip and its real source is dealt line by line. */
function Bench({ world, chosen, choose, moving }: { world: NightWorld; chosen: number; choose: (i: number) => void; moving: boolean }) {
  const ref = useRef<HTMLDivElement>(null);
  const project = featured[chosen];
  const lines = (code[project.slug.split("/")[1]] ?? []).slice(0, 9);
  const commit = latestCommit(project.slug);
  const first = useRef(true);
  useLayoutEffect(() => {
    if (first.current || !moving) {
      first.current = false;
      return;
    }
    const at = gsap.utils.selector(ref);
    const tl = gsap.timeline({ defaults: { ease: "expo.out", clearProps: "transform" } });
    tl.fromTo(at(".n-brief > *"), { x: -44 }, { x: 0, duration: 0.6, stagger: 0.05 }, 0.1).fromTo(
      at(".n-code li"),
      { rotationX: -88, transformOrigin: "50% 0%" },
      { rotationX: 0, duration: 0.5, stagger: 0.045 },
      0.15,
    );
    return () => void tl.progress(1).kill();
  }, [chosen, moving]);
  return (
    <div className="n-bench" ref={ref}>
      <div className="n-tabs" role="group" aria-label="Choose a project" data-deal>
        {featured.map((p, i) => (
          <button key={p.slug} type="button" aria-pressed={i === chosen} onClick={() => choose(i)}>{p.title}</button>
        ))}
      </div>
      <article className="n-brief n-plate" data-deal aria-live="polite">
        <h3>{project.title}</h3>
        <p className="n-tagline">{project.tagline}</p>
        <p>{project.description}</p>
        <p className="n-tools">{project.stack.join(", ")}</p>
        <p className="n-links">
          <Out href={project.repo}>Code</Out>
          {project.live && <Out href={project.live}>Demo</Out>}
          {commit && <span>Last commit {commit.date}</span>}
        </p>
      </article>
      {lines.length > 0 && (
        <figure className="n-code n-plate" data-deal>
          <figcaption>Lines from the {project.title} source</figcaption>
          <ol>
            {lines.map(({ file, line }, i) => (
              <li key={file + line} {...pointing(world, { kind: "source", line: i })}><code>{line}</code><span>{file.split("/").pop()}</span></li>
            ))}
          </ol>
        </figure>
      )}
      <details className="n-more n-plate" data-deal>
        <summary>{others.length} more projects</summary>
        <ul>
          {others.map((p, row) => (
            <li key={p.slug} {...pointing(world, { kind: "other", row })}>
              <strong>{p.title}</strong>
              <span>{p.tagline}</span>
              <span className="n-links"><Out href={p.repo}>Code</Out>{p.live && <Out href={p.live}>Demo</Out>}</span>
            </li>
          ))}
        </ul>
      </details>
    </div>
  );
}

const fieldsOf = (form: HTMLFormElement) =>
  [...form.elements].filter((f): f is HTMLInputElement | HTMLTextAreaElement => f instanceof HTMLInputElement || f instanceof HTMLTextAreaElement);

function Line({ world }: { world: NightWorld }) {
  const [sent, setSent] = useState(false);
  const send = (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    const data = new FormData(e.currentTarget);
    const body = `${data.get("message")}\n\n${data.get("name")}\n${data.get("email")}`;
    world.sent++;
    setSent(true);
    setTimeout(() => {
      location.href = `mailto:${profile.email}?subject=${encodeURIComponent(`Message from ${data.get("name")}`)}&body=${encodeURIComponent(body)}`;
    }, world.moving ? 900 : 0);
  };
  const fill = (e: FormEvent<HTMLFormElement>) => {
    world.filled = fieldsOf(e.currentTarget).map((f) => f.value.trim() !== "" && f.validity.valid);
    world.strokes++;
  };
  const enter = (e: React.FocusEvent<HTMLFormElement>) => {
    const field = fieldsOf(e.currentTarget).indexOf(e.target as unknown as HTMLInputElement);
    world.point = field < 0 ? NOTHING : { kind: "field", field };
  };
  return (
    <>
      <form className="n-form n-plate" onSubmit={send} onInput={fill} onFocus={enter} onBlur={() => (world.point = NOTHING)} data-deal>
        <label>Your name<input name="name" autoComplete="name" required maxLength={80} /></label>
        <label>Your email<input name="email" type="email" autoComplete="email" required maxLength={120} /></label>
        <label className="n-wide">Message<textarea name="message" rows={4} required maxLength={1500} /></label>
        <button type="submit" className="n-button">Open in my mail app</button>
        <p role="status">{sent ? "Your mail app should now show the message. If nothing opened, use the address below." : "This opens your own mail app with the message filled in."}</p>
      </form>
      <address className="n-links n-reach" data-deal>
        <a className="n-link" href={`mailto:${profile.email}`}>{profile.email}</a>
        <Out href={profile.github}>GitHub</Out>
        <Out href={profile.linkedin}>LinkedIn</Out>
        <Out href={profile.leetcode}>LeetCode</Out>
      </address>
    </>
  );
}

/** Losing the machine must never take the page with it. */
class Guard extends Component<{ onError: () => void; children: ReactNode }, { failed: boolean }> {
  state = { failed: false };
  static getDerivedStateFromError = () => ({ failed: true });
  componentDidCatch(error: unknown) {
    console.error("The machine stopped", error);
    this.props.onError();
  }
  render() {
    return this.state.failed ? null : this.props.children;
  }
}

/** Screens of scrolling the flight between two rooms takes, and how much earlier than the next room it is over. */
const FLIGHT = 3;
const ARRIVE = 0.25;
const roomFromHash = (): Room => ROOMS.find((r) => `#${r}` === location.hash) ?? "intro";
/** Wide and tall enough for one fixed stage. Otherwise the page is a normal document. */
const STAGE = "(min-width: 1000px) and (min-height: 660px) and (prefers-reduced-motion: no-preference)";

/** Both themes read this key. It holds "paused" or is absent. */
const MOTION = "sanket-chauhan-portfolio:motion";
const wasPaused = () => {
  try {
    return localStorage.getItem(MOTION) === "paused";
  } catch {
    return false;
  }
};

export interface NightProps {
  /** False in the prerendered page and its hydration, which must not depend on the browser. */
  awake: boolean;
  /** null when there is no usable WebGL2. */
  tier: "full" | "lite" | null;
  moving: boolean;
  onReady: () => void;
  onLeave: () => void;
}

export default function Night({ awake, tier, moving, onReady, onLeave }: NightProps) {
  const [room, setRoom] = useState<Room>(() => (awake ? roomFromHash() : "intro"));
  /** The room whose panels are out. None while the camera is on its way. */
  const [stage, setStage] = useState<Room | null>(room);
  const [chosen, setChosen] = useState(0);
  const [staged, setStaged] = useState(() => awake && matchMedia(STAGE).matches);
  const [machine, setMachine] = useState(tier !== null);
  /** True once the machine has drawn, so its own letters can take over from the printed name. */
  const [drawn, setDrawn] = useState(false);
  const [paused, setPaused] = useState(() => awake && wasPaused());
  const pause = () => {
    setPaused(!paused);
    try {
      if (paused) localStorage.removeItem(MOTION);
      else localStorage.setItem(MOTION, "paused");
    } catch {
      // Storage is blocked: the choice lasts for this visit.
    }
  };
  const page = useRef<HTMLElement>(null);
  const shown = useRef<Room | null>(null);
  const settled = useRef(false);
  /** The room whose heading takes focus as soon as it can be seen. */
  const wanted = useRef<Room | null>(null);
  const world = useMemo<NightWorld>(
    () => ({ name: [], tier: tier ?? "lite", target: awake ? ROOMS.indexOf(roomFromHash()) : 0, play: 0, job: 0, lines: jobs[0].points.length, skill: 0, tools: powers[0].tools.length, project: 0, point: NOTHING, strokes: 0, filled: [], sent: 0, beside: true, moving, arrive: setStage, paused: false }),
    [awake, tier, moving],
  );
  world.project = chosen;
  world.paused = paused;
  world.beside = staged || (typeof innerWidth === "number" && innerWidth >= 1000);

  useEffect(() => {
    const query = matchMedia(STAGE);
    const change = () => setStaged(query.matches);
    query.addEventListener("change", change);
    return () => query.removeEventListener("change", change);
  }, []);
  useEffect(() => {
    if (!machine) onReady();
  }, [machine, onReady]);

  const ready = useCallback(() => {
    setDrawn(true);
    onReady();
  }, [onReady]);
  // The machine stands the letters of the name exactly where the page set them.
  useLayoutEffect(() => {
    const h1 = page.current?.querySelector<HTMLElement>("h1");
    if (!h1) return;
    let live = true;
    const measure = () => {
      if (live) world.name = measureName(h1);
    };
    measure();
    document.fonts.ready.then(measure);
    document.fonts.addEventListener("loadingdone", measure);
    addEventListener("resize", measure);
    return () => {
      live = false;
      document.fonts.removeEventListener("loadingdone", measure);
      removeEventListener("resize", measure);
    };
  }, [world, staged]);

  const travel = useCallback((to: Room, focus: boolean) => {
    const section = page.current?.querySelector<HTMLElement>(`#${to}`);
    if (!section) return;
    const track = page.current?.querySelector<HTMLElement>(`[data-stop="${to}"]`);
    (track ?? section).scrollIntoView({ behavior: "instant", block: "start" });
    const heading = section.querySelector<HTMLElement>("h1, h2");
    if (focus && heading && getComputedStyle(heading).visibility === "visible") heading.focus({ preventScroll: true });
    else if (focus) wanted.current = to;
    world.target = ROOMS.indexOf(to);
    setRoom(to);
  }, [world]);

  // The scrollbar is the throttle: it sets how far the flight should be.
  useEffect(() => {
    let queued = 0;
    const read = () => {
      queued = 0;
      const stops = gsap.utils.toArray<HTMLElement>(staged ? "[data-stop]" : ".n-room", page.current);
      const tops = stops.map((s) => s.getBoundingClientRect().top / innerHeight);
      const at = Math.max(tops.filter((top) => top <= 0.02).length - 1, 0);
      const next = tops[at + 1];
      // On the stage the camera waits a while at each stop. In a plain page it travels as the next section slides in.
      const rest = staged ? REST[ROOMS[at]] : stops[at].offsetHeight / innerHeight - 0.95;
      const part = next === undefined ? 0 : staged ? (-tops[at] - rest) / (next - tops[at] - rest - ARRIVE) : (0.95 - next) / 0.9;
      const target = at + Math.min(Math.max(part, 0), 1);
      // The wait is there to be played with: the machine works as the scrollbar moves through it.
      world.play = part >= 0.5 || rest <= 0 ? 0 : Math.min(Math.max(-tops[at] / rest, 0), 1);
      page.current?.querySelector<HTMLElement>(`#${ROOMS[Math.round(target)]}`)?.style.setProperty("--play", world.play.toFixed(3));
      world.target = world.moving ? target : Math.round(target);
      setRoom(ROOMS[Math.round(target)]);
    };
    const onScroll = () => {
      queued ||= requestAnimationFrame(read);
    };
    addEventListener("scroll", onScroll, { passive: true });
    addEventListener("resize", onScroll);
    return () => {
      removeEventListener("scroll", onScroll);
      removeEventListener("resize", onScroll);
      cancelAnimationFrame(queued);
    };
  }, [staged, world]);
  // Without the machine nobody reports arrivals, so panels follow the scrollbar.
  useEffect(() => {
    if (!machine) setStage(room);
  }, [machine, room]);

  useLayoutEffect(() => {
    // The browser would otherwise put back a scroll position that belongs to the other theme.
    const before = history.scrollRestoration;
    history.scrollRestoration = "manual";
    travel(roomFromHash(), false);
    const back = () => travel(roomFromHash(), true);
    addEventListener("popstate", back);
    return () => {
      history.scrollRestoration = before;
      removeEventListener("popstate", back);
    };
  }, [travel, staged]);
  useEffect(() => {
    if (!awake) return; // The address still has to say where to start.
    const hash = room === "intro" ? " " : `#${room}`;
    if (location.hash !== hash.trim()) history.replaceState(null, "", hash === " " ? location.pathname + location.search : hash);
  }, [awake, room]);

  // On a phone the menu is one row that slides, so the current room is brought into view.
  useEffect(() => {
    const menu = page.current?.querySelector<HTMLElement>(".n-bar nav");
    const link = menu?.querySelector<HTMLElement>("[aria-current]");
    if (menu && link) menu.scrollTo({ left: link.offsetLeft - menu.clientWidth / 2 + link.offsetWidth / 2, behavior: moving ? "smooth" : "instant" });
  }, [room, moving]);

  // Panels turn away as the camera sets off and land when it comes to rest.
  useLayoutEffect(() => {
    const root = page.current;
    if (!root) return;
    const from = shown.current;
    const first = !settled.current;
    settled.current = true;
    shown.current = stage;
    const rooms = gsap.utils.toArray<HTMLElement>(".n-room", root);
    if (!staged) {
      gsap.set([...rooms, ...gsap.utils.toArray<HTMLElement>("[data-deal]", root)], { clearProps: "all" });
      return;
    }
    if (first) {
      // Whoever just arrived reads at once. Nothing is dealt in.
      for (const r of rooms) gsap.set(r, { autoAlpha: r.id === stage ? 1 : 0 });
      return;
    }
    const cards = (name: Room) => gsap.utils.toArray<HTMLElement>(`#${name} [data-deal]`, root);
    const forward = world.target >= ROOMS.indexOf(stage ?? from ?? "intro") ? 1 : -1;
    for (const r of rooms) if (r.id !== from && r.id !== stage) gsap.set(r, { autoAlpha: 0 });
    const tl = gsap.timeline({ onComplete: () => void gsap.set(rooms, { clearProps: "overflow" }) });
    // Cards fly in from outside their column, so nothing may clip them until they land.
    tl.set(rooms, { overflow: "visible" }, 0);
    if (from && from !== stage) {
      tl.to(cards(from), { x: -260, rotationY: 62 * forward, z: 260, autoAlpha: 0, duration: 0.42, stagger: 0.035, ease: "power3.in" }, 0).set(`#${from}`, { autoAlpha: 0 });
    }
    if (stage) {
      const enter = from && from !== stage ? 0.3 : 0;
      tl.set(`#${stage}`, { autoAlpha: 1 }, enter)
        .add(() => {
          if (wanted.current === stage) root.querySelector<HTMLElement>(`#${stage} :is(h1, h2)`)?.focus({ preventScroll: true });
          wanted.current = null;
        }, enter + 0.01)
        .fromTo(
          cards(stage),
          { x: -90, y: (i) => 60 + 30 * i, rotationY: -48, rotationX: 14, z: -420, autoAlpha: 0 },
          { x: 0, y: 0, rotationY: 0, rotationX: 0, z: 0, autoAlpha: 1, duration: 0.85, stagger: 0.07, ease: "expo.out" },
          enter,
        );
      const title = root.querySelector<HTMLElement>(`#${stage} [data-lock]`);
      if (title) {
        const text = title.dataset.lock ?? "";
        tl.to(title, { duration: 0.6, ease: "none", scrambleText: { text, chars: "upperCase", speed: 0.6, revealDelay: 0.1 } }, enter + 0.05);
      }
    }
    return () => void tl.progress(1).kill();
  }, [stage, staged, world]);

  const visit = (to: Room) => (e: React.MouseEvent) => {
    e.preventDefault();
    if (to !== room) history.pushState(null, "", to === "intro" ? location.pathname : `#${to}`);
    travel(to, true);
  };
  /** Tabbing into a room that is out of sight brings it on stage. */
  const follow = (e: React.FocusEvent) => {
    const to = e.target.closest(".n-room")?.id as Room | undefined;
    if (staged && to && to !== room) travel(to, false);
  };
  const Title = ({ id }: { id: Room }) => (
    <h2 tabIndex={-1} aria-label={NAMES[id]}><span aria-hidden data-lock={NAMES[id]}>{NAMES[id]}</span></h2>
  );

  return (
    <main className="night" ref={page} data-staged={staged} data-machine={machine} data-drawn={machine && drawn} data-room={stage ?? undefined} data-resting={stage !== null} onFocus={follow}>
      {machine && (
        <div className="n-machine" aria-hidden>
          <Guard onError={() => setMachine(false)}>
            <Suspense fallback={null}>
              <Machine world={world} onReady={ready} onLost={() => setMachine(false)} />
            </Suspense>
          </Guard>
        </div>
      )}
      <header className="n-bar">
        <nav aria-label="Main">
          {ROOMS.map((r) => (
            <a key={r} href={`#${r}`} aria-current={r === room ? "true" : undefined} onClick={visit(r)}>{NAMES[r]}</a>
          ))}
          <a href={profile.resume} target="_blank" rel="noreferrer">Resume</a>
        </nav>
        <div className="n-keys">
          {machine && moving && (
            <button type="button" className="n-pause" onClick={pause}>
              <svg viewBox="0 0 20 20" width="18" height="18" aria-hidden><path d={paused ? "M5 3v14l12-7z" : "M4.5 3h4v14h-4zM11.5 3h4v14h-4z"} fill="currentColor" /></svg>
              <span>{paused ? "Play" : "Pause"} motion</span>
            </button>
          )}
          <button type="button" className="n-switch" onClick={onLeave}>
            <svg viewBox="0 0 20 20" width="18" height="18" aria-hidden><circle cx="10" cy="10" r="3.6" fill="currentColor" /><path d="M10 1.5v3M10 15.5v3M1.5 10h3M15.5 10h3M4 4l2.1 2.1M13.9 13.9 16 16M16 4l-2.1 2.1M6.1 13.9 4 16" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" /></svg>
            <span><span className="n-long">Back to </span>daylight</span>
          </button>
        </div>
      </header>
      {staged && <div className="n-track" aria-hidden>{ROOMS.map((r, i) => <div key={r} data-stop={r} style={{ height: `${(REST[r] + (i < ROOMS.length - 1 ? FLIGHT + ARRIVE : 1)) * 100}vh` }} />)}</div>}
      <div className="n-stage">
        <section id="intro" className="n-room">
          <h1 tabIndex={-1} aria-label={profile.name}>{profile.name.split(" ").map((word) => <span key={word} aria-hidden>{word}</span>)}</h1>
          <div className="n-pitch" data-deal>
            <p>{profile.role} at {profile.employer}. I build Coot AI: agents, voice and local models that run on your own machine.</p>
            <p className="n-actions">
              <a className="n-button" href={profile.resume} target="_blank" rel="noreferrer">Resume</a>
              <a className="n-button n-quiet" href="#projects" onClick={visit("projects")}>Projects</a>
            </p>
          </div>
          <HourStrip world={world} />
          <a className="n-follow" href="#experience" onClick={visit("experience")} data-deal>
            Scroll to follow the current
            <svg viewBox="0 0 12 40" width="12" height="40" aria-hidden><path d="M6 0v37M1 32l5 6 5-6" fill="none" stroke="currentColor" strokeWidth="2" /></svg>
          </a>
        </section>
        <section id="experience" className="n-room"><Title id="experience" /><CaseFiles world={world} moving={moving} /></section>
        <section id="skills" className="n-room"><Title id="skills" /><Loadout world={world} moving={moving} /></section>
        <section id="projects" className="n-room"><Title id="projects" /><Bench world={world} chosen={chosen} choose={setChosen} moving={moving} /></section>
        <section id="contact" className="n-room"><Title id="contact" /><Line world={world} /></section>
      </div>
    </main>
  );
}
