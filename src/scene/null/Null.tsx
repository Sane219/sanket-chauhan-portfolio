import type { SceneProps } from "../world";

/** Null, the colossus. Reads `world.saga.foe`. */
export function Null({ world }: SceneProps) {
  void world;
  return null;
}
