import { useEffect, useRef, useState } from "react";
import { ArrowRight, Download, Github, Linkedin, Mail, Radio } from "lucide-react";
import { Boot } from "@/components/Boot";
import { CodeRain } from "@/components/CodeRain";
import { Counter } from "@/components/Counter";
import { useMagnetic } from "@/hooks/use-magnetic";
import { projects } from "@/lib/projects";
import { cn } from "@/lib/utils";

const ROLES = [
  "ai engineer",
  "llm agents & rag",
  "ml inference",
  "full-stack developer",
];

const TYPING_ROLE_DELAY = 90;
const ROLE_HOLD_MS = 2200;

const SYSCALL_LINES = [
  { tag: "GET", path: "/api/embed", code: 200, ms: 12 },
  { tag: "POST", path: "/api/infer/chat", code: 200, ms: 84 },
  { tag: "GET", path: "/api/healthz", code: 200, ms: 3 },
  { tag: "POST", path: "/api/index/vector", code: 201, ms: 47 },
  { tag: "GET", path: "/api/runs/latest", code: 200, ms: 9 },
  { tag: "POST", path: "/api/agent/step", code: 202, ms: 211 },
  { tag: "GET", path: "/api/queue/depth", code: 200, ms: 4 },
  { tag: "POST", path: "/api/feedback", code: 200, ms: 18 },
];

const TAG_COLOR: Record<string, string> = {
  GET: "var(--ok)",
  POST: "var(--amber)",
  DELETE: "var(--alert)",
};

export const Hero = () => {
  const [roleIndex, setRoleIndex] = useState(0);
  const [typed, setTyped] = useState("");
  const [phase, setPhase] = useState<"type" | "hold" | "erase">("type");
  const [reduceMotion, setReduceMotion] = useState(false);

  // Mouse parallax for the headline
  const titleRef = useRef<HTMLHeadingElement | null>(null);

  // Magnetic CTAs
  const primaryRef = useMagnetic<HTMLAnchorElement>(0.18);
  const secondaryRef = useMagnetic<HTMLAnchorElement>(0.14);

  // Streaming "syscall" log
  const [logs, setLogs] = useState<typeof SYSCALL_LINES>(() => SYSCALL_LINES.slice(0, 4));

  useEffect(() => {
    const mq = window.matchMedia("(prefers-reduced-motion: reduce)");
    setReduceMotion(mq.matches);
    const handler = (e: MediaQueryListEvent) => setReduceMotion(e.matches);
    mq.addEventListener("change", handler);
    return () => mq.removeEventListener("change", handler);
  }, []);

  useEffect(() => {
    if (reduceMotion) {
      setTyped(ROLES[0]);
      return;
    }
    const target = ROLES[roleIndex];
    let timeout: ReturnType<typeof setTimeout>;

    if (phase === "type") {
      if (typed.length < target.length) {
        timeout = setTimeout(
          () => setTyped(target.slice(0, typed.length + 1)),
          TYPING_ROLE_DELAY
        );
      } else {
        timeout = setTimeout(() => setPhase("hold"), ROLE_HOLD_MS);
      }
    } else if (phase === "hold") {
      timeout = setTimeout(() => setPhase("erase"), ROLE_HOLD_MS);
    } else if (phase === "erase") {
      if (typed.length > 0) {
        timeout = setTimeout(() => setTyped(target.slice(0, typed.length - 1)), 38);
      } else {
        setRoleIndex((i) => (i + 1) % ROLES.length);
        setPhase("type");
      }
    }
    return () => clearTimeout(timeout);
  }, [typed, phase, roleIndex, reduceMotion]);

  // Mouse parallax — subtle, only on the headline.
  useEffect(() => {
    if (reduceMotion) return;
    if (window.matchMedia("(pointer: coarse)").matches) return;
    const node = titleRef.current;
    if (!node) return;
    let raf = 0;
    const onMove = (e: MouseEvent) => {
      const rect = node.getBoundingClientRect();
      const cx = rect.left + rect.width / 2;
      const cy = rect.top + rect.height / 2;
      const dx = (e.clientX - cx) / window.innerWidth;
      const dy = (e.clientY - cy) / window.innerHeight;
      cancelAnimationFrame(raf);
      raf = requestAnimationFrame(() => {
        node.style.transform = `translate3d(${dx * 8}px, ${dy * 6}px, 0)`;
      });
    };
    window.addEventListener("mousemove", onMove);
    return () => {
      window.removeEventListener("mousemove", onMove);
      cancelAnimationFrame(raf);
    };
  }, [reduceMotion]);

  // Stream new syscalls in to make the right column feel live.
  useEffect(() => {
    if (reduceMotion) return;
    const tick = () => {
      setLogs((prev) => {
        const next = [...prev];
        const sample = SYSCALL_LINES[(Math.random() * SYSCALL_LINES.length) | 0];
        next.push({
          ...sample,
          ms: Math.max(1, Math.round(sample.ms + (Math.random() - 0.5) * sample.ms)),
        });
        return next.slice(-6);
      });
    };
    const id = window.setInterval(tick, 1800 + Math.random() * 1200);
    return () => window.clearInterval(id);
  }, [reduceMotion]);

  return (
    <section
      id="hero"
      aria-label="Introduction"
      className="relative min-h-[calc(100vh-4rem)] overflow-hidden border-b border-[var(--rule-bright)]"
    >
      {/* Ambient code-rain — sits behind everything, masked on the
          left so the headline stays readable. */}
      <div
        aria-hidden
        className="absolute inset-0 opacity-[0.18]"
        style={{
          maskImage:
            "linear-gradient(to right, transparent 0%, transparent 38%, black 62%, transparent 100%)",
          WebkitMaskImage:
            "linear-gradient(to right, transparent 0%, transparent 38%, black 62%, transparent 100%)",
        }}
      >
        <CodeRain />
      </div>

      {/* Faint dot grid wash — depth, never decoration */}
      <div aria-hidden className="absolute inset-0 dotgrid opacity-30" />

      {/* Top status strip — feels like a tmux header */}
      <div className="relative z-10 border-b border-[var(--rule)] bg-[var(--bg-base)]/60 backdrop-blur-sm">
        <div className="mx-auto flex max-w-6xl items-center justify-between gap-4 px-4 py-1.5 font-mono text-[10px] uppercase tracking-[0.22em] text-[var(--ink-faint)]">
          <span className="flex items-center gap-3">
            <span className="text-[var(--amber)]">●</span>
            <span>session: alive</span>
            <span className="hidden sm:inline text-[var(--ink-faint)]">·</span>
            <span className="hidden sm:inline">tty: /dev/web</span>
            <span className="hidden md:inline text-[var(--ink-faint)]">·</span>
            <span className="hidden md:inline text-[var(--amber-dim)]">REV 3.2</span>
          </span>
          <span className="hidden items-center gap-3 sm:flex">
            <span className="industrial-marker">UNIT / D-01</span>
            <span className="text-[var(--ink-faint)]">·</span>
            <span className="text-[var(--ink-dim)]">2026-12-26 · v3.2</span>
          </span>
        </div>
      </div>

      <div className="relative z-10 mx-auto max-w-6xl px-4 py-12 sm:py-16 md:py-20">
        {/* Architectural section numeral — anchored top-left of the hero */}
        <div className="mb-6 flex items-end justify-between gap-4">
          <p
            className="industrial-marker-amber animate-hero-rise flex items-center gap-3"
            style={{ animationDelay: "0ms" }}
          >
            <span className="text-[var(--ink-faint)]">[</span>
            <span className="tabular-nums text-[var(--amber)]">00</span>
            <span className="text-[var(--ink-faint)]">]</span>
            <span className="text-[var(--ink-muted)]">SECTION&nbsp;ZERO&nbsp;·&nbsp;LANDING</span>
          </p>
          <p
            className="industrial-marker hidden animate-hero-rise sm:block"
            style={{ animationDelay: "40ms" }}
          >
            <span className="signal-green">●&nbsp;OK</span>
            <span className="ml-2 text-[var(--ink-faint)]">SESSION_ID&nbsp;0xA17C</span>
          </p>
        </div>

        <div className="grid gap-10 md:grid-cols-[1.6fr_1fr] md:gap-12">
          {/* Left — identity block */}
          <div className="flex flex-col justify-center">
            <h1
              ref={titleRef}
              className={cn(
                "macro-tight text-[var(--ink)] phosphor animate-phosphor-flicker will-change-transform",
                "text-[clamp(3rem,9vw,6rem)]"
              )}
              style={{ transition: "transform 200ms ease-out" }}
            >
              <span className="block animate-hero-rise" style={{ animationDelay: "60ms" }}>
                SANKET
              </span>
              <span
                className="block animate-hero-rise text-[var(--amber)]"
                style={{ animationDelay: "180ms" }}
              >
                CHAUHAN
                <span className="ml-1 inline-block h-[0.75em] w-[0.06em] translate-y-[0.12em] animate-cursor-blink bg-[var(--amber)] align-baseline" />
              </span>
            </h1>

          <p
            className="mt-6 max-w-xl text-[15px] leading-[1.7] text-[var(--ink-dim)] sm:text-[16px] animate-hero-rise"
            style={{ animationDelay: "320ms" }}
          >
            I build production systems at the seam of{" "}
            <span className="text-[var(--amber)]">ML</span>,{" "}
            <span className="text-[var(--amber)]">web</span>, and{" "}
            <span className="text-[var(--amber)]">infrastructure</span>. Currently an AI
            Engineer at Codeacious, shipping inference services, LLM agents and computer vision.
          </p>

          <p
            className="mt-4 font-mono text-[14px] text-[var(--ink-muted)] animate-hero-rise"
            style={{ animationDelay: "420ms" }}
          >
            <span className="text-[var(--ink-faint)]">role:</span>{" "}
            <span className="text-[var(--ink)]">{typed}</span>
            <span className="inline-block h-[1em] w-[0.55em] translate-y-[0.15em] animate-cursor-blink bg-[var(--amber)] align-baseline" />
          </p>

          <div
            className="mt-8 flex flex-wrap items-center gap-3 animate-hero-rise"
            style={{ animationDelay: "520ms" }}
          >
            <a
              ref={primaryRef}
              href="#portfolio"
              className="group relative inline-flex items-center gap-2 overflow-hidden border border-[var(--amber)] bg-[var(--amber)] px-4 py-2 font-mono text-[13px] uppercase tracking-[0.12em] text-[var(--bg-base)] transition-all duration-200 hover:bg-transparent hover:text-[var(--amber)] hover:shadow-[0_0_24px_-6px_var(--amber-glow)]"
            >
              <span className="relative z-10">./view-projects.sh</span>
              <ArrowRight className="relative z-10 h-3.5 w-3.5 transition-transform group-hover:translate-x-0.5" />
              <span
                aria-hidden
                className="pointer-events-none absolute inset-y-0 left-[-30%] w-[28%] -skew-x-12 bg-[var(--bg-base)]/40 opacity-0 transition-all duration-700 group-hover:left-[120%] group-hover:opacity-100"
              />
            </a>
            <a
              ref={secondaryRef}
              href={`${import.meta.env.BASE_URL}Sanket_Chauhan_Resume.pdf`}
              target="_blank"
              rel="noreferrer"
              className="group inline-flex items-center gap-2 border border-[var(--rule-bright)] px-4 py-2 font-mono text-[13px] uppercase tracking-[0.12em] text-[var(--ink)] transition-all duration-200 hover:border-[var(--amber)] hover:text-[var(--amber)]"
            >
              <Download className="h-3.5 w-3.5 transition-transform group-hover:-translate-y-0.5" />
              <span>cat resume.pdf</span>
            </a>
            <a
              href="mailto:sanketchauhan0987@gmail.com"
              className="inline-flex items-center gap-2 border border-transparent px-2 py-2 font-mono text-[13px] uppercase tracking-[0.12em] text-[var(--ink-dim)] transition-colors hover:text-[var(--amber)]"
            >
              <Mail className="h-3.5 w-3.5" />
              <span className="sr-only sm:not-sr-only">write me</span>
            </a>
          </div>

          <div
            className="mt-10 grid grid-cols-2 gap-x-8 gap-y-4 border-t border-[var(--rule)] pt-6 font-mono text-[12px] sm:grid-cols-4 animate-hero-rise"
            style={{ animationDelay: "620ms" }}
          >
            <Stat
              k="p95 cut"
              value={<Counter to={45} suffix="%" />}
              hint="inference service"
              highlight
            />
            <Stat k="docker builds" value={<Counter to={65} suffix="%" />} hint="faster with uv" />
            <Stat k="projects" value={<Counter to={projects.length} />} hint="listed below" />
            <Stat
              k="status"
              value={<span className="text-[var(--ok)]">open to offers</span>}
              hint="full-time"
            />
          </div>
        </div>

        {/* Right — boot panel + live syscall stream + links */}
        <aside className="flex flex-col gap-4">
          <Boot />

          {/* Streaming syscall log — the "live" element on the page */}
          <div className="border border-[var(--rule)] bg-[var(--bg-panel)]">
            <header className="flex items-center justify-between border-b border-[var(--rule)] px-3 py-1.5 font-mono text-[10px] uppercase tracking-[0.2em] text-[var(--ink-muted)]">
              <span className="flex items-center gap-2">
                <Radio className="h-3 w-3 animate-glow-pulse text-[var(--ok)]" aria-hidden />
                <span>tail -f /var/log/inference.log</span>
              </span>
              <span className="tabular-nums text-[var(--ink-faint)]">live</span>
            </header>
            <ul
              aria-live="polite"
              className="space-y-0.5 px-3 py-2 font-mono text-[11px] leading-[1.5] tabular-nums"
            >
              {logs.map((line, i) => (
                <li
                  key={`${i}-${line.path}-${line.ms}`}
                  className="flex items-center gap-2 text-[var(--ink-dim)] animate-syscall-in"
                >
                  <span
                    className="w-9 shrink-0 text-right font-bold"
                    style={{ color: TAG_COLOR[line.tag] ?? "var(--ink-dim)" }}
                  >
                    {line.tag}
                  </span>
                  <span className="flex-1 truncate text-[var(--ink)]">{line.path}</span>
                  <span className="text-[var(--ink-faint)]">{line.code}</span>
                  <span className="w-12 text-right text-[var(--ink-muted)]">{line.ms}ms</span>
                </li>
              ))}
            </ul>
          </div>

          {/* Compact links panel */}
          <div className="border border-[var(--rule)] bg-[var(--bg-panel)]">
            <header className="flex items-center justify-between border-b border-[var(--rule)] px-3 py-1.5 font-mono text-[10px] uppercase tracking-[0.2em] text-[var(--ink-muted)]">
              <span>~/links/</span>
              <span className="text-[var(--ink-faint)]">2 entries</span>
            </header>
            <ul className="divide-y divide-[var(--rule)] font-mono text-[12px]">
              <li>
                <a
                  href="https://github.com/Sane219"
                  target="_blank"
                  rel="noreferrer"
                  className="group flex items-center gap-2 px-3 py-2 text-[var(--ink-dim)] transition-colors hover:bg-[var(--bg-hover)] hover:text-[var(--amber)]"
                >
                  <Github className="h-3.5 w-3.5" />
                  <span className="flex-1">github.com/Sane219</span>
                  <ArrowRight className="h-3 w-3 -translate-x-2 opacity-0 transition-all duration-200 group-hover:translate-x-0 group-hover:opacity-100" />
                </a>
              </li>
              <li>
                <a
                  href="https://www.linkedin.com/in/sanket-chauhan-2b8511285"
                  target="_blank"
                  rel="noreferrer"
                  className="group flex items-center gap-2 px-3 py-2 text-[var(--ink-dim)] transition-colors hover:bg-[var(--bg-hover)] hover:text-[var(--amber)]"
                >
                  <Linkedin className="h-3.5 w-3.5" />
                  <span className="flex-1">in/sanket-chauhan-2b8511285</span>
                  <ArrowRight className="h-3 w-3 -translate-x-2 opacity-0 transition-all duration-200 group-hover:translate-x-0 group-hover:opacity-100" />
                </a>
              </li>
            </ul>
          </div>
        </aside>
        </div>
      </div>

      {/* Scroll hint */}
      <div
        aria-hidden
        className="pointer-events-none absolute bottom-4 left-1/2 z-10 -translate-x-1/2 font-mono text-[10px] uppercase tracking-[0.32em] text-[var(--ink-faint)]"
      >
        <span className="block animate-scroll-hint">↓ scroll to continue ↓</span>
      </div>
    </section>
  );
};

const Stat = ({
  k,
  value,
  hint,
  highlight,
}: {
  k: string;
  value: React.ReactNode;
  hint?: string;
  highlight?: boolean;
}) => (
  <div className="relative">
    <span className="block text-[10px] uppercase tracking-[0.22em] text-[var(--ink-faint)]">
      {k}
    </span>
    <span
      className={cn(
        "mt-1 block font-display text-[22px] font-bold leading-none tracking-[-0.02em] text-[var(--ink)] sm:text-[24px]",
        highlight && "text-[var(--amber)]"
      )}
    >
      {value}
    </span>
    {hint && (
      <span className="mt-1 block text-[10px] uppercase tracking-[0.18em] text-[var(--ink-muted)]">
        {hint}
      </span>
    )}
  </div>
);
