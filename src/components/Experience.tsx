import { TerminalChrome } from "@/components/TerminalChrome";

interface Commit {
  hash: string;
  date: string;
  branch: string;
  role: string;
  org: string;
  period: string;
  bullets: string[];
}

const COMMITS: Commit[] = [
  {
    hash: "a7f1c3d",
    date: "2026-04 → present",
    branch: "feat/inference-gateway",
    role: "swe · ml platform",
    org: "codeacious",
    period: "current",
    bullets: [
      "split monolithic inference into a 3-service gateway, p95 −45%",
      "shipped token-bucket rate-limiting + openai-compatible proxy",
      "built the on-call runbook + the dashboard nobody asked for",
    ],
  },
  {
    hash: "9d2e8b4",
    date: "2025-07 → 2025-12",
    branch: "feat/legal-bert-finetune",
    role: "ml intern",
    org: "lex-research",
    period: "past",
    bullets: [
      "fine-tuned legal-bert on a 12k filings corpus, +9 f1 on clause-spans",
      "shipped a streamlit review tool used by 4 paralegals in production",
      "wrote a fact-check layer that flags unsupported claims before export",
    ],
  },
  {
    hash: "4b8a0f1",
    date: "2024-05 → 2024-08",
    branch: "chore/cluster-bootstrap",
    role: "devops intern",
    org: "elevatecloud",
    period: "past",
    bullets: [
      "migrated 9 services from manual kubectl to kustomize + argo",
      "wrote the postmortem template that survived 3 on-call rotations",
      "added liveness/readiness probes; incident rate −30%",
    ],
  },
];

const branchColor: Record<Commit["period"], string> = {
  current: "var(--ok)",
  past: "var(--ink-faint)",
};

export const Experience = () => {
  return (
    <section
      id="experience"
      aria-labelledby="experience-title"
      className="relative border-b border-[var(--rule-bright)] py-20 md:py-28"
    >
      <div className="mx-auto max-w-6xl px-4">
        <header className="mb-8 flex items-baseline gap-3">
          <span className="font-mono text-[12px] uppercase tracking-[0.24em] text-[var(--ink-faint)]">
            [03]
          </span>
          <h2
            id="experience-title"
            className="font-display text-[26px] font-bold tracking-[-0.03em] text-[var(--ink)] sm:text-[32px]"
          >
            <span className="text-[var(--amber)]">$</span> git log --oneline
          </h2>
          <span className="ml-auto font-mono text-[11px] uppercase tracking-[0.18em] text-[var(--ink-faint)]">
            3 commits · HEAD → main
          </span>
        </header>

        <TerminalChrome hint="log">
          <ol className="divide-y divide-[var(--rule)]">
            {COMMITS.map((c, i) => (
              <li key={c.hash} className="px-3 py-4 sm:px-5 sm:py-5">
                <div className="grid items-baseline gap-2 sm:grid-cols-[7.5rem_1fr] sm:gap-4">
                  {/* Commit column */}
                  <div className="font-mono text-[12px] leading-[1.6] text-[var(--ink-dim)]">
                    <div className="flex items-center gap-2">
                      <span className="text-[var(--ink-faint)]">commit</span>
                      <span className="text-[var(--amber)]">{c.hash}</span>
                    </div>
                    <div className="flex items-center gap-2 text-[var(--ink-faint)]">
                      <span>{c.date}</span>
                    </div>
                    <div className="flex items-center gap-2">
                      <span className="text-[var(--ink-faint)]">⎇</span>
                      <span style={{ color: branchColor[c.period] }}>{c.branch}</span>
                    </div>
                    {i === 0 && (
                      <div className="mt-1 text-[10px] uppercase tracking-[0.18em] text-[var(--ok)]">
                        ● HEAD
                      </div>
                    )}
                  </div>
                  {/* Body */}
                  <div>
                    <p className="font-mono text-[12px] text-[var(--ink-muted)]">
                      <span className="text-[var(--ink)]">{c.role}</span>
                      <span className="text-[var(--ink-faint)]"> @ </span>
                      <span className="text-[var(--ink)]">{c.org}</span>
                    </p>
                    <ul className="mt-3 space-y-1.5 font-mono text-[13px] leading-[1.6] text-[var(--ink-dim)]">
                      {c.bullets.map((b, j) => (
                        <li key={j} className="flex gap-3">
                          <span className="select-none text-[var(--ink-faint)]">—</span>
                          <span>{b}</span>
                        </li>
                      ))}
                    </ul>
                  </div>
                </div>
              </li>
            ))}
          </ol>
        </TerminalChrome>
      </div>
    </section>
  );
};
