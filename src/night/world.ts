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

/** What the pointer or the keyboard focus is on. Every kind has its own answer in the machine. */
export type Point =
  | { kind: "nothing" }
  /** An hour of the commit strip, with its commits as a share of the busiest hour. */
  | { kind: "hour"; hour: number; share: number }
  /** A line of the open job. */
  | { kind: "line"; line: number }
  /** A line of source of the open project. */
  | { kind: "source"; line: number }
  /** A row of the list of other projects. */
  | { kind: "other"; row: number }
  | { kind: "field"; field: number };
export const NOTHING: Point = { kind: "nothing" };

/** Screens of scrolling the camera waits in each room, so there is something to play with before it leaves. */
export const REST: Record<Room, number> = { intro: 0.7, experience: 1.5, skills: 1.2, projects: 1.4, contact: 0.9 };

/** The page is the only writer, except for `arrive`, which the machine calls. */
export interface NightWorld {
  /** The name as the page laid it out. The machine stands the same letters in the room. */
  name: Letter[];
  readonly tier: "full" | "lite";
  /** Where the page wants the flight to be: 0 at the first room, 4 at the last. */
  target: number;
  /** 0..1: how far the scrollbar has got through the rest of the current room. */
  play: number;
  /** The open job, and how many lines it has. Its memory stick is out, with one live chip per line. */
  job: number;
  lines: number;
  /** Power phase that carries the load, one per skill, and how many tools the skill has. */
  skill: number;
  tools: number;
  /** Block of the chip the camera stands beside, one per featured project. */
  project: number;
  point: Point;
  /** Characters typed or deleted in the form so far. Each one is a packet on the cable. */
  strokes: number;
  /** Which fields of the form are complete. Each one seats the network plug further and lights a pair of its wires. */
  filled: boolean[];
  /** Messages sent so far. */
  sent: number;
  /** True when panels sit on the left and the machine fills the right. */
  beside: boolean;
  /** Called when the camera comes to rest in a room, and with null when it sets off. */
  arrive: (room: Room | null) => void;
  /** False for visitors who asked for less motion: the flight jumps from room to room. */
  moving: boolean;
  /** The visitor stopped everything that moves by itself. Scrolling and choices still change the picture. */
  paused: boolean;
}
