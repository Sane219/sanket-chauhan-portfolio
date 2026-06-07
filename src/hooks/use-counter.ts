import { useEffect, useState } from "react";

interface Options {
  /** Final value to count to. */
  to: number;
  /** Start counting only when true (e.g. element in view). */
  start: boolean;
  /** Total duration in ms. */
  duration?: number;
  /** Decimal places to keep on the formatted value. */
  decimals?: number;
}

const ease = (t: number) => 1 - Math.pow(1 - t, 4);

/**
 * Counts from 0 → `to` over `duration` ms once `start` flips true.
 * Respects prefers-reduced-motion (jumps straight to final value).
 */
export function useCounter({ to, start, duration = 1400, decimals = 0 }: Options) {
  const [value, setValue] = useState(0);

  useEffect(() => {
    if (!start) return;

    const reduce =
      typeof window !== "undefined" &&
      window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    if (reduce) {
      setValue(to);
      return;
    }

    let raf = 0;
    const t0 = performance.now();
    const step = (now: number) => {
      const t = Math.min(1, (now - t0) / duration);
      setValue(to * ease(t));
      if (t < 1) raf = requestAnimationFrame(step);
    };
    raf = requestAnimationFrame(step);
    return () => cancelAnimationFrame(raf);
  }, [to, start, duration]);

  return decimals ? value.toFixed(decimals) : Math.round(value).toString();
}
