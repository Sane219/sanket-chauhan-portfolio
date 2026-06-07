import { useEffect, useState } from "react";
import { Menu, X } from "lucide-react";
import { cn } from "@/lib/utils";

const SECTIONS = [
  { id: "hero", cmd: "whoami" },
  { id: "about", cmd: "cat README.md" },
  { id: "experience", cmd: "git log" },
  { id: "skills", cmd: "tree skills" },
  { id: "portfolio", cmd: "ls projects" },
  { id: "contact", cmd: "write me" },
] as const;

const STATUS = {
  buffer: ".",
  n: "0",
  file: "main.rs",
  lang: "json",
  indent: "sp 2",
  vim: "NORMAL",
};

export const Navigation = () => {
  const [open, setOpen] = useState(false);
  const [active, setActive] = useState<string>("hero");
  const [time, setTime] = useState("");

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

  return (
    <>
      {/* Top command bar */}
      <header className="sticky top-0 z-50 border-b border-[var(--rule-bright)] bg-[var(--bg-base)]/95 backdrop-blur">
        <div className="mx-auto flex h-10 max-w-6xl items-center gap-4 px-4 font-mono text-[12px] text-[var(--ink-dim)]">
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
                    "px-2 py-1 transition-colors",
                    isActive
                      ? "text-[var(--amber)]"
                      : "text-[var(--ink-dim)] hover:text-[var(--ink)]"
                  )}
                  aria-current={isActive ? "true" : undefined}
                >
                  {isActive ? "▸" : " "} {cmd}
                </button>
              );
            })}
          </nav>
          <span className="ml-auto hidden items-center gap-3 text-[11px] uppercase tracking-[0.18em] text-[var(--ink-faint)] sm:flex">
            <span>{time}</span>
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
            </ul>
          </nav>
        )}
      </header>

      {/* Vim status line — bottom-fixed.
          Bottom layer that mirrors the top one, ties the page together. */}
      <footer className="sticky bottom-0 z-40 border-t border-[var(--rule-bright)] bg-[var(--bg-base)]/95 backdrop-blur">
        <div className="mx-auto flex h-7 max-w-6xl items-center gap-3 px-4 font-mono text-[11px] text-[var(--ink-faint)]">
          <span className="bg-[var(--amber)] px-1.5 text-[var(--bg-base)]">{STATUS.vim}</span>
          <span className="hidden text-[var(--ink-dim)] sm:inline">~/portfolio</span>
          <span className="hidden text-[var(--ink-faint)] sm:inline">⎇ main</span>
          <span className="ml-auto flex items-center gap-3">
            <span className="text-[var(--ok)]">●</span>
            <span className="hidden text-[var(--ink-dim)] md:inline">utf-8</span>
            <span className="hidden text-[var(--ink-dim)] md:inline">jetbrains-mono</span>
            <span className="text-[var(--amber-dim)]">v3.0</span>
          </span>
        </div>
      </footer>
    </>
  );
};
