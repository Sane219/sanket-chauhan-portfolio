---
name: Sanket Chauhan, portfolio
description: "One page in two themes. Superhero: one day of sky, text on woven cloth, a cape made of source code. Hacker: one camera flight through a computer, from the power supply to a single transistor."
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
  name-cream: "#fff6e6"
  night-switch: "#ffb04f"
  night-void: "#07090d"
  night-plate: "#11161d"
  night-edge: "#2c3641"
  night-bone: "#e9e5db"
  night-dim: "#aeb7c1"
  night-amber: "#ff9d2e"
  night-amber-hover: "#ffb45f"
  night-amber-ink: "#170c00"
  night-steel: "#8fc7d9"
  night-quiet: "#27303b"
  night-field: "#080b0f"
  night-field-border: "#66737f"
typography:
  name:
    fontFamily: "Hanken Grotesk, system-ui, sans-serif"
    fontSize: "clamp(4.2rem, min(13.4vw, 27svh), 15rem)"
    fontWeight: 850
    lineHeight: 0.84
    letterSpacing: "-0.055em"
  section-title:
    fontFamily: "Hanken Grotesk, system-ui, sans-serif"
    fontSize: "clamp(2.6rem, 5.6vw, 5.2rem)"
    fontWeight: 850
    lineHeight: 1
    letterSpacing: "-0.045em"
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
  night-name:
    fontFamily: "Sofia Condensed, Arial Narrow, sans-serif"
    fontSize: "clamp(5.2rem, min(14.2vw, 29vh), 15rem)"
    fontWeight: 900
    lineHeight: 0.82
    letterSpacing: "-0.012em"
  night-title:
    fontFamily: "Sofia Condensed, Arial Narrow, sans-serif"
    fontSize: "clamp(3.4rem, min(7vw, 13vh), 6.6rem)"
    fontWeight: 900
    lineHeight: 0.82
    letterSpacing: "-0.012em"
  night-panel-title:
    fontFamily: "Sofia Condensed, Arial Narrow, sans-serif"
    fontSize: "clamp(2.2rem, 3.1vw, 3.1rem)"
    fontWeight: 900
    lineHeight: 0.92
  night-pitch:
    fontFamily: "Hanken Grotesk, system-ui, sans-serif"
    fontSize: "1.28rem"
    fontWeight: 500
    lineHeight: 1.45
  night-body:
    fontFamily: "Hanken Grotesk, system-ui, sans-serif"
    fontSize: "1.09rem"
    fontWeight: 430
    lineHeight: 1.55
  night-button:
    fontFamily: "Hanken Grotesk, system-ui, sans-serif"
    fontSize: "1.12rem"
    fontWeight: 750
  night-code:
    fontFamily: "Plex Mono, ui-monospace, monospace"
    fontSize: "0.9rem"
    fontWeight: 400
    lineHeight: 1.75
rounded:
  hem: "3px"
  key: "4px"
  patch: "5px 7px 6px 8px / 7px 5px 8px 6px"
  keycap: "7px"
  night-control: "3px"
  night-plate: "4px"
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
  button-hacker-mode:
    backgroundColor: "{colors.night-plate}"
    textColor: "{colors.night-switch}"
  night-switch-button:
    backgroundColor: "{colors.night-bone}"
    textColor: "{colors.night-plate}"
    rounded: "{rounded.night-control}"
    padding: "0 1.15rem"
    height: "2.8rem"
  night-button-primary:
    backgroundColor: "{colors.night-amber}"
    textColor: "{colors.night-amber-ink}"
    typography: "{typography.night-button}"
    rounded: "{rounded.night-control}"
    padding: "0 1.8rem"
    height: "3.2rem"
  night-button-primary-hover:
    backgroundColor: "{colors.night-amber-hover}"
    textColor: "{colors.night-amber-ink}"
  night-button-quiet:
    backgroundColor: "{colors.night-quiet}"
    textColor: "{colors.night-bone}"
    rounded: "{rounded.night-control}"
    padding: "0 1.8rem"
    height: "3.2rem"
  night-panel:
    backgroundColor: "{colors.night-plate}"
    textColor: "{colors.night-bone}"
    rounded: "{rounded.night-plate}"
  night-field:
    backgroundColor: "{colors.night-field}"
    textColor: "{colors.night-bone}"
    rounded: "{rounded.night-control}"
    padding: "0.7rem 0.85rem"
---

# Design System: Sanket Chauhan, portfolio

Recorded on 2026-12-26 from the code. Where this file and the code disagree, the code is right and this file needs an update.

## Overview

The site has two themes. The hacker ("night") theme is the default and the one that is prerendered. The superhero ("day") theme is a second page behind the "Back to daylight" button. The sections from here to "Do's and Don'ts" describe the day theme. The hacker theme has its own section at the end.

**Creative North Star: "The Woven Day"**

The page is one day of open sky, from dawn to night. A caped figure stands in it, and his cape carries lines of Sanket's own source code. Scrolling moves the day forward and weaves more of the cape. Between the sections he fights Null, a colossus of broken keyboard stone, and the scrollbar plays the fight.

Three materials carry the page: cloth, thread and stone. Text sits on cloth, or on pattern paper in the "Lay it flat" view. Two things sit straight on the sky: the name, and the gold thread message above the contact letter. Thread marks edges, links and joins. Stone is for keys: the keycaps in the scene and the Projects button.

The HTML page is complete without the 3D scene. The scene is a layer behind it, and still frames of the same scene stand in when it is not running.

**Key Characteristics:**
- Five sections, each tied to a time of day.
- Crimson cloth and gold thread at every hour. The sky changes, they do not.
- Dashed stitches as the border language.
- One plain sans for names, titles and text, set heavy and tight when large.
- In this theme, night is deep indigo, never black.

## Colors

The sky colours belong to the scene and change with the hour. The cloth colours belong to the page and stay the same.

### The day

The sky has no hand-picked palette. `src/scene/sky/air.ts` models the atmosphere (Rayleigh, haze and ozone) and works out the sky from where the sun is. The same model gives the key light, the fill light, the fog and the light on the clouds, and it sets the camera exposure. `src/scene/sky/glsl.ts` draws it into a small sky map that the sky and clouds share. `DAY_AT_ACT` in `src/scene/driver.ts` sets the hour each section reaches, and `SUN_PATH` in `air.ts` places the sun.

| Section | Day value | Hour | Sun above the horizon, about |
|---|---|---|---|
| Dawn (`#top`) | 0 | Dawn, sun ahead of the camera | 3 degrees |
| Experience (`#story`) | 0.22 | Morning | 23 degrees |
| Powers (`#powers`) | 0.42 | High day, sun to the side | 38 degrees |
| Projects (`#projects`) | 0.72 | Dusk | 2 degrees |
| Contact (`#contact`) | 1 | Night, with stars, a moon and moonlight | 16 degrees below |

The hour holds through each section and changes in the fight that follows it. Night colours are added from day 0.8 to 0.98, because the sun model alone would leave the sky black. "More projects" comes at the end of the Projects section, so it is read as dusk turns to night.

`src/index.css` names the two sky colours the page itself uses: `--dawn-peach` and `--night-indigo`.

### Primary
- **Crimson** (#b5122b): text caret, field focus and error borders, the stitch on linen, scrollbar, favicon ground.
- **Crimson Cloth** (#a81029): the dyed panels. The lead job, legoOS, two of the seven ribbons, the cloth buttons and the four main pattern pieces.
- **Deep Crimson** (#6f0a1e): the title on the pattern sheet and the stitch on gold cloth.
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
- **Name Cream** (#fff6e6): the name on the sky, with a soft indigo glow behind it.
- **Switch** (#ffb04f on #11161d): the "Hacker mode" button. It is the one piece of the hacker theme in the day header.
- **Field Paper** (#fffaf1) with a brown-grey border (#7c6c62): form fields.
- **Stone** (#e9e1d2, #c4baa8, #a99e8c, with side wall #6d6458 to #4d463f): the stone button. Key hints use #ddd3c2.
- **Pattern Paper** (#ecdcbc) with pieces in #f8eed8: the flat view only.

### Named Rules
**The Dye and Thread Rule.** A cloth variant sets its dye, its text and its thread together. Use a variant from `src/ui/cloth.css`; do not recolour one of the three alone. The one exception is a featured project, which brings its own thread colour from `src/content/projects.ts`.

**The No Black Rule.** In the day theme, night backgrounds are deep indigo, and shadows are tinted with ink or indigo. The hacker theme, the shutters and the "Hacker mode" button are outside this rule.

**The Constant Cloth Rule.** The hour changes the sky, not the page cloth. A panel keeps its dye wherever the day has got to.

## Typography

**Display and Body Font:** Hanken Grotesk, variable, 100 to 900, falling back to system-ui.
**Code Font:** IBM Plex Mono 400, declared as "Plex Mono", falling back to ui-monospace.

Both are served from `public/fonts` under the SIL Open Font License, with the texts in `licenses/`.

### Hierarchy
- **Name** (880, `clamp(4.6rem, min(14.6vw, 29svh), 17rem)`, 0.8, -0.06em): the h1, one word per line. Up to 760px wide the size is `min(25vw, 24svh)`.
- **Section title** (850, `clamp(2.6rem, 5.6vw, 5.2rem)`, 1, -0.045em): Experience, Powers and Projects, on gold tape. "Contact" is 850 at `clamp(2.7rem, 4.4vw, 4rem)`, "More projects" 800 at `clamp(2rem, 3.2vw, 2.9rem)`, and the pattern sheet title 850 at `clamp(2.2rem, 3vw, 3.2rem)`.
- **Product name** (800, `clamp(3rem, 6vw, 5.6rem)`, 0.95, -0.035em): the four featured projects.
- **Employer** (800, lead job `clamp(3rem, 6.4vw, 5.6rem)`, others `clamp(2rem, 3vw, 2.7rem)`).
- **Skill name** (800, `clamp(2rem, 3.5vw, 3.5rem)`, -0.04em; the first two `clamp(2.7rem, 5vw, 5rem)`).
- **Tagline** (650, `clamp(1.3rem, 2vw, 1.75rem)`, 1.25).
- **Pitch** (560, `clamp(1.12rem, 1.45vw, 1.35rem)`, 1.36): the sentence under the name.
- **Body** (400, 1.0625rem, 1.55): project descriptions are 1.12rem and stop at 56ch, job points stop at 40rem.
- **Code** (IBM Plex Mono 400, `clamp(0.7rem, 0.95vw, 0.86rem)`, 1.15): source lines and file paths on the lining. The same font file draws the code on the cape.

Headings use balanced wrapping. Paragraphs and list items use pretty wrapping. Job dates use tabular figures.

### Named Rules
**The One Sans Rule.** Names, titles, labels, links and sentences in the day theme use Hanken Grotesk. Large type gets its character from weight 800 to 850 and tight tracking, not from a second face.

**The Real Code Rule.** IBM Plex Mono is only for real source lines and their file paths. They come from `src/content/corpus.json`. It is not used for labels, tool lists or key hints.

The keycaps in the scene are carved, not set in page type. The live R, P and C keys use Roman capitals (Georgia bold).

## Layout

One page, five sections, in this order: Dawn, Experience, Powers, Projects, Contact. Panels leave room for the figure instead of filling the width.

- **Gutter:** `clamp(1.1rem, 5vw, 6rem)` on both sides.
- **Dawn:** one screen. The name stands at the bottom left with Null behind it and the figure at the right. A full-width linen hem below holds the introduction, Resume, Projects and the scroll cue.
- **Fight:** a gap of 240svh after each of the first four sections, only while the scene can run. It holds one indigo caption with a Skip link. Without the scene the gaps are gone and the sections follow each other.
- **Experience:** a quilt at most 50rem wide, pushed right. The lead job takes the full width and the other two sit side by side below it, then the education strip.
- **Powers:** seven ribbons that run off the right edge at different widths (50vw to 64vw). The cape has the left.
- **Projects:** four panels, 36rem to 48rem wide, two of them offset by 5vw and 9vw. Each sits in a block at least 118svh tall. "More projects" is a table-like list at most 70rem wide.
- **Contact:** the letter (at most 30rem) at the left and the contact details at the right, with the signal between them.

The header is fixed at the top right and always has Resume, Projects, Contact, "Lay it flat", a pause button and "Hacker mode". It hides while the visitor reads down a section and comes back on scroll up, on keyboard focus, in the fights, after a jump and at the end of the page.

**"Lay it flat"** opens a full-screen dialog. The cape becomes a sewing pattern showing all 11 projects, one piece each. The jobs are a separate list in the sheet header, never between projects, because that would suggest the projects were done at those jobs. The care label holds the resume, degree, email and profiles. A sheet 1000px or wider uses four rows (2, 2, 3 and 4 pieces); a narrower one is a single column of eleven rows.

### Breakpoints
- **1081px and up:** the Experience title hangs 4rem to the left of the quilt.
- **1080px and down:** ribbons stack their two columns, the contact cards stack, and "More projects" drops the language column.
- **999px and down:** the pattern sheet becomes a scrolling column with a 1290px cape, at most 620px wide.
- **760px and down:** the header spans the width, "Lay it flat" reads "Flat" and "Hacker mode" shows its icon only, Experience, Powers and Contact open on 45svh of clear stage, jobs stack, panels go full width, ribbons are 94% wide, file paths are hidden and the name and email fields stack.
- **Portrait** selects the tall stills.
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
One linen label, fixed, with a 2px dashed divider before "Lay it flat". Every control in it is 2.9rem tall. "Hacker mode" closes the label as a dark block (#11161d, amber text) with a moon icon.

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
Field paper, 1.5px border, 3px radius, with a visible label above in weight 650. Focus is a 3px crimson outline. After the visitor has interacted, an invalid field gets a 2px dashed crimson border.

### Contact letter
The message being typed also appears as gold thread above the letter, in Hanken Grotesk 700. On send the thread rises, the signal in the sky lights, and the visitor's own mail app opens. The page says that the visitor sends the mail from there.

### The name
A plain h1 in Hanken Grotesk 880, set straight on the sky in Name Cream with a soft indigo text shadow.

### The scene (`src/scene`)
- **Contents:** sky, clouds, birds, dust, stone keycaps joined by thread, the figure, the cape, Null, the blows and the night signal.
- **Stone:** the keycaps are textured with CC0 photographs of rock from `public/textures`. A plain stone colour stands in until they load, or for good if they fail.
- **Cape:** a cloth simulation. Its bands hold real lines from the repositories: gold thread for two rows of every three and darker crimson for the middle one. It is 25% woven at dawn and 100% at night. When a project is in focus and has a band, that band glows and the others go quiet.
- **Keys:** pressing R, P or C sinks the matching keycap. So do the links to the same places.
- **Signal:** curly braces around an S in gold thread. It lights when a message is sent.
- **Fight (`saga.ts`):** where hero and Null are is a pure function of `world.act`, 0 to 4, so scrolling back rewinds it. Whole numbers are the sections. Only the dust and sparks of a blow run on their own clock.
- **Bouts (`bout.ts`, `bouts/`):** the fight goes on while a section is read. `act` stands still there and a second clock, `beat`, runs: each item of the section (`data-beat` in the page) is a whole beat, and one exchange of blows lies between two beats. Scrolling moves it both ways, and an exchange left halfway finishes by itself. Every bout starts and ends exactly where `saga.ts` has the two of them.
- **Answers:** pointing at an item starts a move. Pulling a project's thread drags Null towards the hero. In Contact each valid field is one beat, and each key typed sends a spark. While nothing happens Null prowls and feints every 5 to 9 seconds.
- **Pause:** the header button stops everything that moves by itself. Scrolling still plays the fight. Both themes remember the choice under `sanket-chauhan-portfolio:motion`.
- **Poses:** community clips baked to `motion/clips.json`, mixed by `clips.ts`. The standing poses are written by hand.
- **Camera (`shots.ts`):** six takes, cut on the blows or just after them, and once to a wide shot of the knot. Inside a section the camera is one take. It rides with the hero, ducks under the arms and banks through the turns. `Camera.tsx` adds sway and shake, and turns to keep him in the frame on any screen shape. `npm run check:shots` fails when the hero leaves the frame.
- **Impact frame:** each of the four big blows flashes the picture in two inks, crimson and cream, for a moment.
- **Lens and film (`Post.tsx`, `full` only):** light shafts, lens flare, depth of field focused on the figure, bloom, AgX tone mapping, a film grade with cool shadows and warm lights, dark corners, grain at 24 frames a second and SMAA. The depth of field closes from day 0.76 to 0.9, so the stars stay points.
- **Tiers:** `full` for most laptops, with the lens and film stack and a pixel ratio up to 1.5. `lite` for coarse pointers, widths under 760px, or four cores or fewer, at pixel ratio 1 without that stack. It still tone maps with AgX. `full` lowers its resolution when frames run long and raises it again when they are smooth.
- **One loop, one writer:** `driver.ts` owns the frame loop and is the only writer of `world`. Scene modules read it.

### The fight

| Between | What happens | Caption |
|---|---|---|
| Dawn and Experience | Null rises behind the stone and brings its fist down. He dives clear. | This is Null. It breaks keyboards. |
| Experience and Powers | He flies between its arms and hits it on the jaw. | He hits back. |
| Powers and Projects | It catches him by the cape and throws him through a key. A gold thread tears loose. | Null tears a thread out of the cape. |
| Projects and Contact | He circles it twice with the thread, pulls, and it breaks apart. | One thread is enough to tie it up. |

Null is an original character: blocks of limestone with carved keycaps in them, embers in the cracks, and a text cursor for an eye.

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
| `public/stills/wide-0.webp` to `wide-4.webp` (1680 by 1050) | Frames captured from this site's own 3D scene on 2026-12-27 |
| `public/stills/tall-0.webp` to `tall-4.webp` (800 by 1500) | Frames captured from this site's own 3D scene on 2026-12-27 |
| `public/og-image.png` (1200 by 630) | A frame captured from this site's own scene on 2026-12-26, with the name and the introduction cloth in front |
| `public/textures/*.webp` (1024 px) | Poly Haven rock scans, CC0, scaled and graded. See `public/textures/CREDITS.md` |
| `public/textures/fx/*.webp` | Dust sheets baked for this site by `art/fx/bake.py` |
| `public/night-still.webp` | A frame captured from the hacker theme's own scene on 2026-12-26 |
| `public/favicon.svg` and the icons in the interface | Drawn as SVG for this site |
| `public/apple-touch-icon.png` (180 by 180) | The PNG form of the drawn site icon |
| `public/models/hero.glb` | Not a raster. From the Universal Base Characters by Quaternius, CC0 1.0, `licenses/hero-model-CC0.txt` |

| `public/models/null.glb` | Not a raster. Built for this site by `art/null/build.py` |

The numbers 0 to 4 follow the section order: dawn, story, powers, work, signal. No capture script is in the repository. In development, `?act=0` to `?act=4` holds the scene at one section, and `?act=2&beat=3.4` at one moment of it. After a visible change to the scene, capture the stills and the share image again.

## Do's and Don'ts

### Do:
- **Do** put new text on a `.cloth` variant and add a `Stitch` when it is a free-standing panel.
- **Do** set product and employer names in Hanken Grotesk 800.
- **Do** take code lines from `src/content/corpus.json`, with their file names.
- **Do** keep Resume, Projects and Contact in the header at every width.
- **Do** put every entrance behind the `MOVES` media query in `src/ui/motion.ts` and give the action an instant path.
- **Do** check a new section with its still frame as well as with the live scene.
- **Do** keep whole acts at rest. Nobody fights behind text that is being read.
- **Do** change the sky in `src/scene/sky/air.ts`, then capture the stills again.

### Don't:
- **Don't** add a second display face to the day theme.
- **Don't** use IBM Plex Mono as decoration.
- **Don't** set text straight on the sky. Only the name and the gold message thread do that.
- **Don't** use black for night or for shadows.
- **Don't** place jobs between projects in the flat view.
- **Don't** hide text at opacity 0 in the first render.
- **Don't** make any link or fact depend on the 3D scene.
- **Don't** add an image without a line in the provenance table.

## Night theme (hacker mode)

The same facts in a second identity: a flight through the inside of a computer, lit like a product film. The code is in `src/night/`. Every style is scoped to `.night`, so the two themes do not touch. The `night-*` tokens in the frontmatter belong to it.

**The No Borrowed Marks Rule.** The theme carries no Batman, Superman or Iron Man marks or characters. Keep it that way.

### Switching
"Hacker mode" in the day header and "Back to daylight" in the night header swap themes. Sixteen armoured shutters (eight columns, two rows) close over one theme and open on the other. They close in 0.46s (`power4.in`) and open in 0.7s (`expo.inOut`), from the centre out. With reduced motion the swap is instant. The choice is kept in `localStorage` under `sanket-chauhan-portfolio:theme`. The night theme is the default and what gets prerendered, so the day theme needs JavaScript.

### Colors
- **Void** (#07090d): the page. **Plate** (#11161d) with an **Edge** (#2c3641) border: panels, drawn as a 168 degree gradient from #1a212a to #0d1117.
- **Bone** (#e9e5db): text, the daylight button and the chosen tab. **Dim** (#aeb7c1): secondary text.
- **Amber** (#ff9d2e, hover #ffb45f, text on it #170c00): the main button, links, focus, the current section mark, the lead skill tile and the busiest hour. Link hover is #ffc078.
- **Steel** (#8fc7d9): the hour bars.
- **Quiet** (#27303b, hover #364250): the second button. **Field** (#080b0f, border #66737f): form fields.
- The current in the machine is #ff8a2a, set in `materials.ts`.

### Typography
- **Label font:** Sofia Sans Extra Condensed, declared as "Sofia Condensed", falling back to Arial Narrow. Weight 900, uppercase. SIL Open Font License.
- **Name** (`clamp(6.6rem, min(16.2vw, 31vh), 22rem)`, 0.725). The machine draws the same letters in metal, and the h1 turns transparent under them so it can still be found, read aloud and copied.
- **Section title** (`clamp(3.4rem, min(7vw, 13vh), 6.6rem)`, 0.82; 3.6rem on a staged screen 860px high or less).
- **Panel title** (`clamp(2.2rem, 3.1vw, 3.1rem)`, 0.92). The project title keeps its own case.
- **Tile name** (1.85rem, the lead tile 3.6rem).
- **Text** is Hanken Grotesk: body 430 at 1.09rem, pitch 500 at 1.28rem, tagline 650 at 1.24rem.
- **Code** is IBM Plex Mono 400 at 0.9rem, for real source lines only.

### Layout
Five sections, called rooms in the code: Start, Experience, Skills, Projects, Contact. The address bar holds the current one as a hash.

- **Staged** (at least 1000px wide and 660px high, motion allowed): one fixed stage. The panels sit in a column at the left, `min(52vw, 52rem)` wide (Start: `min(62vw, 64rem)`), and the machine fills the right. An invisible track gives the visit its length: 0.7, 1.5, 1.2, 1.4 and 0.9 screens of rest in the five rooms, in order, and 3 screens of flight between them. While the camera travels the panels are gone and the machine has the whole screen.
- **Not staged:** a normal scrolling page, one section per screen or more, with 46svh of room at the top of each for the machine behind. Without WebGL2 a still frame, `night-still.webp`, stands in.
- **999px and down:** the header turns solid, skill tiles use two columns, the project list stacks.
- **620px and down:** the menu is one row that slides and brings the current section into view, "Back to daylight" reads "Daylight", the form is one column and code file names are hidden.
- **Low screens:** a staged screen 1000px high or less shows six code lines, and 860px or less shows five, with tighter type.

### Elevation and shapes
Panels are metal plates (`.n-plate`): two corners cut off by 18px, a bright machined edge and a matt face. Buttons, tabs and fields have 3px corners.

### Components
- **Header:** text links for the five sections and Resume, with a 3px amber bar under the current one, "Pause motion" (an icon on phones, gone with reduced motion) and the bone "Back to daylight" button with a sun icon.
- **Buttons:** amber for Resume and sending, quiet for Projects. They move 2px down when pressed.
- **Hour strip:** 24 steel bars of real commits by hour from `src/content/log.json`, India time. The busiest hour is amber. It has a text label for screen readers.
- **Case files (Experience):** a tab per job over a stack of three plates. The chosen file is dealt to the top, and the two behind are inert.
- **Loadout (Skills):** seven tiles on a six-column grid. The chosen tile takes the whole top row in amber and the others reshuffle. The tile under the pointer lights its phase on the board.
- **Project bench:** a tab per featured project, a brief, up to nine real source lines with file names, and a closed list of the other projects.
- **Contact form:** name, email and message. It opens the visitor's mail app. The address and profile links sit below it.
- **Focus:** a 3px amber outline, 3px out. Headings take focus without an outline.

### The machine
One continuous flight through a computer. The scrollbar is the throttle: `Night.tsx` turns it into a target between 0 and 4, and `Machine.tsx` flies there.

| Stop | Where the camera is |
|---|---|
| Start | At the bench: a coil, a screw and the letters of the name are put together in 3.5 seconds. Scrolling early finishes it at once |
| to Experience | Through the coil, between two transformers, past the 24-pin plug and onto the motherboard |
| Experience | Beside the memory. The stick for the open job stands up |
| to Skills | Down the aisle between two sticks and round the end |
| Skills | At the power stage beside the processor. Seven phases, and the chosen skill's phase is lit |
| to Projects | The cooler and the processor lid lift off and the camera drops into the bare chip |
| Projects | In the streets of the chip, beside one block per project: bricks, market bars, a graph, pages |
| to Contact | Along a row of transistors under the copper wiring, past the case fans, back to the board and out through the network port |
| Contact | Outside, at the rear wall with its ports. The network plug slides in as the form is filled |

The rooms go on working while they are read (`rooms.ts`), and the pause button stops that:

- **Start:** current runs in the grooves of the bus bars.
- **Experience:** the open job's memory stick is unseated and its chips show cells being read. Pointing at a line of the job moves the read along the stick.
- **Skills:** the chosen skill's coil lifts on its leads and its winding heats up. Fans and pump follow the load.
- **Projects (`blocks.ts`):** each block does the project's work: bricks rebuild, a market tape runs, a graph traces paths, pages turn. Rows of "7 more projects" raise a district of the chip.
- **Contact:** every key typed sends a packet down the cable, and every completed field seats the plug further.

`horizon.ts` holds what lies behind the flight: a dim horizon round the chip and a wall of servers at the port.

- **Models** are scripted in Blender (`art/pc/`), 68 parts before instancing. `layout.py` places them and routes the circuits, and writes `src/night/layout.json`. `build.py` bakes contact shade and writes `src/night/die.json`. Each part's materials are only names, which `materials.ts` replaces.
- **Scale changes:** the board, the chip and the transistors are three scenes with their own scale (`journey.ts`). A picture of the chip scene lies on the bare chip, so the first change has no cut. The other two burn through light.
- **Wear:** `wear.webp` holds scratches, smudges and brushing in its three channels, and every material mixes its own amount.
- **Current:** traces are flat ribbons that know their own length, so pulses run through their corners (`copper.ts`).
- **Tiers:** `full` adds shadows, depth of field, bloom, AgX tone mapping, speed streaks, grain and SMAA at a pixel ratio up to 1.5. `lite` has none of these, stops at 1.25 and places fewer small parts. Both drop resolution when frames run long.

### Motion
- **Flight:** the camera rests at each stop and moves between them. A jump from the menu flies the whole way, faster the further it goes: Start to Projects takes about 2.4s.
- **Parts lock in:** each part drops, turns and stops hard just before the camera reaches it.
- **Panels (staged):** they turn away in 0.42s (`power3.in`) as the camera leaves a stop and land in 0.85s (`expo.out`), 0.07s apart, when it rests again. The title letters scramble into place in 0.6s.
- **Inside a section:** case files deal in 0.6s, tiles reshuffle in 0.75s (`expo.inOut`), source lines flip down in 0.5s.
- **Send:** the current surges for about three seconds. The mail app opens after 0.9s.
- **Reduced motion:** no shutters, no staging and no flight. The picture changes from stop to stop and the panels are always out.

### Do:
- **Do** keep new styles scoped under `.night`.
- **Do** put text on a plate, or give it a dark backing where the machine passes behind it.
- **Do** add `data-deal` to a new panel so it joins the section change.
- **Do** give a new section or featured project its own place on the route in `journey.ts`.
- **Do** take numbers and code lines from `src/content`.
- **Do** keep the page usable without WebGL2 and on small screens.

### Don't:
- **Don't** use Batman, Superman or Iron Man marks or characters.
- **Don't** use cloth, stitches or the day's colour tokens here.
- **Don't** use amber for decoration that means nothing. It marks action, focus or a highest value.
- **Don't** set sentences in the label font.
- **Don't** make any link or fact depend on the machine.
