import { useId, useRef, type AnchorHTMLAttributes } from "react";
import type { Command } from "@/scene/world";
import { gsap, MOVES, useGSAP } from "./motion";

export type Dispatch = (command: Command) => void;

export const Stitch = () => (
  <svg className="stitch" aria-hidden>
    <rect width="100%" height="100%" rx="3" />
  </svg>
);

/** The fold of light that follows the hand. See hand.ts. */
export const Crease = () => (
  <span className="crease" aria-hidden>
    <i />
  </span>
);

/** Cross-stitch joining two pieces of cloth. */
export function Seam({ className = "", color = "var(--gold)" }: { className?: string; color?: string }) {
  const id = useId();
  return (
    <svg className={`seam ${className}`} aria-hidden>
      <pattern id={id} width="16" height="18" patternUnits="userSpaceOnUse">
        <path d="M3 4 13 14M13 4 3 14" stroke={color} strokeWidth="2.4" strokeLinecap="round" />
      </pattern>
      <rect width="100%" height="18" fill={`url(#${id})`} />
    </svg>
  );
}

export const External = (props: AnchorHTMLAttributes<HTMLAnchorElement>) => (
  <a target="_blank" rel="noreferrer" {...props} className={props.className ?? "link"} />
);

/** Leans an element towards a fine pointer that comes near it. */
export function useMagnet<T extends HTMLElement>() {
  const ref = useRef<T>(null);
  useGSAP(() => {
    const el = ref.current;
    if (!el) return;
    const mm = gsap.matchMedia();
    mm.add(`(pointer: fine) and ${MOVES}`, () => {
      const x = gsap.quickTo(el, "x", { duration: 0.5, ease: "power3.out" });
      const y = gsap.quickTo(el, "y", { duration: 0.5, ease: "power3.out" });
      const move = (e: PointerEvent) => {
        const box = el.getBoundingClientRect();
        x((e.clientX - box.left - box.width / 2) * 0.18);
        y((e.clientY - box.top - box.height / 2) * 0.22);
      };
      const leave = () => {
        x(0);
        y(0);
      };
      el.addEventListener("pointermove", move);
      el.addEventListener("pointerleave", leave);
      return () => {
        el.removeEventListener("pointermove", move);
        el.removeEventListener("pointerleave", leave);
      };
    });
  });
  return ref;
}
