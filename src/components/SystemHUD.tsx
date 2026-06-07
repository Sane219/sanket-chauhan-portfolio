import { useEffect, useRef, useState } from "react";

/**
 * Floating operator HUD pinned to the top-right corner. Live time,
 * uptime since page-load, fake "load avg" that drifts plausibly,
 * and a network heartbeat. Decorative, but reinforces the "live
 * operator console" frame the rest of the page is building.
 *
 * Compact mode kicks in below md so it stays out of the way.
 */
export const SystemHUD = () => {
  const t0 = useRef(performance.now());
  const [tick, setTick] = useState(0);
  const [load, setLoad] = useState<[number, number, number]>([0.42, 0.31, 0.18]);
  const [pulse, setPulse] = useState(0);

  useEffect(() => {
    const reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    const id = setInterval(() => setTick((t) => t + 1), 1000);
    const drift = setInterval(() => {
      if (reduce) return;
      setLoad(([a, b, c]) => {
        const jitter = () => (Math.random() - 0.5) * 0.06;
        const clamp = (n: number) => Math.max(0.05, Math.min(1.5, n + jitter()));
        return [clamp(a), clamp(b), clamp(c)];
      });
      setPulse((p) => (p + 1) % 4);
    }, 1800);
    return () => {
      clearInterval(id);
      clearInterval(drift);
    };
  }, []);

  const elapsed = Math.floor((performance.now() - t0.current) / 1000);
  const hh = String(Math.floor(elapsed / 3600)).padStart(2, "0");
  const mm = String(Math.floor((elapsed % 3600) / 60)).padStart(2, "0");
  const ss = String(elapsed % 60).padStart(2, "0");

  const now = new Date();
  const time = `${String(now.getHours()).padStart(2, "0")}:${String(
    now.getMinutes()
  ).padStart(2, "0")}:${String(now.getSeconds()).padStart(2, "0")}`;

  // Tick is referenced so React re-renders every second. ESLint
  // would otherwise flag it as unused.
  void tick;

  return (
    <aside
      aria-hidden="true"
      className="pointer-events-none fixed right-4 top-14 z-40 hidden font-mono text-[10px] uppercase tracking-[0.18em] text-[var(--ink-muted)] md:block"
    >
      <div className="border border-[var(--rule)] bg-[var(--bg-panel)]/85 px-3 py-2 backdrop-blur">
        <div className="flex items-center justify-between gap-4">
          <span className="text-[var(--ink-faint)]">utc+5:30</span>
          <span className="tabular-nums text-[var(--ink)]">{time}</span>
        </div>
        <div className="mt-1 flex items-center justify-between gap-4">
          <span className="text-[var(--ink-faint)]">uptime</span>
          <span className="tabular-nums text-[var(--ink-dim)]">
            {hh}:{mm}:{ss}
          </span>
        </div>
        <div className="mt-1 flex items-center justify-between gap-4">
          <span className="text-[var(--ink-faint)]">load</span>
          <span className="tabular-nums text-[var(--ink-dim)]">
            {load.map((n) => n.toFixed(2)).join(" ")}
          </span>
        </div>
        <div className="mt-2 flex items-center justify-between gap-4 border-t border-[var(--rule)] pt-1.5">
          <span className="text-[var(--ink-faint)]">net</span>
          <span className="flex items-center gap-1">
            {[0, 1, 2, 3].map((i) => (
              <span
                key={i}
                className="h-1.5 w-1.5 transition-colors"
                style={{
                  background:
                    i === pulse ? "var(--amber)" : "var(--rule-bright)",
                }}
              />
            ))}
            <span className="ml-1 text-[var(--ok)]">ok</span>
          </span>
        </div>
      </div>
    </aside>
  );
};
