# AGENTS.md

One-page portfolio for Sanket Chauhan. React 19, strict TypeScript, Vite, three.js through react-three-fiber. Hosted on GitHub Pages under `/sanket-chauhan-portfolio/`. Read `PRODUCT.md` for the audience and `.impeccable/surfaces/home.md` for the visual direction before changing anything visible.

## Commands

`npm run dev`, `typecheck`, `lint`, `build`, `preview`, `bake`, `check:shots` (run it after changing `saga.ts` or `shots.ts`). CI runs typecheck, lint, bake and build. There is no test runner; `scripts/prerender.mjs` fails the build when the page does not render in Node or a project title is missing.

## Map

- `src/content/` facts: `profile.ts`, `projects.ts`, `corpus.json` (real source lines), `repos.json` (written by `npm run bake`), `repos.ts` (`latestCommit(slug)`).
- `src/ui/` the HTML page. It must be complete without the 3D scene.
- `src/scene/` the 3D scene. `world.ts` is the shared contract, `driver.ts` the only frame loop and the only writer of `world`.
- `src/scene/saga.ts` (where hero and Null are) and `shots.ts` (where the camera is) are pure functions of `world.act`, so the fight also runs backwards. Whole acts are the sections.
- `src/scene/bout.ts` and `bouts/` what the two do while a section is read, on a second clock, `world.bout.beat`. Every `data-beat` element in a section is one beat, and the score in `bouts/` has to have as many.
- `src/night/` the hacker theme. `journey.ts` is the camera route, `rooms.ts` what each room does while it is read, `blocks.ts` the working blocks of the projects.
- `src/App.tsx` picks the 3D tier and loads `scene/Stage` lazily.
- `scripts/prerender.mjs` writes the rendered page into `dist/index.html` and the build id and file list into `dist/sw.js`.
- `public/` files copied as they are: `sw.js`, `404.html`, manifest, icons, fonts, models, textures (sources in `textures/CREDITS.md`).

## Rules

- Rendering must not read `window`, `document`, `location`, the clock or random numbers, or the build or hydration breaks. Use effects.
- Text must not start at `opacity: 0` in the first render; it would stay hidden without JavaScript.
- Read `world` inside `useFrame` and never write to it. No setState and no allocation per frame. Dispose what you create.
- Prefix hand-built URLs with `import.meta.env.BASE_URL`. `404.html` spells the base path out.
- Every fact comes from the resume or a repository. Do not invent metrics, clients or quotes.
- The content security policy is in `vite.config.ts` and applies to builds only. Nothing loads from other origins, so host new assets here and check a production build.
- Other projects share the origin `sane219.github.io`. Keep the cache prefix in `sw.js`, and prefix any storage key.
- Files in `assets/`, `fonts/`, `models/`, `stills/` and `textures/` are served from the cache first. Any changed file in `dist/` gives a new build id, which drops the old cache.
- Only MIT, OFL, CC0 or self-written assets and code, with the licence text in `licenses/`.

## Git

`type(scope): subject`, no AI attribution. A push to `main` deploys, so push only when asked.
