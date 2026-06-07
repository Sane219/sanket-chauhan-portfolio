import { useEffect, useState } from "react";
import { ArrowRight, Download, Github, Linkedin, Mail } from "lucide-react";
import { Boot } from "@/components/Boot";
import { cn } from "@/lib/utils";

const ROLES = [
  "ai engineer",
  "full-stack developer",
  "platform engineer",
  "devops engineer",
  "ml engineer",
];

const TYPING_ROLE_DELAY = 90;
const ROLE_HOLD_MS = 2200;

export const Hero = () => {
  const [roleIndex, setRoleIndex] = useState(0);
  const [typed, setTyped] = useState("");
  const [phase, setPhase] = useState<"type" | "hold" | "erase">("type");
  const [reduceMotion, setReduceMotion] = useState(false);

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

  return (
    <section
      id="hero"
      aria-label="Introduction"
      className="relative min-h-[calc(100vh-4rem)] border-b border-[var(--rule-bright)]"
    >
      <div className="relative mx-auto grid max-w-6xl gap-10 px-4 py-16 sm:py-20 md:grid-cols-[1.6fr_1fr] md:gap-12 md:py-28">
        {/* Left — identity block */}
        <div className="flex flex-col justify-center">
          <p className="mb-4 font-mono text-[12px] uppercase tracking-[0.32em] text-[var(--ink-muted)]">
            [sanket@chauhan ~]$
          </p>
          <h1
            className={cn(
              "font-display font-bold leading-[0.92] tracking-[-0.045em] text-[var(--ink)]",
              "text-[44px] sm:text-[64px] md:text-[88px] lg:text-[104px] phosphor animate-phosphor-flicker"
            )}
          >
            SANKET
            <br />
            <span className="text-[var(--amber)]">CHAUHAN</span>
            <span className="ml-1 inline-block h-[0.8em] w-[0.08em] translate-y-[0.1em] animate-cursor-blink bg-[var(--amber)] align-baseline" />
          </h1>

          <p className="mt-6 max-w-xl text-[15px] leading-[1.7] text-[var(--ink-dim)] sm:text-[16px]">
            I build production systems at the seam of <span className="text-[var(--amber)]">ML</span>,{" "}
            <span className="text-[var(--amber)]">web</span>, and{" "}
            <span className="text-[var(--amber)]">infrastructure</span>. Currently reducing
            p95 latency on decoupled inference services at Codeacious.
          </p>

          <p className="mt-4 font-mono text-[14px] text-[var(--ink-muted)]">
            <span className="text-[var(--ink-faint)]">role:</span>{" "}
            <span className="text-[var(--ink)]">{typed}</span>
            <span className="inline-block h-[1em] w-[0.55em] translate-y-[0.15em] animate-cursor-blink bg-[var(--amber)] align-baseline" />
          </p>

          <div className="mt-8 flex flex-wrap items-center gap-3">
            <a
              href="#portfolio"
              className="group inline-flex items-center gap-2 border border-[var(--amber)] bg-[var(--amber)] px-4 py-2 font-mono text-[13px] uppercase tracking-[0.12em] text-[var(--bg-base)] transition-all hover:bg-transparent hover:text-[var(--amber)]"
            >
              <span>./view-projects.sh</span>
              <ArrowRight className="h-3.5 w-3.5 transition-transform group-hover:translate-x-0.5" />
            </a>
            <a
              href="/Sanket_Chauhan_Resume.pdf"
              target="_blank"
              rel="noreferrer"
              className="inline-flex items-center gap-2 border border-[var(--rule-bright)] px-4 py-2 font-mono text-[13px] uppercase tracking-[0.12em] text-[var(--ink)] transition-all hover:border-[var(--amber)] hover:text-[var(--amber)]"
            >
              <Download className="h-3.5 w-3.5" />
              <span>cat resume.pdf</span>
            </a>
            <a
              href="mailto:sanket@example.com"
              className="inline-flex items-center gap-2 border border-transparent px-2 py-2 font-mono text-[13px] uppercase tracking-[0.12em] text-[var(--ink-dim)] transition-colors hover:text-[var(--amber)]"
            >
              <Mail className="h-3.5 w-3.5" />
              <span className="sr-only sm:not-sr-only">write me</span>
            </a>
          </div>

          <div className="mt-10 grid grid-cols-2 gap-x-8 gap-y-3 border-t border-[var(--rule)] pt-6 font-mono text-[12px] sm:grid-cols-4">
            <KeyValue k="OS" v="linux — ubuntu 24.04" />
            <KeyValue k="UPTIME" v="3+ yrs shipping" />
            <KeyValue k="REGION" v="delhi, in" />
            <KeyValue k="STATUS" v="open to offers" highlight="ok" />
          </div>
        </div>

        {/* Right — boot panel + links */}
        <aside className="flex flex-col gap-4">
          <Boot />
          <div className="border border-[var(--rule)] bg-[var(--bg-panel)]">
            <div className="flex items-center justify-between border-b border-[var(--rule)] px-3 py-1.5">
              <span className="font-mono text-[11px] uppercase tracking-[0.18em] text-[var(--ink-muted)]">
                ~/links/
              </span>
              <span className="font-mono text-[10px] uppercase tracking-[0.18em] text-[var(--ink-faint)]">
                2 entries
              </span>
            </div>
            <ul className="divide-y divide-[var(--rule)] font-mono text-[12px]">
              <li>
                <a
                  href="https://github.com/Sane219"
                  target="_blank"
                  rel="noreferrer"
                  className="flex items-center gap-2 px-3 py-2 text-[var(--ink-dim)] transition-colors hover:bg-[var(--bg-hover)] hover:text-[var(--amber)]"
                >
                  <Github className="h-3.5 w-3.5" />
                  <span>github.com/Sane219</span>
                </a>
              </li>
              <li>
                <a
                  href="https://linkedin.com/in/sanketchauhan"
                  target="_blank"
                  rel="noreferrer"
                  className="flex items-center gap-2 px-3 py-2 text-[var(--ink-dim)] transition-colors hover:bg-[var(--bg-hover)] hover:text-[var(--amber)]"
                >
                  <Linkedin className="h-3.5 w-3.5" />
                  <span>linkedin.com/in/sanketchauhan</span>
                </a>
              </li>
            </ul>
          </div>

          <div className="border border-[var(--rule)] bg-[var(--bg-panel)] px-3 py-2 font-mono text-[11px] text-[var(--ink-muted)]">
            <div className="flex items-center justify-between">
              <span className="uppercase tracking-[0.18em] text-[var(--ink-dim)]">last-seen</span>
              <span className="text-[var(--ink)]">just now</span>
            </div>
            <div className="mt-1 flex items-center justify-between">
              <span className="uppercase tracking-[0.18em] text-[var(--ink-dim)]">cwd</span>
              <span className="text-[var(--ink)]">~/portfolio</span>
            </div>
          </div>
        </aside>
      </div>
    </section>
  );
};

const KeyValue = ({
  k,
  v,
  highlight,
}: {
  k: string;
  v: string;
  highlight?: "ok" | "alert";
}) => (
  <div>
    <span className="block text-[10px] uppercase tracking-[0.18em] text-[var(--ink-faint)]">
      {k}
    </span>
    <span
      className={cn(
        "mt-0.5 block text-[var(--ink)]",
        highlight === "ok" && "text-[var(--ok)]",
        highlight === "alert" && "text-[var(--alert)]"
      )}
    >
      {v}
    </span>
  </div>
);
