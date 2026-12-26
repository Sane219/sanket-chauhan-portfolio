---
name: Sanket Chauhan, portfolio
description: One page told as one day of sky, with text on woven cloth and a caped figure whose cape is made of source code.
colors:
  crimson: "#b5122b"
  crimson-deep: "#6f0a1e"
  crimson-cloth: "#a81029"
  crimson-label: "#8c0f24"
  gold: "#f3b73a"
  gold-cloth: "#eeb23a"
  linen: "#f4ecdf"
  cream: "#fdf3e4"
  cream-violet: "#f8eee2"
  ink: "#1c1533"
  dawn-peach: "#f6b794"
  indigo-cloth: "#1c2560"
  night-indigo: "#131a4a"
  violet-cloth: "#4b2f67"
  copper-thread: "#ef9a62"
  blue-thread: "#2f7ec8"
  file-lavender: "#b9bfe6"
  field-paper: "#fffaf1"
  field-border: "#7c6c62"
  stone-light: "#e9e1d2"
  stone-mid: "#c4baa8"
  stone-shade: "#a99e8c"
  stone-side: "#6d6458"
  stone-side-deep: "#4d463f"
  key-face: "#ddd3c2"
  pattern-paper: "#ecdcbc"
  pattern-piece: "#f8eed8"
  fold-button: "#f6ead0"
typography:
  name:
    fontFamily: "Jacquard 24, Hanken Grotesk, serif"
    fontSize: "round(down, min(17.6vw, 37svh), 21.5px)"
    fontWeight: 400
    lineHeight: 1
  section-title:
    fontFamily: "Jacquard 24, Hanken Grotesk, serif"
    fontSize: "clamp(3rem, 7vw, 6.5rem)"
    fontWeight: 400
    lineHeight: 0.9
  product-name:
    fontFamily: "Hanken Grotesk, system-ui, sans-serif"
    fontSize: "clamp(3rem, 6vw, 5.6rem)"
    fontWeight: 800
    lineHeight: 0.95
    letterSpacing: "-0.035em"
  employer-lead:
    fontFamily: "Hanken Grotesk, system-ui, sans-serif"
    fontSize: "clamp(3rem, 6.4vw, 5.6rem)"
    fontWeight: 800
    lineHeight: 0.95
    letterSpacing: "-0.04em"
  employer:
    fontFamily: "Hanken Grotesk, system-ui, sans-serif"
    fontSize: "clamp(2rem, 3vw, 2.7rem)"
    fontWeight: 800
    lineHeight: 1
    letterSpacing: "-0.03em"
  tagline:
    fontFamily: "Hanken Grotesk, system-ui, sans-serif"
    fontSize: "clamp(1.3rem, 2vw, 1.75rem)"
    fontWeight: 650
    lineHeight: 1.25
  pitch:
    fontFamily: "Hanken Grotesk, system-ui, sans-serif"
    fontSize: "clamp(1.2rem, 1.6vw, 1.45rem)"
    fontWeight: 500
    lineHeight: 1.4
  body:
    fontFamily: "Hanken Grotesk, system-ui, sans-serif"
    fontSize: "1.0625rem"
    fontWeight: 400
    lineHeight: 1.55
  button:
    fontFamily: "Hanken Grotesk, system-ui, sans-serif"
    fontSize: "1.15rem"
    fontWeight: 650
  code:
    fontFamily: "Plex Mono, ui-monospace, monospace"
    fontSize: "clamp(0.7rem, 0.95vw, 0.86rem)"
    fontWeight: 400
    lineHeight: 1.15
rounded:
  hem: "3px"
  key: "4px"
  patch: "5px 7px 6px 8px / 7px 5px 8px 6px"
  keycap: "7px"
spacing:
  gutter: "clamp(1.1rem, 5vw, 6rem)"
  hem-inset: "9px"
  button-hem-inset: "6px"
components:
  cloth-linen:
    backgroundColor: "{colors.linen}"
    textColor: "{colors.ink}"
  cloth-crimson:
    backgroundColor: "{colors.crimson-cloth}"
    textColor: "{colors.cream}"
  cloth-indigo:
    backgroundColor: "{colors.indigo-cloth}"
    textColor: "{colors.linen}"
  cloth-violet:
    backgroundColor: "{colors.violet-cloth}"
    textColor: "{colors.cream-violet}"
  cloth-gold:
    backgroundColor: "{colors.gold-cloth}"
    textColor: "{colors.ink}"
  button-cloth:
    backgroundColor: "{colors.crimson-cloth}"
    textColor: "{colors.cream}"
    typography: "{typography.button}"
    rounded: "{rounded.patch}"
    padding: "0.7rem 1.9rem 0.8rem"
    height: "3.5rem"
  button-stone:
    backgroundColor: "{colors.stone-mid}"
    textColor: "{colors.ink}"
    typography: "{typography.button}"
    rounded: "{rounded.keycap}"
    padding: "0.7rem 1.9rem 0.8rem"
    height: "3.5rem"
  field:
    backgroundColor: "{colors.field-paper}"
    textColor: "{colors.ink}"
    rounded: "{rounded.hem}"
    padding: "0.65rem 0.8rem"
  nav:
    backgroundColor: "{colors.linen}"
    textColor: "{colors.ink}"
    rounded: "{rounded.hem}"
  key-hint:
    backgroundColor: "{colors.key-face}"
    textColor: "{colors.ink}"
    rounded: "{rounded.key}"
---

# Design System: Sanket Chauhan, portfolio

Recorded on 2026-12-26 from the code on branch `redesign/woven`. Where this file and the code disagree, the code is right and this file needs an update.

## Overview

**Creative North Star: "The Woven Day"**

The page is one day of open sky, from dawn to night. A caped figure stands in it, and his cape carries lines of Sanket's own source code. Scrolling moves the day forward and weaves more of the cape.

Three materials carry the page: cloth, thread and stone. Text sits on cloth, or on pattern paper in the "Lay it flat" view. Two things sit straight on the sky, and both are thread: the woven name, and the gold message above the contact letter. Thread marks edges, links and joins. Stone is for keys: the keycaps in the scene and the Projects button.

The HTML page is complete without the 3D scene. The scene is a layer behind it, and still frames of the same scene stand in when it is not running.

**Key Characteristics:**
- Five sections, each tied to a time of day.
- Crimson cloth and gold thread at every hour. The sky changes, they do not.
- Dashed stitches as the border language.
- Blackletter for large titles, a plain sans for everything a visitor must read exactly.
- Night is deep indigo, never black.

## Colors

The sky colours belong to the scene and change with the hour. The cloth colours belong to the page and stay the same.

### The day

The sky palette lives in `PALETTES` in `src/scene/sky/air.ts`. The scene mixes between its stops in OKLab. `DAY_AT_ACT` in `src/scene/driver.ts` sets the hour each section reaches.

| Section | Day value | Hour | Zenith | Upper | Low | Horizon |
|---|---|---|---|---|---|---|
| Dawn (`#top`) | 0 | Dawn: peach under slate blue | `#456aa8` | `#8089b8` | `#dd9a9e` | `#f6bd94` |
| Experience (`#story`) | 0.22 | Morning, next to the stop at 0.21 | `#3a70b8` | `#6b9ad0` | `#b4c2e0` | `#f4d8c6` |
| Powers (`#powers`) | 0.42 | Noon, next to the stop at 0.4 | `#1d62b4` | `#3f8dd2` | `#8fc3e8` | `#dcebf4` |
| Projects (`#projects`) | 0.72 | Dusk, close to the stop at 0.75 | `#2e265f` | `#5e3f86` | `#b9566e` | `#f08c55` |
| Contact (`#contact`) | 1 | Night, with stars and a moon | `#0c1238` | `#141c50` | `#22306c` | `#3a4a86` |

The scene holds each hour for the first 55% of its section, then travels to the next one. "More projects" comes at the end of the Projects section, so it is read as dusk turns to night.

`src/index.css` names the two sky colours the page itself uses: `--dawn-peach` and `--night-indigo`.

### Primary
- **Crimson** (#b5122b): text caret, field focus and error borders, the stitch on linen, scrollbar, favicon ground.
- **Crimson Cloth** (#a81029): the dyed panels. The lead job, legoOS, two of the seven ribbons, the cloth buttons and the four main pattern pieces.
- **Deep Crimson** (#6f0a1e): the name, the name on the pattern sheet, and the stitch on gold cloth.
- **Label Crimson** (#8c0f24): the "Lay it flat" label on the linen header.

### Secondary
- **Gold Thread** (#f3b73a): stitches on crimson, cross-stitched seams, the contact message thread, text selection, focus outline on dark cloth.
- **Gold Cloth** (#eeb23a): the three section title tapes, the education strip and the Backends ribbon.

### Tertiary
- **Indigo Cloth** (#1c2560) with peach thread (#f6b794): the third job, Klypup, the Inference ribbon and the contact details.
- **Violet Cloth** (#4b2f67) with copper thread (#ef9a62): LexisLocal and the Deploys ribbon.
- **Blue Thread** (#2f7ec8): the thread of OmniVault, on linen.
- **Night Indigo** (#131a4a): the lining behind project panels, and the outline, arrows and grid tint of the pattern sheet.
- **File Lavender** (#b9bfe6): file paths next to code on the lining.

### Neutral
- **Linen** (#f4ecdf): default cloth. Header, introduction, contact letter, "More projects", care label, tags.
- **Ink** (#1c1533): default text, and text on linen, gold and stone.
- **Cream** (#fdf3e4): text on crimson. Violet uses #f8eee2 and indigo uses linen.
- **Field Paper** (#fffaf1) with a brown-grey border (#7c6c62): form fields.
- **Stone** (#e9e1d2, #c4baa8, #a99e8c, with side wall #6d6458 to #4d463f): the stone button. Key hints use #ddd3c2.
- **Pattern Paper** (#ecdcbc) with pieces in #f8eed8: the flat view only.

### Named Rules
**The Dye and Thread Rule.** A cloth variant sets its dye, its text and its thread together. Use a variant from `src/ui/cloth.css`; do not recolour one of the three alone. The one exception is a featured project, which brings its own thread colour from `src/content/projects.ts`.

**The No Black Rule.** Night backgrounds are deep indigo. Shadows are tinted with ink or indigo.

**The Constant Cloth Rule.** The hour changes the sky, not the page cloth. A panel keeps its dye wherever the day has got to.

## Typography

**Display Font:** Jacquard 24, falling back to Hanken Grotesk, then serif.
**Body Font:** Hanken Grotesk, variable, 100 to 900, falling back to system-ui.
**Code Font:** IBM Plex Mono 400, declared as "Plex Mono", falling back to ui-monospace.

Jacquard 24 is a blackletter drawn on a grid of 43 cells to the em. That grid is why it suits a woven name. Its capital O reads like a D, and its C is also hard to read, so it is not used where a reader needs the exact word.

All three are served from `public/fonts` under the SIL Open Font License, with the texts in `licenses/`.

### Hierarchy
- **Name** (Jacquard 24, 400, `min(17.6vw, 37svh)` rounded down to steps of 21.5px, line-height 1): the h1. Up to 760px wide it is `min(29vw, 24svh)` in steps of 10.75px. The steps are half and quarter of 43, which keeps the letter grid even.
- **Section title** (Jacquard 24, 400, `clamp(3rem, 7vw, 6.5rem)`, 0.9): Experience, Powers and Projects, on gold tape. "Contact" and "More projects" use the same face at smaller sizes, on their own cloth.
- **Product name** (Hanken Grotesk 800, `clamp(3rem, 6vw, 5.6rem)`, 0.95, -0.035em): the four featured projects.
- **Employer** (Hanken Grotesk 800, lead job `clamp(3rem, 6.4vw, 5.6rem)`, others `clamp(2rem, 3vw, 2.7rem)`).
- **Tagline** (Hanken Grotesk 650, `clamp(1.3rem, 2vw, 1.75rem)`, 1.25).
- **Pitch** (Hanken Grotesk 500, `clamp(1.2rem, 1.6vw, 1.45rem)`, 1.4): the sentence under the name.
- **Body** (Hanken Grotesk 400, 1.0625rem, 1.55): project descriptions stop at 60ch, job points at 40rem.
- **Code** (IBM Plex Mono 400, `clamp(0.7rem, 0.95vw, 0.86rem)`, 1.15): source lines and file paths on the lining. The same font file draws the code on the cape.

Headings use balanced wrapping. Paragraphs and list items use pretty wrapping. Job dates use tabular figures.

### Named Rules
**The Exact Word Rule.** Jacquard 24 is for the name and section titles only. Product names, employer names, labels, links and sentences use Hanken Grotesk.

**The Real Code Rule.** IBM Plex Mono is only for real source lines and their file paths. They come from `src/content/corpus.json`. It is not used for labels, tool lists or key hints.

The build has two uses of Jacquard 24 on the page outside the first rule: the seven skill names on the ribbons, and the visitor's own words on the gold thread, which are hidden from assistive technology and repeat the message field. They are existing exceptions, not a pattern to extend. In the scene, the ruined keycaps also use Jacquard 24, while the live R, P and C keys use Roman capitals (Georgia bold) because Jacquard's capitals cannot be read at a glance.

## Layout

One page, five sections, in this order: Dawn, Experience, Powers, Projects, Contact. Panels leave room for the figure instead of filling the width.

- **Gutter:** `clamp(1.1rem, 5vw, 6rem)` on both sides.
- **Dawn:** 190svh tall. The name and the introduction (at most 36rem) are at the left, the figure at the right.
- **Experience:** a quilt at most 50rem wide, pushed right. The lead job takes the full width and the other two sit side by side below it, then the education strip.
- **Powers:** seven ribbons that run off the right edge at different widths (50vw to 64vw). The cape has the left.
- **Projects:** four panels, 36rem to 48rem wide, two of them offset by 5vw and 9vw. Each sits in a block at least 118svh tall. "More projects" is a table-like list at most 70rem wide.
- **Contact:** the letter (at most 30rem) at the left and the contact details at the right, with the signal between them.
- **Open sky:** Experience ends with 95svh of padding, Powers with 100svh and Projects with 90svh. That space is where the scene is seen and the hour changes.

The header is fixed at the top right and always shows Resume, Projects, Contact and "Lay it flat".

**"Lay it flat"** opens a full-screen dialog. The cape becomes a sewing pattern showing all 11 projects, one piece each. The jobs are a separate list in the sheet header, never between projects, because that would suggest the projects were done at those jobs. The care label holds the resume, degree, email and profiles. A sheet 1000px or wider uses four rows (2, 2, 3 and 4 pieces); a narrower one uses eight rows.

### Breakpoints
- **1081px and up:** the Experience title hangs 4rem to the left of the quilt.
- **1080px and down:** ribbons stack their two columns, the contact cards stack, and "More projects" drops the language column.
- **999px and down:** the pattern sheet becomes a scrolling column with a 1290px cape, at most 620px wide.
- **760px and down:** the header spans the width and drops its icon, jobs stack, panels go full width, ribbons are 94% wide, file paths are hidden and the name and email fields stack.
- **Portrait:** the name goes to the top and the introduction to the bottom of the first screen, with the figure between them. Portrait also selects the tall stills.
- **1000px and up with height 800px or less:** the pattern sheet uses tighter text.
- **Fine pointer and 760px or wider:** key hints show and key shortcuts work.

## Elevation & Depth

Cloth hangs in front of the sky, so it casts one soft shadow below itself. The offset is always downward and the spread is negative, which keeps the shadow under the cloth. The surface has its own depth from fold gradients and a 6px weave, both part of `.cloth`.

### Shadow Vocabulary
- **Header** (`0 10px 22px -12px rgb(28 21 51 / 0.55)`): the fixed label.
- **Cloth button** (`0 10px 18px -8px rgb(28 21 51 / 0.55)`), pressed `0 3px 6px -3px rgb(28 21 51 / 0.6)`.
- **Introduction** (`0 26px 30px -20px rgb(28 21 51 / 0.6)`).
- **Quilt** (`drop-shadow(0 26px 26px rgb(28 21 51 / 0.32))`): one shadow for the whole quilt, applied to the group because its pieces are clipped.
- **Dusk panel** (`0 30px 34px -22px rgb(10 16 48 / 0.75)`): projects.
- **Night panel** (`0 34px 40px -24px #04071c`): contact.
- **Care label** (`0 14px 18px -12px rgb(28 21 51 / 0.5)`).

The stone button shows its thickness as a 9px side wall. Pressing it moves the face down 7px into that wall.

## Shapes

Cloth has square corners. Its character comes from the hem and from how the edge is cut.

- **Hem:** a 2px dashed line (8 on, 5 off, round caps), 9px inside the edge, 6px inside a button.
- **Swallowtail:** the title tape has a notch cut into its right end. Ribbons have the same notch at their left end.
- **Pinked edge:** 16px zigzag teeth along the bottom of the education strip.
- **Tag:** two clipped corners and a punched eyelet at the left.
- **Small radii:** 3px for the header and fields, 4px for key hints and dashed buttons, 7px for the stone button. The cloth button has slightly uneven corners.
- **Dashed rules** separate the rows of "More projects" (1.5px) and the header button (2px).

## Components

### Cloth (`.cloth`)
The base of every surface that holds text. Folds, weave and dye are three stacked backgrounds. Variants are linen (default), `crimson`, `indigo`, `violet` and `gold`. Each sets `--dye`, `--text` and `--thread`.

### Stitch and seam (`src/ui/cloth.tsx`)
`Stitch` draws the hem as an SVG inside any positioned cloth and takes its colour from `--thread`. `Seam` is a row of gold cross-stitches, 18px tall, that joins two pieces. Both are hidden from assistive technology.

### Buttons
- **Cloth button (`.button.fabric`):** Resume, and "Open in my mail app". At least 3.5rem tall. On hover and focus the corners shift and the hem runs like a sewing machine. When pressed it puckers.
- **Stone button (`.button.stone`):** Projects. The face drops 2px on hover and 7px when pressed.
- **Dashed buttons:** "Copy the address" (2.75rem tall) and "Fold it up" (2.9rem). The border turns solid on hover and the button moves 2px when pressed.
- While a message is rising, the send button is `aria-disabled` at 0.7 opacity.

### Links (`.link`)
Weight 600 with a 1px underline. On hover and focus a dashed stitch in the local thread colour runs across in 0.5s and replaces the underline.

### Navigation
One linen label, fixed, with a 2px dashed divider before "Lay it flat". Every control in it is 2.9rem tall.

### Title tape (`.tape`)
A gold strip with a swallowtail end that holds a section title. Used for Experience, Powers and Projects.

### Job quilt (Experience)
Three lengths of cloth, crimson, linen and indigo, that unroll as the page scrolls. A needle draws the seam between them. The gold strip at the bottom holds the degree.

### Skill ribbon (Powers)
A two-column ribbon with the skill name at the left and a sentence plus tool list at the right. The dyes are crimson, indigo, linen, gold, violet, crimson, linen.

### Project panel (`Unravel`)
A cloth panel over a night indigo lining. Its tag, "Pull the thread", removes 14 rows of cloth and shows up to 14 real lines from that project's repository, each with its file. Click, tap, Enter and Space toggle it. Dragging the tag pulls the rows with the pointer, and letting go weaves them back. Colours:

| Project | Cloth | Thread |
|---|---|---|
| legoOS | Crimson | `#f3b73a` |
| Klypup | Indigo | `#f6b794` |
| OmniVault | Linen | `#2f7ec8` |
| LexisLocal | Violet | `#ef9a62` |

### Fields
Cream paper, 1.5px border, 3px radius, with a visible label above in weight 650. Focus is a 3px crimson outline. After the visitor has interacted, an invalid field gets a 2px dashed crimson border.

### Contact letter
The message being typed also appears as gold thread above the letter. On send the thread rises, the signal in the sky lights, and the visitor's own mail app opens. The page says that the visitor sends the mail from there.

### The name (`Loom`)
A real h1. When Jacquard 24 has loaded, canvases over the letters weave the name row by row in 1.3s. The second word starts when the first is half done. If the browser returns false pixels, or canvas is missing, the plain heading stays visible.

### The scene (`src/scene`)
- **Contents:** sky, clouds, stone keycaps joined by thread, the figure, the cape and the night signal.
- **Cape:** a cloth simulation. Its bands hold real lines from the repositories: gold thread for two rows of every three and darker crimson for the middle one. It is 25% woven at dawn and 100% at night. When a project is in focus and has a band, that band glows and the others go quiet.
- **Keys:** pressing R, P or C sinks the matching keycap. So do the links to the same places.
- **Signal:** curly braces around an S in gold thread. It lights when a message is sent.
- **Camera:** one shot per section, joined by a smooth path, with a small lean towards the pointer. Portrait screens pull it back and centre it.
- **Tiers:** `full` for most laptops, with light shafts, bloom, grading and a pixel ratio up to 1.5. `lite` for coarse pointers, widths under 760px, or four cores or fewer, at pixel ratio 1 without those effects. `full` lowers its resolution when frames run long and raises it again when they are smooth.
- **One loop, one writer:** `driver.ts` owns the frame loop and is the only writer of `world`. Scene modules read it.

### The stand-in (`Backdrop`)
One still frame per section, wide for landscape and tall for portrait. The stills are in the HTML from the first paint. They stay for good when the visitor asks for reduced motion, when WebGL2 is missing or too slow, when JavaScript is off, or when the scene fails or loses its context. The scene fades in over 0.9s once the figure has stone under his feet, and the stills then fade out.

### Motion
- **Easing:** `cubic-bezier(0.16, 1, 0.3, 1)` (`--out`) for hover changes on links, corners and icons. Entrances tied to scroll follow the scrollbar.
- **Scroll moves cloth:** jobs unroll, seams are sewn and ribbons slide in from the right. Project panels weave themselves once, in 1.3s, on arrival.
- **Wind follows scroll speed.** When scrolling stops, the air stills and the cape settles so its code can be read.
- **Buttons lean** up to about a fifth of the pointer's offset, for fine pointers only.
- **Weights:** pressing a keycap or stone face takes 0.16s, and the flat pattern opens in 0.9s.
- **Reduced motion:** no 3D scene and no smooth scrolling. Entrances, leaning buttons and thread flights are off, CSS transitions are cut to 0.01ms, and every action still works at once.

`--out` has a second meaning inside a project panel, where script sets it to a number for how far a row is pulled. Do not use it as an easing there.

### Accessibility
- **Contrast** target is WCAG 2.2 AA. Against the flat dye: ink on linen 14.9:1, cream on crimson 6.9:1, linen on indigo 12.1:1, cream on violet 9.6:1, ink on gold 9.2:1. Cream on crimson has the least room, because the pale folds lower it towards 4.6:1. Do not lighten that cloth or its folds.
- **Focus** is a 3px ink outline with a 3px linen ring. On crimson, indigo and violet it is gold with an ink ring.
- **Shortcuts** R, P and C work only where the hint is visible, never while typing or with a modifier key held. The visitor can turn them off, and the choice is remembered.
- **Dialog:** the flat view is a native modal `dialog`, so Escape closes it and focus returns to the button.
- **Hidden layers:** the scene, stills, stitches and seams are hidden from assistive technology. While a panel is unravelled, the cloth in front is inert.
- **Links** to code and demos carry the project name in hidden text.
- **First render:** the page is prerendered and no text starts at opacity 0, so it reads without JavaScript.

### Image provenance

| File | Origin |
|---|---|
| `public/stills/wide-0.webp` to `wide-4.webp` (1680 by 1050) | Frames captured from this site's own 3D scene on 2026-12-26 |
| `public/stills/tall-0.webp` to `tall-4.webp` (800 by 1500) | Frames captured from this site's own 3D scene on 2026-12-26 |
| `public/og-image.png` (1200 by 630) | A frame captured from this site's own scene on 2026-12-26, with the woven name and the introduction cloth in front |
| `public/favicon.svg` and the icons in the interface | Drawn as SVG for this site |
| `public/apple-touch-icon.png` (180 by 180) | The PNG form of the drawn site icon |
| `public/models/hero.glb` | Not a raster. From the Universal Base Characters by Quaternius, CC0 1.0, `licenses/hero-model-CC0.txt` |

The numbers 0 to 4 follow the section order: dawn, story, powers, work, signal. No capture script is in the repository. In development, `?act=0` to `?act=4` holds the scene at one section. After a visible change to the scene, capture the stills and the share image again.

## Do's and Don'ts

### Do:
- **Do** put new text on a `.cloth` variant and add a `Stitch` when it is a free-standing panel.
- **Do** set product and employer names in Hanken Grotesk 800.
- **Do** take code lines from `src/content/corpus.json`, with their file names.
- **Do** keep Resume, Projects and Contact in the header at every width.
- **Do** put every entrance behind the `MOVES` media query in `src/ui/motion.ts` and give the action an instant path.
- **Do** check a new section with its still frame as well as with the live scene.
- **Do** keep the open sky after a section, because the change of hour happens there.
- **Do** change the sky in `src/scene/sky/air.ts`, then capture the stills again.

### Don't:
- **Don't** set product names, employer names, labels, links or sentences in Jacquard 24.
- **Don't** use IBM Plex Mono as decoration.
- **Don't** set text straight on the sky. Only the woven name and the gold message thread do that.
- **Don't** use black for night or for shadows.
- **Don't** place jobs between projects in the flat view.
- **Don't** hide text at opacity 0 in the first render.
- **Don't** make any link or fact depend on the 3D scene.
- **Don't** add an image without a line in the provenance table.
