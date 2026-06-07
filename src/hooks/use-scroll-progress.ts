import { useEffect, useState } from "react";

/**
 * Vim-style scroll progress glued to the bottom of the page.
 * Reads `% line / column` from the actual scroll position so the
 * status footer feels real, not decorative.
 */
export const useScrollProgress = () => {
  const [pct, setPct] = useState(0);

  useEffect(() => {
    let raf = 0;
    const update = () => {
      const h = document.documentElement;
      const max = h.scrollHeight - h.clientHeight;
      const next = max > 0 ? Math.min(100, Math.max(0, (h.scrollTop / max) * 100)) : 0;
      setPct(next);
    };
    const onScroll = () => {
      cancelAnimationFrame(raf);
      raf = requestAnimationFrame(update);
    };
    update();
    window.addEventListener("scroll", onScroll, { passive: true });
    window.addEventListener("resize", onScroll);
    return () => {
      cancelAnimationFrame(raf);
      window.removeEventListener("scroll", onScroll);
      window.removeEventListener("resize", onScroll);
    };
  }, []);

  return pct;
};
