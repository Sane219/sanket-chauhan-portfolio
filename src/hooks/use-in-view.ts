import { useEffect, useRef, useState } from "react";

interface Options {
  /** Trigger only the first time the element enters view. */
  once?: boolean;
  /** Root margin passed to IntersectionObserver. */
  rootMargin?: string;
  /** Threshold passed to IntersectionObserver. */
  threshold?: number | number[];
}

/**
 * Lightweight intersection-observer hook. Returns a ref + a boolean
 * that flips when the element enters the viewport. Designed for
 * scroll-triggered reveals and counters.
 */
export function useInView<T extends HTMLElement = HTMLDivElement>(
  options: Options = {}
) {
  const { once = true, rootMargin = "0px 0px -10% 0px", threshold = 0.15 } = options;
  const ref = useRef<T | null>(null);
  const [inView, setInView] = useState(false);

  useEffect(() => {
    const node = ref.current;
    if (!node) return;

    if (typeof IntersectionObserver === "undefined") {
      setInView(true);
      return;
    }

    const observer = new IntersectionObserver(
      ([entry]) => {
        if (entry.isIntersecting) {
          setInView(true);
          if (once) observer.disconnect();
        } else if (!once) {
          setInView(false);
        }
      },
      { rootMargin, threshold }
    );

    observer.observe(node);
    return () => observer.disconnect();
  }, [once, rootMargin, threshold]);

  return { ref, inView };
}
