import { useRef } from "react";
import { powers } from "@/content/profile";
import { Backdrop } from "./Backdrop";
import { Crease, type Dispatch } from "./cloth";
import { gsap, MOVES, useGSAP } from "./motion";

const DYES = ["crimson", "indigo", "", "gold", "violet", "crimson", ""];

/** Seven ribbons pulled in from the right edge; the cape keeps the left. */
export function Powers({ dispatch }: { dispatch: Dispatch }) {
  const ref = useRef<HTMLElement>(null);
  useGSAP(
    () => {
      const mm = gsap.matchMedia();
      mm.add(MOVES, () => {
        gsap.utils.toArray<HTMLElement>(".ribbon", ref.current).forEach((ribbon, i) => {
          gsap.from(ribbon, {
            xPercent: 104,
            skewX: i % 2 ? -7 : 7,
            ease: "power2.out",
            scrollTrigger: { trigger: ribbon.parentElement, start: "top 96%", end: "top 58%", scrub: 0.6 },
          });
        });
      });
    },
    { scope: ref },
  );
  return (
    <section data-act="powers" id="powers" className="powers" ref={ref} tabIndex={-1} aria-labelledby="powers-title">
      <Backdrop act="powers" />
      <h2 id="powers-title" className="tape cloth gold">Powers</h2>
      <ul>
        {powers.map((power, i) => (
          <li key={power.name} data-beat onPointerEnter={() => dispatch({ type: "touch", item: i })}>
            <div className={`ribbon cloth ${DYES[i]}`}>
              <Crease />
              <h3>{power.name}</h3>
              <div>
                <p>{power.does}</p>
                <p className="tools">{power.tools.join(", ")}</p>
              </div>
            </div>
          </li>
        ))}
      </ul>
    </section>
  );
}
