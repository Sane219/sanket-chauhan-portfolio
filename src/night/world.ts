/** State the page writes and the machine reads each frame. One object per visit to the night theme. */
export const ROOMS = ["intro", "experience", "skills", "projects", "contact"] as const;
export type Room = (typeof ROOMS)[number];

/** Where the page set one letter of the name, in pixels from the top left of the first screen. */
export interface Letter {
  char: string;
  x: number;
  base: number;
  em: number;
}

export interface NightWorld {
  /** The name as the page laid it out. The machine stands the same letters in the room. */
  name: Letter[];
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
  /** 0..1: how near the network plug is to its port. Filling in the form brings it closer, sending pushes it home. */
  link: number;
  /** True when panels sit on the left and the machine fills the right. */
  beside: boolean;
  /** Called when the camera comes to rest in a room, and with null when it sets off. */
  arrive: (room: Room | null) => void;
  /** False for visitors who asked for less motion: the flight jumps from room to room. */
  moving: boolean;
}
