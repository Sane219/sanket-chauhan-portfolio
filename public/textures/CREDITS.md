# Texture credits

Poly Haven releases all of its textures under CC0 1.0 (https://polyhaven.com/license). Licence and authors were checked on each asset page on 2026-12-26.

| Files | Source | Authors | Licence |
| --- | --- | --- | --- |
| `cliff.webp`, `cliff-relief.webp` | [Cliff Side](https://polyhaven.com/a/cliff_side) | Dario Barresi, James Ray Cock (photography), Jenelle van Heerden (processing) | CC0 |
| `boulder.webp`, `boulder-relief.webp` | [Rock Boulder Dry](https://polyhaven.com/a/rock_boulder_dry) | Dimitrios Savva (photography), Rico Cilliers (processing) | CC0 |

Changes: scaled from 2K to 1024 px, colours graded towards limestone, saved as WebP. In the `-relief` files red and green hold the OpenGL normal map and blue holds ambient occlusion.

`wear.webp` packs three textures from [ambientCG](https://ambientcg.com), also CC0 1.0 (https://docs.ambientcg.com/license/): red is [Scratches005](https://ambientcg.com/view?id=Scratches005), green is [SurfaceImperfections015](https://ambientcg.com/view?id=SurfaceImperfections015) and blue is the roughness of [Metal009](https://ambientcg.com/view?id=Metal009). All three were turned to grey and stretched in contrast. `floor-board.webp` and `floor-supply.webp` were baked for this site.

`fx/puff-side.webp` and `fx/puff-body.webp` were made for this site: a noise volume of dust, worn away over 16 frames (4 by 4, left to right, top to bottom) and lit from five sides. `side` holds light from the right, the top and the left in red, green and blue. `body` holds light from below, opacity and light from behind.

`../models/null.glb`, the stone colossus, was built for this site by `art/null/build.py`. Its proportions start from the body in `../models/hero.glb` by [Quaternius](https://quaternius.com), CC0 1.0. The blocks, keycaps, head and hands are self-made.

`../../src/scene/motion/clips.json` holds short pieces of animation, turned to fit the hero's skeleton:

- [Universal Animation Library](https://quaternius.itch.io/universal-animation-library) and [Universal Animation Library 2](https://quaternius.itch.io/universal-animation-library-2) by Quaternius, CC0 1.0.
- [Mesh2Motion](https://github.com/Mesh2Motion/mesh2motion-app) by Scott Petrovic, CC0 1.0 for its animations (commit 342da149).

`art/motion/bake.py` names the clip behind each pose.

The letters of the name in `../models/machine.glb` are outlines from Sofia Sans Extra Condensed, SIL Open Font License 1.1. `../night-still.webp` is a frame of this site.
