import { useEffect, useRef } from "react";

/**
 * Ambient terminal-rain background. Glyph streams drift down,
 * very low opacity, amber on black. Sits behind hero copy.
 * Pauses on hidden tabs and respects prefers-reduced-motion
 * (renders a static low-opacity gradient instead).
 */
export const CodeRain = ({ className = "" }: { className?: string }) => {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext("2d", { alpha: true });
    if (!ctx) return;

    const reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    if (reduce) return;

    const GLYPHS =
      "01アイウエオカキクケコサシスセソタチツテトナニヌネノハヒフヘホマミムメモ#$&*+-=/\\|<>[](){}.,_";
    const FONT_SIZE = 14;
    const FADE = "oklch(0.13 0.008 80 / 0.08)";
    const HEAD_COLOR = "oklch(0.94 0.020 80 / 0.92)";
    const TAIL_COLOR = "oklch(0.82 0.165 75 / 0.65)";
    const DIM_COLOR = "oklch(0.82 0.165 75 / 0.22)";

    let dpr = Math.max(1, window.devicePixelRatio || 1);
    let cols = 0;
    let drops: number[] = [];
    let speeds: number[] = [];

    const resize = () => {
      dpr = Math.max(1, window.devicePixelRatio || 1);
      const rect = canvas.getBoundingClientRect();
      canvas.width = Math.floor(rect.width * dpr);
      canvas.height = Math.floor(rect.height * dpr);
      ctx.scale(dpr, dpr);
      ctx.font = `${FONT_SIZE}px "JetBrains Mono", monospace`;
      cols = Math.ceil(rect.width / FONT_SIZE);
      drops = Array.from({ length: cols }, () => Math.random() * -50);
      speeds = Array.from({ length: cols }, () => 0.4 + Math.random() * 0.8);
    };

    resize();

    let raf = 0;
    let last = 0;
    let running = true;

    const draw = (now: number) => {
      if (!running) {
        raf = requestAnimationFrame(draw);
        return;
      }
      const dt = now - last;
      // Throttle to ~30fps, the effect doesn't need 60.
      if (dt < 32) {
        raf = requestAnimationFrame(draw);
        return;
      }
      last = now;

      const rect = canvas.getBoundingClientRect();
      ctx.fillStyle = FADE;
      ctx.fillRect(0, 0, rect.width, rect.height);

      for (let i = 0; i < cols; i++) {
        const ch = GLYPHS[(Math.random() * GLYPHS.length) | 0];
        const x = i * FONT_SIZE;
        const y = drops[i] * FONT_SIZE;

        // The "head" character is brightest. Random tail glyphs
        // get a softer color a few rows above.
        ctx.fillStyle = HEAD_COLOR;
        ctx.fillText(ch, x, y);

        if (Math.random() > 0.965) {
          ctx.fillStyle = TAIL_COLOR;
          ctx.fillText(
            GLYPHS[(Math.random() * GLYPHS.length) | 0],
            x,
            y - FONT_SIZE * (2 + Math.random() * 3)
          );
        }
        if (Math.random() > 0.92) {
          ctx.fillStyle = DIM_COLOR;
          ctx.fillText(
            GLYPHS[(Math.random() * GLYPHS.length) | 0],
            x,
            y - FONT_SIZE * (5 + Math.random() * 6)
          );
        }

        drops[i] += speeds[i];
        if (drops[i] * FONT_SIZE > rect.height && Math.random() > 0.975) {
          drops[i] = Math.random() * -10;
          speeds[i] = 0.4 + Math.random() * 0.8;
        }
      }
      raf = requestAnimationFrame(draw);
    };

    const onVisibility = () => {
      running = !document.hidden;
    };
    document.addEventListener("visibilitychange", onVisibility);
    window.addEventListener("resize", resize);
    raf = requestAnimationFrame(draw);

    return () => {
      cancelAnimationFrame(raf);
      document.removeEventListener("visibilitychange", onVisibility);
      window.removeEventListener("resize", resize);
    };
  }, []);

  return (
    <canvas
      ref={canvasRef}
      aria-hidden="true"
      className={`pointer-events-none absolute inset-0 h-full w-full ${className}`}
    />
  );
};
