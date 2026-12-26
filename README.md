# Sanket Chauhan, portfolio

The site at <https://sane219.github.io/sanket-chauhan-portfolio/>. It is one page about my work as an AI engineer, told as one day of sky: a caped figure wears cloth woven from lines of my own source code, and scrolling weaves more of it. "Hacker mode" in the header switches to a second theme: a night city where one machine of 3,000 armour plates rebuilds itself for every section. The text, resume and contact links work without the 3D scene and without JavaScript.

Built with React, TypeScript, Vite and three.js. Static files only, no server.

## Run it

Needs Node 22.18 or newer.

```sh
npm ci
npm run dev        # http://localhost:5173/sanket-chauhan-portfolio/
npm run typecheck
npm run lint
npm run build      # client build, prerendered HTML, service worker file list
npm run preview    # serves dist/
npm run bake       # refreshes src/content/repos.json from the GitHub API
```

## Deploy

A push to `main` runs `.github/workflows/deploy.yml`: typecheck, lint, bake, build, then GitHub Pages. It also runs once a day so the latest commit of each project stays current. If the GitHub API fails, the build uses the committed `repos.json`.

GitHub turns scheduled runs off after 60 days without activity in the repository. Turn them back on in the Actions tab.

## Asset licences

| Asset | Licence |
|---|---|
| Hanken Grotesk, Sofia Sans Extra Condensed, IBM Plex Mono | SIL Open Font License, texts in `licenses/` |
| `public/models/hero.glb`, from the Universal Base Characters by Quaternius | CC0 1.0, `licenses/hero-model-CC0.txt` |
| `public/textures/`, photo-scanned rock from Poly Haven | CC0 1.0, `public/textures/CREDITS.md` |

The resume and the written content are mine.
