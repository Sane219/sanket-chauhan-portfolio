import type { MouseEvent } from "react";

interface GapProps {
  says: string;
  /** The section that follows, for people who came to read. */
  next: string;
  onSkip: (e: MouseEvent, target: string) => void;
}

/** Open sky between two sections, where one scene of the fight plays. Without the 3D scene it takes no room. */
export const Gap = ({ says, next, onSkip }: GapProps) => (
  <div className="gap" data-gap>
    <div className="caption cloth indigo">
      <p>{says}</p>
      <a className="link" href={next} onClick={(e) => onSkip(e, next)}>
        Skip<span className="sr"> this scene</span>
      </a>
    </div>
  </div>
);
