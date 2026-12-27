import { useRef, type MouseEvent } from "react";
import { ScrollTrigger, useGSAP } from "./motion";

interface GapProps {
  says: string;
  /** The section that follows, for people who came to read. */
  next: string;
  onSkip: (e: MouseEvent, target: string) => void;
}

/** Open sky between two sections, where one scene of the fight plays. Without the 3D scene it takes no room. */
export function Gap({ says, next, onSkip }: GapProps) {
  const ref = useRef<HTMLDivElement>(null);
  const caption = useRef<HTMLDivElement>(null);
  useGSAP(
    () => {
      // The caption stops sticking after 140 % of a screen. It has to be gone before it starts to travel.
      ScrollTrigger.create({ trigger: ref.current, start: "top -125%", end: "max", toggleClass: { targets: caption.current, className: "over" } });
    },
    { scope: ref },
  );
  return (
    <div className="gap" data-gap ref={ref}>
      <div className="caption cloth indigo" ref={caption}>
        <p>{says}</p>
        <a className="link" href={next} onClick={(e) => onSkip(e, next)}>
          Skip<span className="sr"> this scene</span>
        </a>
      </div>
    </div>
  );
}
