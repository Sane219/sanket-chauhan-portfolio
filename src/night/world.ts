/** State the page writes and the machine reads each frame. One object per visit to the night theme. */
export const ROOMS = ["intro", "experience", "skills", "projects", "contact"] as const;
export type Room = (typeof ROOMS)[number];

export interface NightWorld {
  readonly tier: "full" | "lite";
  /** Where the page wants the flight to be: 0 at the first room, 4 at the last. */
  target: number;
  /** Memory stick that stands up, one per job. */
  job: number;
  /** Power phase that carries the load, one per skill. */
  skill: number;
  /** Block of the chip the camera stands beside, one per featured project. */
  project: number;
  /** Set to 1 when a message is sent. The light runs out through the port, then settles. */
  flare: number;
  /** True when panels sit on the left and the machine fills the right. */
  beside: boolean;
  /** Called when the camera comes to rest in a room, and with null when it sets off. */
  arrive: (room: Room | null) => void;
  /** False for visitors who asked for less motion: the flight jumps from room to room. */
  moving: boolean;
}
