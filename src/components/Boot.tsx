import { useEffect, useState } from "react";
import { cn } from "@/lib/utils";

interface BootLine {
  prompt: string;
  text: string;
  delay: number;
  status?: "ok" | "warn";
}

const BOOT_LINES: BootLine[] = [
  { prompt: ">", text: "initializing sanket@chauhan …", delay: 220, status: "ok" },
  { prompt: ">", text: "loading kernel: build v3.0 // 2026-06-07", delay: 380, status: "ok" },
  { prompt: ">", text: "mounting /skills /experience /projects …", delay: 480, status: "ok" },
  { prompt: ">", text: "shell ready. type 'cd ~/about' or scroll to begin", delay: 420 },
];

/**
 * One-shot typewriter. Triggers once when the element enters
 * the viewport. Respects prefers-reduced-motion (skips animation
 * and renders final state).
 */
export const Boot = () => {
  const [visibleCount, setVisibleCount] = useState(0);
  const [inView, setInView] = useState(false);
  const [reduceMotion, setReduceMotion] = useState(false);

  useEffect(() => {
    const mq = window.matchMedia("(prefers-reduced-motion: reduce)");
    setReduceMotion(mq.matches);
    const handler = (e: MediaQueryListEvent) => setReduceMotion(e.matches);
    mq.addEventListener("change", handler);
    return () => mq.removeEventListener("change", handler);
  }, []);

  useEffect(() => {
    if (!inView) return;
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
    advance(0);
    return () => clearTimeout(timer);
  }, [inView, reduceMotion]);

  return (
    <div
      className="border border-[var(--rule)] bg-[var(--bg-panel)] px-4 py-3"
      onMouseEnter={() => setInView(true)}
    >
      <ul className="space-y-1 font-mono text-[12px] leading-relaxed">
        {BOOT_LINES.slice(0, reduceMotion ? BOOT_LINES.length : visibleCount).map((line, i) => (
          <li key={i} className="flex items-baseline gap-2 text-[var(--ink-dim)]">
            <span className="select-none text-[var(--amber)]">{line.prompt}</span>
            <span>{line.text}</span>
            {line.status === "ok" && (
              <span
                className={cn(
                  "ml-auto text-[10px] uppercase tracking-[0.18em] text-[var(--ok)]"
                )}
              >
                [ok]
              </span>
            )}
            {i === visibleCount - 1 && i < BOOT_LINES.length - 1 && !reduceMotion && (
              <span className="ml-1 inline-block h-3 w-2 animate-cursor-blink bg-[var(--amber)] align-middle" />
            )}
          </li>
        ))}
      </ul>
    </div>
  );
};
