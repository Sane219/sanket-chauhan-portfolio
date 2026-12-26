import { useRef } from "react";
import { canMove, gsap, useGSAP } from "./motion";

/** Jacquard 24 is drawn on a grid of 43 cells to the em, 34 above the baseline. */
const EM = 43;
const BASELINE = 34;

function punchCard(word: string): boolean[][] {
  const canvas = document.createElement("canvas");
  canvas.width = word.length * EM;
  canvas.height = EM;
  const ctx = canvas.getContext("2d", { willReadFrequently: true });
  if (!ctx) return [];
  ctx.font = `${EM}px "Jacquard 24"`;
  ctx.fillText(word, 0, BASELINE);
  const { data } = ctx.getImageData(0, 0, canvas.width, EM);
  const width = Math.min(Math.ceil(ctx.measureText(word).width) + 1, canvas.width);
  // Browsers that fight fingerprinting return made-up pixels. The canvas is empty past the word, so ink there gives them away.
  if (width < canvas.width && data[(canvas.width - 1) * 4 + 3] > 0) return [];
  return Array.from({ length: EM }, (_, y) =>
    Array.from({ length: width }, (_, x) => data[(y * canvas.width + x) * 4 + 3] > 127),
  );
}

/** One pass of the shuttle: a slanted stitch per cell, each a slightly different red. */
function weaveRow(ctx: CanvasRenderingContext2D, row: boolean[], y: number, c: number) {
  ctx.lineCap = "round";
  row.forEach((on, x) => {
    if (!on) return;
    ctx.fillStyle = "#4b0817";
    ctx.fillRect(x * c, y * c, c + 0.5, c + 0.5);
    const strand = (from: number, width: number, color: string) => {
      ctx.strokeStyle = color;
      ctx.lineWidth = c * width;
      ctx.beginPath();
      ctx.moveTo((x + 0.2 + from) * c, (y + 0.86 + from) * c);
      ctx.lineTo((x + 0.8 + from) * c, (y + 0.14 + from) * c);
      ctx.stroke();
    };
    strand(0, 0.56, ["#7a0f27", "#84122b", "#72102a"][(x * 7 + y * 13) % 3]);
    strand(-0.09, 0.14, "#b4304a");
  });
}

/** The name, woven row by row on first view. The heading text stays real underneath. */
export function Loom({ words }: { words: string[] }) {
  const ref = useRef<HTMLHeadingElement>(null);

  useGSAP(
    (_, contextSafe) => {
      const heading = ref.current;
      if (!heading || !contextSafe) return;
      const canvases = [...heading.querySelectorAll("canvas")];
      const state = { row: 0 };
      let cards: boolean[][][] = [];
      let gone = false;

      const draw = () => {
        const cell = parseFloat(getComputedStyle(heading).fontSize) / EM;
        const ratio = Math.min(devicePixelRatio, 3);
        cards.forEach((card, i) => {
          const canvas = canvases[i];
          const ctx = canvas.getContext("2d");
          if (!ctx) return;
          canvas.width = Math.ceil(card[0].length * cell * ratio);
          canvas.height = Math.ceil(EM * cell * ratio);
          canvas.style.width = `${canvas.width / ratio}px`;
          ctx.scale(ratio, ratio);
          const done = Math.min(Math.max(Math.floor(state.row) - i * EM * 0.5, 0), EM);
          for (let y = 0; y < done; y++) weaveRow(ctx, card[y], y, cell);
          if (done >= EM) return;
          const width = Math.max(...card.map((r) => r.lastIndexOf(true))) + 1;
          ctx.fillStyle = "rgb(111 10 30 / 0.3)";
          for (let x = 0; x < width; x++) ctx.fillRect((x + 0.4) * cell, done * cell, cell * 0.2, (EM - done - 6) * cell);
          ctx.fillStyle = "#f3b73a";
          ctx.fillRect(-cell, done * cell, (width + 2) * cell, Math.max(cell * 0.5, 2));
        });
      };

      const cover = () => {
        heading.dataset.loom = "woven";
      };
      const start = contextSafe(() => {
        if (gone) return;
        cards = words.map(punchCard);
        if (!cards[0]?.some((r) => r.includes(true))) return;
        heading.dataset.loom = "weaving";
        const rows = EM * (1 + words.length * 0.5);
        if (canMove() && scrollY < innerHeight) gsap.to(state, { row: rows, duration: 1.3, ease: "power1.inOut", onUpdate: draw, onComplete: cover });
        else {
          state.row = rows;
          draw();
          cover();
        }
      });
      document.fonts.load(`${EM}px "Jacquard 24"`).then(start, () => {});
      const resize = new ResizeObserver(() => cards.length && draw());
      resize.observe(heading);
      return () => {
        gone = true;
        resize.disconnect();
      };
    },
    { scope: ref },
  );

  return (
    <h1 className="name" ref={ref} aria-label={words.join(" ")}>
      {words.map((word) => (
        <span key={word} aria-hidden>
          {word}
          <canvas />
        </span>
      ))}
    </h1>
  );
}
