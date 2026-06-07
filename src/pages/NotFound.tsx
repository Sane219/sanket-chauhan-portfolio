import { useEffect, useState } from "react";
import { Link, useLocation } from "react-router-dom";
import { ArrowLeft, Home, Terminal } from "lucide-react";

const SEQUENCE = [
  "$ ls -la /requested-route",
  "ls: cannot access '/requested-route': no such file or directory",
  "$ which rescue",
  "/usr/local/bin/rescue",
  "$ rescue --help",
  "usage: rescue [--home] [--back]",
] as const;

const NotFound = () => {
  const location = useLocation();
  const [count, setCount] = useState(0);

  useEffect(() => {
    console.error(
      "404 Error: User attempted to access non-existent route:",
      location.pathname
    );
  }, [location.pathname]);

  useEffect(() => {
    const reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    if (reduce) {
      setCount(SEQUENCE.length);
      return;
    }
    let id = 0;
    const step = (i: number) => {
      if (i >= SEQUENCE.length) return;
      setCount(i + 1);
      id = window.setTimeout(() => step(i + 1), 380);
    };
    id = window.setTimeout(() => step(0), 240);
    return () => window.clearTimeout(id);
  }, []);

  return (
    <main className="relative flex min-h-screen items-center justify-center bg-[var(--bg-base)] px-4 text-[var(--ink)]">
      <div
        aria-hidden
        className="pointer-events-none absolute inset-0 z-[60] scanlines opacity-[0.3] mix-blend-multiply"
      />
      <div
        aria-hidden
        className="pointer-events-none absolute inset-0 z-[61] crt-vignette"
      />
      <div aria-hidden className="absolute inset-0 dotgrid opacity-30" />

      <section className="relative z-10 mx-auto w-full max-w-2xl">
        <div className="border border-[var(--rule-bright)] bg-[var(--bg-panel)]">
          <header className="flex items-center justify-between border-b border-[var(--rule-bright)] bg-[var(--bg-elevated)] px-3 py-1.5 font-mono text-[11px] uppercase tracking-[0.18em] text-[var(--ink-muted)]">
            <span className="flex items-center gap-2">
              <Terminal className="h-3 w-3 text-[var(--amber)]" aria-hidden />
              <span className="text-[var(--ink)]">sanket@chauhan</span>
              <span className="text-[var(--ink-faint)]">~ /404</span>
            </span>
            <span className="text-[var(--alert)]">! signal: 404</span>
          </header>

          <div className="px-6 py-8 sm:px-8 sm:py-10">
            <p className="font-mono text-[12px] uppercase tracking-[0.32em] text-[var(--ink-faint)]">
              segmentation fault
            </p>
            <h1 className="mt-3 font-display text-[80px] font-bold leading-none tracking-[-0.04em] text-[var(--amber)] phosphor animate-phosphor-flicker sm:text-[120px]">
              404
            </h1>
            <p className="mt-3 max-w-md font-mono text-[13px] leading-[1.7] text-[var(--ink-dim)]">
              the path{" "}
              <span className="text-[var(--alert)]">{location.pathname}</span> was not
              found in the active filesystem. the route may have been moved, archived,
              or never existed.
            </p>

            {/* Inline shell session */}
            <ul className="mt-6 space-y-1 font-mono text-[12px] leading-relaxed">
              {SEQUENCE.slice(0, count).map((line, i) => {
                const isPrompt = line.startsWith("$");
                return (
                  <li
                    key={i}
                    className="animate-boot-in"
                    style={{ animationDelay: `${i * 30}ms` }}
                  >
                    <span
                      className={isPrompt ? "text-[var(--ink)]" : "text-[var(--ink-dim)]"}
                    >
                      {line}
                    </span>
                  </li>
                );
              })}
              {count < SEQUENCE.length && (
                <li>
                  <span className="inline-block h-3 w-2 animate-cursor-blink bg-[var(--amber)] align-middle" />
                </li>
              )}
            </ul>

            <div className="mt-8 flex flex-wrap items-center gap-3 border-t border-[var(--rule)] pt-6">
              <Link
                to="/"
                className="group inline-flex items-center gap-2 border border-[var(--amber)] bg-[var(--amber)] px-4 py-2 font-mono text-[13px] uppercase tracking-[0.12em] text-[var(--bg-base)] transition-all hover:bg-transparent hover:text-[var(--amber)]"
              >
                <Home className="h-3.5 w-3.5" />
                <span>cd /</span>
              </Link>
              <button
                type="button"
                onClick={() => window.history.back()}
                className="inline-flex items-center gap-2 border border-[var(--rule-bright)] px-4 py-2 font-mono text-[13px] uppercase tracking-[0.12em] text-[var(--ink)] transition-colors hover:border-[var(--amber)] hover:text-[var(--amber)]"
              >
                <ArrowLeft className="h-3.5 w-3.5" />
                <span>cd ..</span>
              </button>
            </div>
          </div>
        </div>

        <p className="mt-4 text-center font-mono text-[11px] uppercase tracking-[0.18em] text-[var(--ink-faint)]">
          press <kbd className="border border-[var(--rule)] bg-[var(--bg-panel)] px-1.5 py-0.5 text-[10px] text-[var(--ink-dim)]">/</kbd> for the command palette
        </p>
      </section>
    </main>
  );
};

export default NotFound;
