import { useEffect, useState } from "react";
import { SectionHeader } from "@/components/SectionHeader";
import { TerminalChrome } from "@/components/TerminalChrome";
import { useInView } from "@/hooks/use-in-view";
import { cn } from "@/lib/utils";

const README = `# sanket chauhan

> engineer who treats the model as part of the system,
> not a layer you bolt on at the end.

i build inference services, llm agents and computer vision
features, and the kafka, kubernetes and react around them.

currently:  ai engineer at codeacious, since jan 2026
before:     nlp & ai agents at cantilever, ai agents at ibm
building:   legoOS, a self-hosted platform for ai agents`;

const STATS: ReadonlyArray<[string, string]> = [
  ["degree", "b.tech ai & data science"],
  ["school", "mait delhi, 2022 – 2026"],
  ["gpa", "8.20 / 10.00"],
  ["role", "ai engineer @ codeacious"],
  ["stack", "python · ts · k8s · kafka"],
  ["based_in", "ghaziabad, in (utc+5:30)"],
  ["languages", "english, hindi"],
];

const CERTS = [
  { name: "power-bi data modelling", issuer: "microsoft" },
  { name: "chatgpt prompt engineering", issuer: "certificate" },
  { name: "data structures & algorithms", issuer: "certificate" },
  { name: "google analytics", issuer: "google" },
];

const ACHIEVEMENTS = [
  { name: "100 days badge, 2025", source: "leetcode" },
  { name: "top performer", source: "big shot mock stock competition" },
];

const TYPE_SPEED_MS = 14;

export const About = () => {
  const readme = useReadmeTypewriter();

  return (
    <section
      id="about"
      aria-labelledby="about-title"
      className="relative border-b border-[var(--rule-bright)] py-20 md:py-28"
    >
      <div className="mx-auto max-w-6xl px-4">
        <SectionHeader
          title="cat README.md"
          right={`${README.split("\n").length} lines · ${README.length} bytes`}
          id="about-title"
        />

        <div className="grid gap-6 md:grid-cols-[1.7fr_1fr]">
          <TerminalChrome hint="about" className="self-start">
            <div
              ref={readme.ref}
              className="relative overflow-hidden"
            >
              <pre
                className="m-0 overflow-x-auto p-6 font-mono text-[13px] leading-[1.85] text-[var(--ink-dim)]"
                aria-label="README content"
              >
                {readme.text}
                {!readme.done && (
                  <span className="ml-0.5 inline-block h-3 w-2 animate-cursor-blink bg-[var(--amber)] align-middle" />
                )}
              </pre>
              {/* Bottom progress bar — fills as the text types in */}
              <div className="border-t border-[var(--rule)] px-6 py-1.5 font-mono text-[10px] uppercase tracking-[0.2em] text-[var(--ink-faint)]">
                <div className="flex items-center justify-between">
                  <span>
                    {readme.done ? "done" : "typing"} ·{" "}
                    <span className="text-[var(--ink-dim)] tabular-nums">
                      {Math.round(readme.progress * 100)}%
                    </span>
                  </span>
                  <span>{readme.done ? "✓ rendered" : "○ in progress"}</span>
                </div>
                <div className="mt-1 h-px w-full bg-[var(--rule)]">
                  <div
                    className="h-full bg-[var(--amber)] transition-[width] duration-150"
                    style={{ width: `${readme.progress * 100}%` }}
                  />
                </div>
              </div>
            </div>
          </TerminalChrome>

          <StaggeredAside />
        </div>
      </div>
    </section>
  );
};

function useReadmeTypewriter() {
  const { ref, inView } = useInView<HTMLDivElement>();
  const [length, setLength] = useState(0);
  const [reduced, setReduced] = useState(false);

  useEffect(() => {
    const mq = window.matchMedia("(prefers-reduced-motion: reduce)");
    setReduced(mq.matches);
    const handler = (e: MediaQueryListEvent) => setReduced(e.matches);
    mq.addEventListener("change", handler);
    return () => mq.removeEventListener("change", handler);
  }, []);

  useEffect(() => {
    if (!inView) return;
    if (reduced) {
      setLength(README.length);
      return;
    }
    let id = 0;
    const step = () => {
      setLength((l) => {
        if (l >= README.length) return l;
        // Type whitespace fast, characters slower
        const ch = README[l];
        const delay = ch === " " || ch === "\n" ? 4 : TYPE_SPEED_MS;
        id = window.setTimeout(step, delay);
        return l + 1;
      });
    };
    id = window.setTimeout(step, 200);
    return () => window.clearTimeout(id);
  }, [inView, reduced]);

  return {
    ref,
    text: README.slice(0, length),
    done: length >= README.length,
    progress: length / README.length,
  };
}

const StaggeredAside = () => {
  const { ref, inView } = useInView<HTMLDivElement>();
  return (
    <aside ref={ref} className="flex flex-col gap-6">
      <Panel
        title="whoami"
        index={0}
        active={inView}
      >
        <dl className="grid grid-cols-[8rem_1fr] gap-y-1.5 font-mono text-[12px]">
          {STATS.map(([k, v], i) => (
            <RevealRow key={k} delay={inView ? 80 + i * 50 : 0}>
              <dt className="text-[var(--ink-faint)]">{k}</dt>
              <dd className="text-[var(--ink)]">{v}</dd>
            </RevealRow>
          ))}
        </dl>
      </Panel>

      <Panel title="certs" count={CERTS.length} index={1} active={inView}>
        <ul className="divide-y divide-[var(--rule)] font-mono text-[12px]">
          {CERTS.map((c, i) => (
            <li
              key={c.name}
              className={cn(
                "flex items-baseline justify-between gap-3 py-1.5 transition-all duration-300",
                inView
                  ? "translate-x-0 opacity-100"
                  : "-translate-x-1 opacity-0"
              )}
              style={{ transitionDelay: inView ? `${120 + i * 60}ms` : "0ms" }}
            >
              <span className="text-[var(--ink)]">{c.name}</span>
              <span className="text-[10px] uppercase tracking-[0.18em] text-[var(--ink-faint)]">
                {c.issuer}
              </span>
            </li>
          ))}
        </ul>
      </Panel>

      <Panel title="awards" count={ACHIEVEMENTS.length} index={2} active={inView}>
        <ul className="divide-y divide-[var(--rule)] font-mono text-[12px]">
          {ACHIEVEMENTS.map((a, i) => (
            <li
              key={a.name}
              className={cn(
                "flex items-baseline justify-between gap-3 py-1.5 transition-all duration-300",
                inView
                  ? "translate-x-0 opacity-100"
                  : "-translate-x-1 opacity-0"
              )}
              style={{ transitionDelay: inView ? `${180 + i * 60}ms` : "0ms" }}
            >
              <span className="text-[var(--ink)]">{a.name}</span>
              <span className="text-[10px] uppercase tracking-[0.18em] text-[var(--amber-dim)]">
                {a.source}
              </span>
            </li>
          ))}
        </ul>
      </Panel>
    </aside>
  );
};

const Panel = ({
  title,
  count,
  index,
  active,
  children,
}: {
  title: string;
  count?: number;
  index: number;
  active: boolean;
  children: React.ReactNode;
}) => (
  <div
    className={cn(
      "transition-all duration-500",
      active ? "translate-y-0 opacity-100" : "translate-y-4 opacity-0"
    )}
    style={{ transitionDelay: active ? `${index * 90}ms` : "0ms" }}
  >
    <TerminalChrome hint={title}>
      <div className="border-b border-[var(--rule)] px-3 py-1.5 font-mono text-[11px] uppercase tracking-[0.18em] text-[var(--ink-muted)]">
        <span>ls {title}</span>
        {typeof count === "number" && (
          <span className="ml-2 text-[var(--ink-faint)]">({count})</span>
        )}
      </div>
      <div className="p-3">{children}</div>
    </TerminalChrome>
  </div>
);

const RevealRow = ({
  children,
  delay,
}: {
  children: React.ReactNode;
  delay: number;
}) => (
  <div
    className="contents"
    style={{
      // Stagger via inline animation-delay through children — works
      // because Tailwind's "contents" lets dt+dd remain in dl flow.
      animationDelay: `${delay}ms`,
    }}
  >
    {children}
  </div>
);
