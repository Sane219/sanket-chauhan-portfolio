import type { RefObject } from "react";
import { gsap, MOVES, ScrollTrigger, useGSAP } from "./motion";

/** How each piece of cloth gives under a hand: the point it hangs from, and its lean in degrees. */
const PIECES = [
  { find: ".length", origin: "50% 0%", lean: 0.2, hung: "top" },
  { find: ".selvedge", origin: "50% 0%", lean: 0.3, hung: "top" },
  { find: ".panel", origin: "50% 0%", lean: 0.5, hung: "top" },
  { find: ".ribbon", origin: "100% 50%", lean: 0.55, hung: "side" },
] as const;

/** A piece of cloth leans towards the pointer from where it hangs, and a crease of light follows below the hand. */
export function useHand(page: RefObject<HTMLElement | null>) {
  useGSAP(
    () => {
      const mm = gsap.matchMedia();
      mm.add(MOVES, () => {
        const off = new AbortController();
        const listen = { signal: off.signal };
        for (const { find, origin, lean, hung } of PIECES) {
          for (const piece of gsap.utils.toArray<HTMLElement>(find, page.current)) {
            const crease = piece.querySelector(".crease i");
            if (!crease) continue;
            const slow = { duration: 0.8, ease: "power3.out" };
            const tilt = gsap.quickTo(piece, "rotation", slow);
            const x = gsap.quickTo(crease, "x", { duration: 0.45, ease: "power3.out" });
            const y = gsap.quickTo(crease, "y", { duration: 0.45, ease: "power3.out" });
            const stitch = piece.querySelector(".stitch");
            const tugX = stitch && gsap.quickTo(stitch, "x", slow);
            const tugY = stitch && gsap.quickTo(stitch, "y", slow);
            gsap.set(piece, { transformOrigin: origin });

            /** `jump` puts the crease under the hand at once, so it does not fly in from where it was last. */
            const feel = (clientX: number, clientY: number, jump: boolean) => {
              const box = piece.getBoundingClientRect();
              const left = clientX - box.left;
              const top = clientY - box.top;
              if (jump) gsap.set(crease, { x: left, y: top });
              x(left, jump ? left : undefined);
              y(top, jump ? top : undefined);
              return { across: gsap.utils.clamp(-1, 1, (left / box.width) * 2 - 1), down: gsap.utils.clamp(-1, 1, (top / box.height) * 2 - 1) };
            };
            const pull = (e: PointerEvent, jump: boolean) => {
              const { across, down } = feel(e.clientX, e.clientY, jump);
              // A finger is there to scroll: it gets the crease, and the cloth stays put.
              if (e.pointerType === "touch") return;
              tilt(hung === "top" ? across * lean : -down * lean);
              tugX?.(across * 3);
              tugY?.(down * 3);
            };
            piece.addEventListener("pointerenter", (e) => pull(e, true), listen);
            piece.addEventListener("pointermove", (e) => pull(e, false), listen);
            const press = (scale: number) => gsap.to(piece, { scale, duration: 0.45, ease: "power3.out", overwrite: "auto" });
            piece.addEventListener("pointerdown", (e) => {
              if (!(e.target instanceof Element && e.target.closest(".pull"))) press(0.993);
            }, listen);
            piece.addEventListener("pointerup", () => press(1), listen);
            piece.addEventListener("pointerleave", () => {
              press(1);
              tilt(0);
              tugX?.(0);
              tugY?.(0);
            }, listen);
            piece.addEventListener("focusin", (e) => {
              if (!(e.target instanceof Element) || !e.target.matches(":focus-visible")) return;
              const box = e.target.getBoundingClientRect();
              feel(box.left + box.width / 2, box.top + box.height / 2, true);
            }, listen);
          }
        }
        return () => off.abort();
      });
    },
    { scope: page },
  );
}

/** Puts the header away while the visitor reads on, and brings it back for a scroll up or an open stretch of sky. */
export function useTuck(page: RefObject<HTMLElement | null>, header: RefObject<HTMLElement | null>) {
  useGSAP(
    () => {
      const sections = gsap.utils
        .toArray<HTMLElement>("[data-act]:not(#top)", page.current)
        .map((trigger) => ScrollTrigger.create({ trigger, start: "top 80", end: "bottom 80" }));
      let last = 0;
      ScrollTrigger.create({
        start: 0,
        end: "max",
        onUpdate: (self) => {
          const by = self.scroll() - last;
          // At the end of the page there is nothing left to read on to.
          const reading = self.progress < 0.995 && sections.some((s) => s.isActive);
          if (reading && Math.abs(by) < 4) return;
          last += by;
          // A jump lands on a heading, with nothing to uncover yet.
          header.current?.toggleAttribute("data-tucked", reading && by > 0 && by < innerHeight);
        },
      });
    },
    { scope: page },
  );
}
