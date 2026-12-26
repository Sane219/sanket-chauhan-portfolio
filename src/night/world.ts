/** State the page writes and the machine reads each frame. One object per visit to the night theme. */
export const ROOMS = ["intro", "experience", "skills", "projects", "contact"] as const;
export type Room = (typeof ROOMS)[number];

export interface NightWorld {
  readonly tier: "full" | "lite";
  /** What the plates are building, e.g. "intro" or "projects:2". */
  formation: string;
  /** Skill under the pointer, or -1. */
  skill: number;
  /** Set to 1 when a message is sent. The signal burns, then settles. */
  flare: number;
  /** True when panels sit on the left and the machine stands on the right. */
  beside: boolean;
  /** False for visitors who asked for less motion: plates change place without travelling. */
  moving: boolean;
}
