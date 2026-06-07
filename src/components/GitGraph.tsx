import { useEffect, useRef } from "react";

interface Node {
  id: string;
  branch: "main" | "feat";
  isHead?: boolean;
}

interface Props {
  nodes: Node[];
  /** Vertical spacing between commits, in CSS pixels. */
  step?: number;
}

/**
 * SVG git graph that draws itself when the timeline enters the
 * viewport. Lines stroke from top to bottom, then dots pop in at
 * each commit. Reduced-motion users get the finished graph instantly.
 */
export const GitGraph = ({ nodes, step = 120 }: Props) => {
  const svgRef = useRef<SVGSVGElement | null>(null);
  const COL_MAIN = 14;
  const COL_FEAT = 38;
  const height = nodes.length * step;

  useEffect(() => {
    const svg = svgRef.current;
    if (!svg) return;

    const reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    const paths = Array.from(svg.querySelectorAll<SVGPathElement>("[data-line]"));
    const dots = Array.from(svg.querySelectorAll<SVGCircleElement>("[data-dot]"));

    // Compute path lengths so we can stroke-dash animate them.
    paths.forEach((p) => {
      const len = p.getTotalLength();
      p.style.strokeDasharray = `${len}`;
      p.style.strokeDashoffset = reduce ? "0" : `${len}`;
    });
    dots.forEach((d) => {
      d.style.opacity = reduce ? "1" : "0";
      d.style.transform = reduce ? "scale(1)" : "scale(0.4)";
    });

    if (reduce) return;

    const io = new IntersectionObserver(
      (entries) => {
        for (const entry of entries) {
          if (!entry.isIntersecting) continue;
          paths.forEach((p, i) => {
            p.style.transition = `stroke-dashoffset 900ms cubic-bezier(0.22, 1, 0.36, 1) ${i * 90}ms`;
            p.style.strokeDashoffset = "0";
          });
          dots.forEach((d, i) => {
            d.style.transition = `opacity 220ms ease ${i * 140 + 250}ms, transform 320ms cubic-bezier(0.22, 1, 0.36, 1) ${i * 140 + 250}ms`;
            d.style.opacity = "1";
            d.style.transform = "scale(1)";
          });
          io.disconnect();
          break;
        }
      },
      { threshold: 0.2 }
    );
    io.observe(svg);
    return () => io.disconnect();
  }, [nodes]);

  return (
    <svg
      ref={svgRef}
      width="56"
      height={height}
      viewBox={`0 0 56 ${height}`}
      role="img"
      aria-label="Git commit graph"
      className="overflow-visible"
    >
      {/* Main trunk: a single straight vertical line from top to bottom. */}
      <path
        data-line
        d={`M ${COL_MAIN} 0 L ${COL_MAIN} ${height}`}
        stroke="var(--rule-bright)"
        strokeWidth="1.5"
        fill="none"
      />

      {nodes.map((node, i) => {
        const y = i * step + step / 2;
        const elements: React.ReactNode[] = [];

        // Branch curve out + back if this is a feature commit.
        if (node.branch === "feat") {
          elements.push(
            <path
              key={`branch-${node.id}`}
              data-line
              d={`M ${COL_MAIN} ${y - step / 2} C ${COL_MAIN} ${y - step / 3}, ${COL_FEAT} ${y - step / 3}, ${COL_FEAT} ${y} C ${COL_FEAT} ${y + step / 3}, ${COL_MAIN} ${y + step / 3}, ${COL_MAIN} ${y + step / 2}`}
              stroke="var(--amber-dim)"
              strokeWidth="1.5"
              fill="none"
              opacity="0.85"
            />
          );
        }

        const cx = node.branch === "feat" ? COL_FEAT : COL_MAIN;
        elements.push(
          <g key={`dot-${node.id}`} style={{ transformOrigin: `${cx}px ${y}px` }}>
            <circle
              data-dot
              cx={cx}
              cy={y}
              r="6"
              fill="var(--bg-base)"
              stroke={node.isHead ? "var(--ok)" : "var(--amber)"}
              strokeWidth="2"
              style={{ transformOrigin: `${cx}px ${y}px` }}
            />
            {node.isHead && (
              <circle
                cx={cx}
                cy={y}
                r="10"
                fill="none"
                stroke="var(--ok)"
                strokeWidth="1"
                opacity="0.4"
                className="animate-git-pulse"
                style={{ transformOrigin: `${cx}px ${y}px` }}
              />
            )}
          </g>
        );

        return elements;
      })}
    </svg>
  );
};
