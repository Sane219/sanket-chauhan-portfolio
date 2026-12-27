import { type Bout, ends, stray } from "./score";

const BEATS = 4;
const { hero, foe, shot } = ends(1, BEATS);

export const story: Bout = {
  beats: BEATS,
  hero: [hero[0], hero[1]],
  foe: [foe[0], foe[1]],
  film: [shot[0], shot[1]],
  hits: [],
  moves: [],
  idle({ time, saga }, calm) {
    saga.foe.at[0] += 2 * calm * stray(time, 0.05, 1);
  },
};
