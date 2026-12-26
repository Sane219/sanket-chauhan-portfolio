import { DataTexture, LinearMipmapLinearFilter, RepeatWrapping, SRGBColorSpace, type Texture, TextureLoader } from "three";

/** File in public/textures and the flat texel that stands in for it until it loads, or for good if it fails. */
const FILES = {
  uCliff: { file: "cliff.webp", flat: [139, 116, 97], color: true },
  uCliffRelief: { file: "cliff-relief.webp", flat: [128, 128, 255], color: false },
  uBoulder: { file: "boulder.webp", flat: [157, 145, 129], color: true },
  uBoulderRelief: { file: "boulder-relief.webp", flat: [128, 128, 255], color: false },
} as const;
export type Photos = Record<keyof typeof FILES, { value: Texture }>;

/** A slow connection gets plain stone after this long, and the photographs whenever they arrive. */
const PATIENCE = 6000;

/** Starts the downloads at once. `settled` resolves when they end or patience runs out, and never rejects. */
export function loadPhotos() {
  const loader = new TextureLoader().setPath(`${import.meta.env.BASE_URL}textures/`);
  let closed = false;
  const uniforms = {} as Photos;
  const loads = (Object.keys(FILES) as (keyof Photos)[]).map(async (name) => {
    const { file, flat, color } = FILES[name];
    const prepare = (texture: Texture) => {
      if (color) texture.colorSpace = SRGBColorSpace;
      texture.needsUpdate = true;
      return texture;
    };
    const slot = (uniforms[name] = { value: prepare(new DataTexture(Uint8Array.of(...flat, 255), 1, 1)) });
    try {
      const texture = await loader.loadAsync(file);
      if (closed) return texture.dispose();
      texture.wrapS = texture.wrapT = RepeatWrapping;
      texture.minFilter = LinearMipmapLinearFilter;
      texture.anisotropy = 16;
      slot.value.dispose();
      slot.value = prepare(texture);
    } catch {
      console.warn(`${file} did not load; the keycaps keep a plain stone there`);
    }
  });
  let timer = 0;
  const patience = new Promise<void>((resolve) => (timer = window.setTimeout(resolve, PATIENCE)));
  return {
    uniforms,
    settled: Promise.race([Promise.all(loads), patience]),
    dispose() {
      closed = true;
      window.clearTimeout(timer);
      for (const { value } of Object.values(uniforms)) value.dispose();
    },
  };
}
