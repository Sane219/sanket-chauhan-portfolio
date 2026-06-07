import { TerminalChrome } from "@/components/TerminalChrome";

const STATS: ReadonlyArray<[string, string]> = [
  ["degree", "b.tech computer science"],
  ["cgpa", "8.20 / 10.00"],
  ["internships", "3 × production teams"],
  ["stack", "python · ts · k8s · rust"],
  ["based_in", "new delhi, in (utc+5:30)"],
  ["languages", "english, hindi"],
];

const CERTS = [
  { name: "power-bi data modelling", issuer: "microsoft" },
  { name: "chatgpt prompt engineering", issuer: "deeplearning.ai" },
  { name: "data structures & algorithms", issuer: "iit-style coursework" },
  { name: "google analytics", issuer: "google" },
];

const ACHIEVEMENTS = [
  { name: "50 days badge — 2025", source: "leetcode" },
  { name: "top performer", source: "big shot mock stock competition" },
];

export const About = () => {
  return (
    <section
      id="about"
      aria-labelledby="about-title"
      className="relative border-b border-[var(--rule-bright)] py-20 md:py-28"
    >
      <div className="mx-auto max-w-6xl px-4">
        <header className="mb-8 flex items-baseline gap-3">
          <span className="font-mono text-[12px] uppercase tracking-[0.24em] text-[var(--ink-faint)]">
            [02]
          </span>
          <h2
            id="about-title"
            className="font-display text-[26px] font-bold tracking-[-0.03em] text-[var(--ink)] sm:text-[32px]"
          >
            <span className="text-[var(--amber)]">$</span> cat README.md
          </h2>
        </header>

        <div className="grid gap-6 md:grid-cols-[1.7fr_1fr]">
          <TerminalChrome hint="about" className="self-start">
            <pre
              className="m-0 overflow-x-auto p-6 font-mono text-[13px] leading-[1.85] text-[var(--ink-dim)]"
              aria-label="README content"
            >
{`# sanket chauhan

> engineer who treats the model as part of the system,
> not a layer you bolt on at the end.

i ship things that survive a second user and a second year.
i write the boring stuff — schemas, retries, dashboards,
dead-letter queues — because that's where production lives.

currently:  reducing p95 latency on inference services
past:      legal-bert fine-tunes, k8s platform work, ed-tech ml
looking:    summer 2026 swe / ml intern roles`}
            </pre>
          </TerminalChrome>

          <aside className="flex flex-col gap-6">
            <Panel title="whoami">
              <dl className="grid grid-cols-[8rem_1fr] gap-y-1 font-mono text-[12px]">
                {STATS.map(([k, v]) => (
                  <div key={k} className="contents">
                    <dt className="text-[var(--ink-faint)]">{k}</dt>
                    <dd className="text-[var(--ink)]">{v}</dd>
                  </div>
                ))}
              </dl>
            </Panel>

            <Panel title="certs" count={CERTS.length}>
              <ul className="divide-y divide-[var(--rule)] font-mono text-[12px]">
                {CERTS.map((c) => (
                  <li key={c.name} className="flex items-baseline justify-between gap-3 py-1.5">
                    <span className="text-[var(--ink)]">{c.name}</span>
                    <span className="text-[10px] uppercase tracking-[0.18em] text-[var(--ink-faint)]">
                      {c.issuer}
                    </span>
                  </li>
                ))}
              </ul>
            </Panel>

            <Panel title="awards" count={ACHIEVEMENTS.length}>
              <ul className="divide-y divide-[var(--rule)] font-mono text-[12px]">
                {ACHIEVEMENTS.map((a) => (
                  <li key={a.name} className="flex items-baseline justify-between gap-3 py-1.5">
                    <span className="text-[var(--ink)]">{a.name}</span>
                    <span className="text-[10px] uppercase tracking-[0.18em] text-[var(--amber-dim)]">
                      {a.source}
                    </span>
                  </li>
                ))}
              </ul>
            </Panel>
          </aside>
        </div>
      </div>
    </section>
  );
};

const Panel = ({
  title,
  count,
  children,
}: {
  title: string;
  count?: number;
  children: React.ReactNode;
}) => (
  <TerminalChrome hint={title}>
    <div className="border-b border-[var(--rule)] px-3 py-1.5 font-mono text-[11px] uppercase tracking-[0.18em] text-[var(--ink-muted)]">
      <span>ls {title}</span>
      {typeof count === "number" && (
        <span className="ml-2 text-[var(--ink-faint)]">({count})</span>
      )}
    </div>
    <div className="p-3">{children}</div>
  </TerminalChrome>
);
