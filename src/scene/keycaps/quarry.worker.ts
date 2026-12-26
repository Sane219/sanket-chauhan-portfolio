import type { Tier } from "../world";
import { carve, type Carved, topAt } from "./carve";
import { measure } from "./field";
import { cellOf, SHAPES, type ShapeName } from "./layout";
import { createNoise } from "./noise";

export interface QuarryOrder {
  tier: Tier;
  /** Legend coverage from `drawLegends`. */
  ink: Uint8Array<ArrayBuffer>;
}
export type QuarryMessage =
  | { kind: "textures"; noise: Uint8Array<ArrayBuffer>; legends: Uint8Array<ArrayBuffer> }
  | { kind: "shape"; name: ShapeName; carved: Carved }
  | { kind: "done" };

const send = (message: QuarryMessage, transfer: Transferable[] = []) => self.postMessage(message, { transfer });

/** Cuts every shape off the main thread. Enter is first in SHAPES, so the hero has ground at once. */
self.onmessage = ({ data: { tier, ink } }: MessageEvent<QuarryOrder>) => {
  const noise = createNoise();
  const legends = measure(ink);
  send({ kind: "textures", noise: noise.texels, legends }, [noise.texels.buffer, legends.buffer]);
  for (const name of Object.keys(SHAPES) as ShapeName[]) {
    const carved = carve(SHAPES[name], cellOf(name, tier), noise);
    if (name === "enter") {
      const lift = topAt(carved, 0, 0, 0.35);
      for (let i = 1; i < carved.position.length; i += 3) carved.position[i] -= lift;
    }
    send({ kind: "shape", name, carved }, Object.values(carved).map((a) => a.buffer));
  }
  send({ kind: "done" });
};
