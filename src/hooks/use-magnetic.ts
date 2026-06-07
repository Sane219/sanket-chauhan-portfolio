import { useEffect, useRef } from "react";

/**
 * Subtle magnetic-cursor hover. Pulls the element a few pixels toward
 * the cursor while the cursor is inside its bounding box. Disabled
 * on coarse pointers (touch) and prefers-reduced-motion.
 */
export function useMagnetic<T extends HTMLElement = HTMLAnchorElement>(strength = 0.18) {
  const ref = useRef<T | null>(null);

  useEffect(() => {
    const node = ref.current;
    if (!node) return;

    const coarse = window.matchMedia("(pointer: coarse)").matches;
    const reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    if (coarse || reduce) return;

    let raf = 0;
    const handle = (e: MouseEvent) => {
      const rect = node.getBoundingClientRect();
      const x = e.clientX - (rect.left + rect.width / 2);
      const y = e.clientY - (rect.top + rect.height / 2);
      cancelAnimationFrame(raf);
      raf = requestAnimationFrame(() => {
        node.style.transform = `translate3d(${x * strength}px, ${y * strength}px, 0)`;
      });
    };
    const reset = () => {
      cancelAnimationFrame(raf);
      raf = requestAnimationFrame(() => {
        node.style.transform = "translate3d(0,0,0)";
      });
    };

    node.addEventListener("mousemove", handle);
    node.addEventListener("mouseleave", reset);
    return () => {
      node.removeEventListener("mousemove", handle);
      node.removeEventListener("mouseleave", reset);
      cancelAnimationFrame(raf);
    };
  }, [strength]);

  return ref;
}
