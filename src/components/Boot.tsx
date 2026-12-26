import { useEffect, useState } from "react";
import { cn } from "@/lib/utils";

interface BootLine {
  prompt: string;
  text: string;
  delay: number;
  status?: "ok" | "warn" | "info";
}

const BOOT_LINES: BootLine[] = [
  { prompt: ">", text: "initializing sanket@chauhan …", delay: 180, status: "ok" },
  { prompt: ">", text: "loading kernel: build v3.2 // 2026-12-26", delay: 320, status: "ok" },
  { prompt: ">", text: "checking inference gateway …", delay: 280, status: "ok" },
  { prompt: ">", text: "mounting /skills /experience /projects …", delay: 320, status: "ok" },
  { prompt: ">", text: "warming up vLLM cache, 7b · phi-4-mini", delay: 280, status: "info" },
  { prompt: ">", text: "shell ready — type 'cd ~/about' or scroll to begin", delay: 380 },
];

const STATUS_COLOR: Record<NonNullable<BootLine["status"]>, string> = {
  ok: "var(--ok)",
  warn: "var(--alert)",
  info: "var(--amber)",
};

const STATUS_LABEL: Record<NonNullable<BootLine["status"]>, string> = {
  ok: "[ok]",
  warn: "[warn]",
  info: "[info]",
};

/**
 * Boot sequence. Auto-runs on mount so the page feels alive
 * immediately. Respects prefers-reduced-motion (renders the
 * final state without any timing).
 */
export const Boot = () => {
  const [visibleCount, setVisibleCount] = useState(0);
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
      setVisibleCount(BOOT_LINES.length);
      return;
    }
    let timer: ReturnType<typeof setTimeout>;
    const advance = (i: number) => {
      if (i >= BOOT_LINES.length) return;
      setVisibleCount(i + 1);
      timer = setTimeout(() => advance(i + 1), BOOT_LINES[i].delay);
    };
    // small initial delay so the page settles before lines start.
    timer = setTimeout(() => advance(0), 280);
    return () => clearTimeout(timer);
  }, [reduceMotion]);

  const done = visibleCount >= BOOT_LINES.length;

  return (
    <div className="border border-[var(--rule)] bg-[var(--bg-panel)]">
      <header className="flex items-center justify-between border-b border-[var(--rule)] px-3 py-1.5 font-mono text-[10px] uppercase tracking-[0.2em] text-[var(--ink-muted)]">
        <span className="flex items-center gap-2">
          <span
            className={cn(
              "h-1.5 w-1.5",
              done ? "bg-[var(--ok)]" : "animate-glow-pulse bg-[var(--amber)]"
            )}
          />
          <span>boot.log</span>
        </span>
        <span className="tabular-nums text-[var(--ink-faint)]">
          {visibleCount}/{BOOT_LINES.length}
        </span>
      </header>
      <ul className="space-y-1 px-4 py-3 font-mono text-[12px] leading-relaxed">
        {BOOT_LINES.slice(0, reduceMotion ? BOOT_LINES.length : visibleCount).map(
          (line, i) => (
            <li
              key={i}
              className="flex items-baseline gap-2 text-[var(--ink-dim)] animate-boot-in"
              style={{ animationDelay: `${i * 30}ms` }}
            >
              <span className="select-none text-[var(--amber)]">{line.prompt}</span>
              <span className="flex-1">{line.text}</span>
              {line.status && (
                <span
                  className="ml-auto text-[10px] uppercase tracking-[0.18em]"
                  style={{ color: STATUS_COLOR[line.status] }}
                >
                  {STATUS_LABEL[line.status]}
                </span>
              )}
              {i === visibleCount - 1 && i < BOOT_LINES.length - 1 && !reduceMotion && (
                <span className="ml-1 inline-block h-3 w-2 animate-cursor-blink bg-[var(--amber)] align-middle" />
              )}
            </li>
          )
        )}
        {done && (
          <li className="mt-1 flex items-baseline gap-2 border-t border-[var(--rule)] pt-2 font-mono text-[11px] text-[var(--ok)] animate-boot-in">
            <span>✓</span>
            <span>system online — listening for input</span>
          </li>
        )}
      </ul>
    </div>
  );
};
