import { useEffect, useState } from "react";
import { Command, Menu, X } from "lucide-react";
import { cn } from "@/lib/utils";
import { useScrollProgress } from "@/hooks/use-scroll-progress";

const SECTIONS = [
  { id: "hero", cmd: "whoami" },
  { id: "about", cmd: "cat README.md" },
  { id: "experience", cmd: "git log" },
  { id: "skills", cmd: "tree skills" },
  { id: "portfolio", cmd: "ls projects" },
  { id: "contact", cmd: "write me" },
] as const;

const STATUS = {
  vim: "NORMAL",
};

export const Navigation = () => {
  const [open, setOpen] = useState(false);
  const [active, setActive] = useState<string>("hero");
  const [time, setTime] = useState("");
  const [isMac, setIsMac] = useState(false);
  const pct = useScrollProgress();

  useEffect(() => {
    setIsMac(/Mac|iPod|iPhone|iPad/.test(navigator.platform));
  }, []);

  useEffect(() => {
    const update = () => {
      const d = new Date();
      const hh = String(d.getHours()).padStart(2, "0");
      const mm = String(d.getMinutes()).padStart(2, "0");
      setTime(`${hh}:${mm}`);
    };
    update();
    const id = setInterval(update, 30_000);
    return () => clearInterval(id);
  }, []);

  useEffect(() => {
    const observer = new IntersectionObserver(
      (entries) => {
        for (const e of entries) {
          if (e.isIntersecting) setActive(e.target.id);
        }
      },
      { rootMargin: "-40% 0px -50% 0px", threshold: 0 }
    );
    SECTIONS.forEach(({ id }) => {
      const el = document.getElementById(id);
      if (el) observer.observe(el);
    });
    return () => observer.disconnect();
  }, []);

  const go = (id: string) => {
    setOpen(false);
    document.getElementById(id)?.scrollIntoView({ behavior: "smooth", block: "start" });
  };

  const openPalette = () => {
    // Dispatch a synthetic ⌘K so the global palette listener fires.
    const event = new KeyboardEvent("keydown", {
      key: "k",
      metaKey: isMac,
      ctrlKey: !isMac,
      bubbles: true,
    });
    window.dispatchEvent(event);
  };

  return (
    <>
      <a
        href="#main"
        className="sr-only focus:not-sr-only focus:fixed focus:left-2 focus:top-2 focus:z-[100] focus:border focus:border-[var(--amber)] focus:bg-[var(--bg-base)] focus:px-3 focus:py-1.5 focus:font-mono focus:text-[12px] focus:uppercase focus:tracking-[0.18em] focus:text-[var(--amber)]"
      >
        skip to content
      </a>
      {/* Top command bar */}
      <header className="sticky top-0 z-50 border-b border-[var(--rule-bright)] bg-[var(--bg-base)]/90 backdrop-blur supports-[backdrop-filter]:bg-[var(--bg-base)]/75">
        <div className="mx-auto flex h-10 max-w-6xl items-center gap-3 px-4 font-mono text-[12px] text-[var(--ink-dim)]">
          <span className="select-none text-[var(--amber)]">$</span>
          <span className="hidden text-[var(--ink-muted)] sm:inline">cd</span>
          <nav aria-label="Section navigation" className="hidden items-center gap-1 md:flex">
            {SECTIONS.map(({ id, cmd }) => {
              const isActive = active === id;
              return (
                <button
                  key={id}
                  type="button"
                  onClick={() => go(id)}
                  className={cn(
                    "group relative px-2 py-1 transition-colors",
                    isActive
                      ? "text-[var(--amber)]"
                      : "text-[var(--ink-dim)] hover:text-[var(--ink)]"
                  )}
                  aria-current={isActive ? "true" : undefined}
                >
                  <span className="relative">
                    {isActive ? (
                      <span className="absolute -left-3 top-1/2 -translate-y-1/2 animate-cursor-blink text-[var(--amber)]">
                        ▸
                      </span>
                    ) : null}
                    {cmd}
                  </span>
                </button>
              );
            })}
          </nav>

          <button
            type="button"
            onClick={openPalette}
            className="ml-auto hidden items-center gap-2 border border-[var(--rule)] bg-[var(--bg-panel)] px-2 py-1 text-[11px] uppercase tracking-[0.14em] text-[var(--ink-dim)] transition-colors hover:border-[var(--amber)] hover:text-[var(--amber)] md:flex"
            aria-label="Open command palette"
          >
            <Command className="h-3 w-3" />
            <span className="hidden lg:inline">palette</span>
            <kbd className="ml-1 border border-[var(--rule)] bg-[var(--bg-base)] px-1 text-[10px] text-[var(--ink-faint)]">
              {isMac ? "⌘" : "ctrl"}
            </kbd>
            <kbd className="border border-[var(--rule)] bg-[var(--bg-base)] px-1 text-[10px] text-[var(--ink-faint)]">
              k
            </kbd>
          </button>

          <span className="hidden items-center gap-2 text-[11px] uppercase tracking-[0.18em] text-[var(--ink-faint)] sm:flex md:ml-3">
            <span className="tabular-nums">{time}</span>
            <span className="text-[var(--ok)]">● connected</span>
          </span>

          <button
            type="button"
            onClick={() => setOpen((v) => !v)}
            className="ml-auto inline-flex h-7 w-7 items-center justify-center text-[var(--ink-dim)] hover:text-[var(--amber)] md:hidden"
            aria-label={open ? "Close menu" : "Open menu"}
            aria-expanded={open}
          >
            {open ? <X className="h-4 w-4" /> : <Menu className="h-4 w-4" />}
          </button>
        </div>

        {/* Animated scroll progress line bolted to the bottom of the bar */}
        <div
          aria-hidden
          className="h-px w-full origin-left bg-[var(--amber)] transition-transform duration-100"
          style={{ transform: `scaleX(${pct / 100})` }}
        />

        {open && (
          <nav
            aria-label="Section navigation (mobile)"
            className="border-t border-[var(--rule)] bg-[var(--bg-base)] px-4 py-2 md:hidden"
          >
            <ul className="flex flex-col font-mono text-[12px]">
              {SECTIONS.map(({ id, cmd }) => (
                <li key={id}>
                  <button
                    type="button"
                    onClick={() => go(id)}
                    className="flex w-full items-center gap-2 py-1.5 text-left text-[var(--ink-dim)] hover:text-[var(--amber)]"
                  >
                    <span className="text-[var(--amber)]">▸</span>
                    {cmd}
                  </button>
                </li>
              ))}
              <li className="mt-1 border-t border-[var(--rule)] pt-2">
                <button
                  type="button"
                  onClick={() => {
                    setOpen(false);
                    openPalette();
                  }}
                  className="flex w-full items-center gap-2 py-1.5 text-left text-[var(--ink-dim)] hover:text-[var(--amber)]"
                >
                  <Command className="h-3 w-3" />
                  open palette
                </button>
              </li>
            </ul>
          </nav>
        )}
      </header>

      {/* Vim status line — bottom-fixed. Now with real scroll %. */}
      <footer className="sticky bottom-0 z-40 border-t border-[var(--rule-bright)] bg-[var(--bg-base)]/95 backdrop-blur">
        <div className="mx-auto flex h-7 max-w-6xl items-center gap-3 px-4 font-mono text-[11px] text-[var(--ink-faint)]">
          <span className="bg-[var(--amber)] px-1.5 text-[var(--bg-base)]">{STATUS.vim}</span>
          <span className="hidden text-[var(--ink-dim)] sm:inline">~/portfolio</span>
          <span className="hidden text-[var(--ink-faint)] sm:inline">⎇ main</span>
          <span className="hidden text-[var(--ink-dim)] md:inline">
            <span className="text-[var(--ink-faint)]">scroll:</span>{" "}
            <span className="tabular-nums text-[var(--ink-dim)]">{pct.toFixed(0)}%</span>
          </span>
          <span className="ml-auto flex items-center gap-3">
            <span className="text-[var(--ok)] animate-glow-pulse">●</span>
            <span className="hidden text-[var(--ink-dim)] md:inline">utf-8</span>
            <span className="hidden text-[var(--ink-dim)] md:inline">jetbrains-mono</span>
            <span className="text-[var(--amber-dim)]">v3.1</span>
          </span>
        </div>
      </footer>
    </>
  );
};
