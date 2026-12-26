import { useEffect, useRef } from "react";

/** Small seeded generator, so the painted sky is the same on every visit. */
const seeded = (seed: number) => () => {
  seed = (seed * 16807) % 2147483647;
  return seed / 2147483647;
};

/** Rounded so the server and every browser print the same markup. */
const fix = (n: number) => Number(n.toFixed(1));

/** One bank of cloud as a row of overlapping puffs, tallest in the middle. */
function bank(seed: number, lift: number) {
  const next = seeded(seed);
  let d = "M0 400V300";
  let x = 0;
  let y = 300;
  while (x < 1600) {
    const w = 46 + next() * 120;
    const to = 300 - Math.sin((x / 1600) * Math.PI * 2.2 + seed) * lift * 0.5 - next() * lift;
    d += `A${fix(w * 0.62)} ${fix(w * 0.56)} 0 0 1 ${fix(x + w)} ${fix(to)}`;
    x += w;
    y = to;
  }
  return `${d}L1600 ${fix(y)}V400Z`;
}

const BANKS = [bank(11, 150), bank(29, 110), bank(47, 70)];
const starDust = seeded(7);
const STARS = Array.from({ length: 90 }, () => ({ x: fix(starDust() * 100), y: fix(starDust() * 78), r: fix(0.6 + starDust() ** 3 * 2) }));

const Clouds = ({ tones, flip }: { tones: [string, string, string]; flip?: boolean }) => (
  <svg className="clouds" viewBox="0 0 1600 400" preserveAspectRatio="xMidYMax slice" style={flip ? { scale: "-1 1" } : undefined}>
    {BANKS.map((d, i) => (
      <path key={d} d={d} fill={tones[i]} transform={`translate(0 ${i * 38})`} />
    ))}
  </svg>
);

/** A length of crimson cloth in the wind, shaded from the slope of its own waves. */
function StillCape({ className }: { className: string }) {
  const ref = useRef<HTMLCanvasElement>(null);
  useEffect(() => {
    const canvas = ref.current;
    const ctx = canvas?.getContext("2d");
    if (!canvas || !ctx) return;
    const W = (canvas.width = 1100);
    const H = (canvas.height = 900);
    const long = 150;
    const wide = 46;
    const point = (s: number, u: number): [number, number] => {
      const loose = s ** 0.8;
      const wave = Math.sin(s * 9.5 - u * 1.9) * 46 * loose + Math.sin(s * 17 + u * 4.2) * 15 * loose;
      return [W * (1.02 - s * 0.96) + Math.sin(u * 7 + s * 3) * 20 * loose, H * (0.2 + s * 0.27 + (u - 0.5) * (0.14 + s * 0.56)) + wave];
    };
    for (let i = 0; i < long; i++) {
      for (let j = 0; j < wide; j++) {
        const s = i / long;
        const u = j / wide;
        const slope = Math.cos(s * 9.5 - u * 1.9) * 0.62 + Math.cos(s * 17 + u * 4.2) * 0.38;
        const light = Math.min(Math.max(0.46 + slope * 0.42 + Math.sin(u * 40) * 0.02, 0), 1);
        const hem = j < 1 || j >= wide - 1 || i >= long - 2;
        ctx.fillStyle = hem ? `hsl(41 ${70 + light * 18}% ${34 + light * 30}%)` : `hsl(${351 - light * 2} ${84 - light * 12}% ${15 + light * 34}%)`;
        ctx.beginPath();
        ctx.moveTo(...point(s, u));
        ctx.lineTo(...point(s + 1.35 / long, u));
        ctx.lineTo(...point(s + 1.35 / long, u + 1.35 / wide));
        ctx.lineTo(...point(s, u + 1.35 / wide));
        ctx.fill();
      }
    }
  }, []);
  return <canvas ref={ref} className={className} />;
}

/** The painted day, one stretch per section. It stands in until the 3D sky draws. */
export function Backdrop({ act }: { act: "dawn" | "story" | "powers" | "work" | "signal" }) {
  return (
    <div className={`backdrop ${act}`} aria-hidden>
      {act === "dawn" && (
        <>
          <Clouds tones={["#e9a596", "#f7c6a6", "#fde0c4"]} />
          <StillCape className="still-cape" />
        </>
      )}
      {act === "story" && <Clouds flip tones={["#bcd9ee", "#d8e9f4", "#f3f8fb"]} />}
      {act === "powers" && <StillCape className="still-cape" />}
      {act === "work" && (
        <>
          <Clouds tones={["#d98a6c", "#e8a076", "#f3bd8d"]} />
          <Clouds flip tones={["#8d4a70", "#a3587a", "#b96d7f"]} />
          <Clouds tones={["#5a3a78", "#523571", "#49306f"]} />
        </>
      )}
      {act === "signal" && (
        <svg className="stars">
          {STARS.map((s) => (
            <circle key={`${s.x} ${s.y}`} cx={`${s.x}%`} cy={`${s.y}%`} r={s.r} fill="#f4ecdf" />
          ))}
        </svg>
      )}
    </div>
  );
}
