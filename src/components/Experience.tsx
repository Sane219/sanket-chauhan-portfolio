import { useEffect, useState } from "react";
import { SectionHeader } from "@/components/SectionHeader";
import { TerminalChrome } from "@/components/TerminalChrome";
import { GitGraph } from "@/components/GitGraph";
import { useInView } from "@/hooks/use-in-view";
import { cn } from "@/lib/utils";

interface Commit {
  hash: string;
  date: string;
  branch: string;
  branchType: "main" | "feat";
  role: string;
  org: string;
  period: "current" | "past";
  bullets: string[];
  stats: { added: number; removed: number; files: number };
}

const COMMITS: Commit[] = [
  {
    hash: "a7f1c3d",
    date: "2026-04 → present",
    branch: "feat/inference-gateway",
    branchType: "feat",
    role: "swe · ml platform",
    org: "codeacious",
    period: "current",
    bullets: [
      "split monolithic inference into a 3-service gateway, p95 −45%",
      "shipped token-bucket rate-limiting + openai-compatible proxy",
      "built the on-call runbook + the dashboard nobody asked for",
    ],
    stats: { added: 2140, removed: 980, files: 42 },
  },
  {
    hash: "9d2e8b4",
    date: "2025-07 → 2025-12",
    branch: "feat/legal-bert-finetune",
    branchType: "feat",
    role: "ml intern",
    org: "lex-research",
    period: "past",
    bullets: [
      "fine-tuned legal-bert on a 12k filings corpus, +9 f1 on clause-spans",
      "shipped a streamlit review tool used by 4 paralegals in production",
      "wrote a fact-check layer that flags unsupported claims before export",
    ],
    stats: { added: 1820, removed: 420, files: 28 },
  },
  {
    hash: "4b8a0f1",
    date: "2024-05 → 2024-08",
    branch: "chore/cluster-bootstrap",
    branchType: "main",
    role: "devops intern",
    org: "elevatecloud",
    period: "past",
    bullets: [
      "migrated 9 services from manual kubectl to kustomize + argo",
      "wrote the postmortem template that survived 3 on-call rotations",
      "added liveness/readiness probes; incident rate −30%",
    ],
    stats: { added: 980, removed: 1240, files: 19 },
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
        <SectionHeader
          title="git log --oneline"
          right={`${COMMITS.length} commits · HEAD → main`}
          id="experience-title"
        />

        <TerminalChrome hint="log">
          <div className="grid gap-0 sm:grid-cols-[56px_1fr] sm:px-4">
            {/* Animated git graph column — only on sm+ */}
            <div className="hidden sm:block sm:py-6">
              <GitGraph
                step={180}
                nodes={COMMITS.map((c, i) => ({
                  id: c.hash,
                  branch: c.branchType,
                  isHead: i === 0,
                }))}
              />
            </div>

            <ol className="divide-y divide-[var(--rule)]">
              {COMMITS.map((c, i) => (
                <CommitRow key={c.hash} commit={c} index={i} isHead={i === 0} />
              ))}
            </ol>
          </div>
        </TerminalChrome>

        {/* git stat summary — gives readers a sense of scale at a glance */}
        <GitStatSummary commits={COMMITS} />
      </div>
    </section>
  );
};

const CommitRow = ({
  commit,
  index,
  isHead,
}: {
  commit: Commit;
  index: number;
  isHead: boolean;
}) => {
  const { ref, inView } = useInView<HTMLLIElement>();
  return (
    <li
      ref={ref}
      className={cn(
        "px-3 py-6 transition-all duration-500 sm:px-5 sm:py-7",
        inView ? "translate-y-0 opacity-100" : "translate-y-4 opacity-0"
      )}
      style={{ transitionDelay: inView ? `${index * 90}ms` : "0ms" }}
    >
      <div className="grid items-baseline gap-3 sm:grid-cols-[8.5rem_1fr] sm:gap-4">
        {/* Commit meta column */}
        <div className="font-mono text-[12px] leading-[1.7] text-[var(--ink-dim)]">
          <div className="flex items-center gap-2">
            <span className="text-[var(--ink-faint)]">commit</span>
            <span className="text-[var(--amber)]">{commit.hash}</span>
          </div>
          <div className="text-[var(--ink-faint)]">{commit.date}</div>
          <div className="flex items-center gap-2">
            <span className="text-[var(--ink-faint)]">⎇</span>
            <span style={{ color: branchColor[commit.period] }}>{commit.branch}</span>
          </div>
          {isHead && (
            <div className="mt-1 inline-flex items-center gap-1 border border-[var(--ok)] px-1.5 py-0.5 text-[10px] uppercase tracking-[0.18em] text-[var(--ok)]">
              <span className="h-1.5 w-1.5 animate-glow-pulse bg-[var(--ok)]" />
              HEAD
            </div>
          )}
        </div>

        {/* Commit body */}
        <div>
          <p className="font-mono text-[12px] text-[var(--ink-muted)]">
            <span className="text-[var(--ink)]">{commit.role}</span>
            <span className="text-[var(--ink-faint)]"> @ </span>
            <span className="text-[var(--ink)]">{commit.org}</span>
          </p>
          <ul className="mt-3 space-y-1.5 font-mono text-[13px] leading-[1.7] text-[var(--ink-dim)]">
            {commit.bullets.map((b, j) => (
              <li
                key={j}
                className="flex gap-3 transition-all duration-300"
                style={{
                  opacity: inView ? 1 : 0,
                  transform: inView ? "translateX(0)" : "translateX(-4px)",
                  transitionDelay: inView ? `${300 + index * 90 + j * 70}ms` : "0ms",
                }}
              >
                <span className="select-none text-[var(--ink-faint)]">—</span>
                <span>{b}</span>
              </li>
            ))}
          </ul>
          {/* Diff stat chips */}
          <div
            className="mt-4 flex flex-wrap items-center gap-2 font-mono text-[10px] uppercase tracking-[0.18em] transition-all duration-300"
            style={{
              opacity: inView ? 1 : 0,
              transitionDelay: inView ? `${500 + index * 90}ms` : "0ms",
            }}
          >
            <span className="border border-[var(--rule)] px-1.5 py-0.5 text-[var(--ok)]">
              + {commit.stats.added.toLocaleString()}
            </span>
            <span className="border border-[var(--rule)] px-1.5 py-0.5 text-[var(--alert)]">
              − {commit.stats.removed.toLocaleString()}
            </span>
            <span className="border border-[var(--rule)] px-1.5 py-0.5 text-[var(--ink-muted)]">
              {commit.stats.files} files
            </span>
            <DiffBar added={commit.stats.added} removed={commit.stats.removed} />
          </div>
        </div>
      </div>
    </li>
  );
};

const DiffBar = ({ added, removed }: { added: number; removed: number }) => {
  const total = added + removed;
  const addPct = (added / total) * 100;
  return (
    <span
      className="ml-auto flex h-1.5 w-32 overflow-hidden border border-[var(--rule)]"
      aria-hidden
    >
      <span
        className="block h-full bg-[var(--ok)] transition-[width] duration-700"
        style={{ width: `${addPct}%` }}
      />
      <span
        className="block h-full bg-[var(--alert)] transition-[width] duration-700"
        style={{ width: `${100 - addPct}%` }}
      />
    </span>
  );
};

const GitStatSummary = ({ commits }: { commits: Commit[] }) => {
  const [start, setStart] = useState(false);
  const { ref, inView } = useInView<HTMLDivElement>();
  useEffect(() => {
    if (inView) setStart(true);
  }, [inView]);

  const totals = commits.reduce(
    (acc, c) => ({
      added: acc.added + c.stats.added,
      removed: acc.removed + c.stats.removed,
      files: acc.files + c.stats.files,
    }),
    { added: 0, removed: 0, files: 0 }
  );
  const ratio = totals.added / (totals.added + totals.removed);

  return (
    <div
      ref={ref}
      className={cn(
        "mt-4 grid grid-cols-2 gap-2 border border-[var(--rule)] bg-[var(--bg-panel)] p-4 font-mono text-[11px] uppercase tracking-[0.18em] text-[var(--ink-muted)] transition-all duration-500 sm:grid-cols-4",
        start ? "translate-y-0 opacity-100" : "translate-y-4 opacity-0"
      )}
    >
      <div>
        <span className="block text-[10px] text-[var(--ink-faint)]">total commits</span>
        <span className="font-display text-[20px] font-bold text-[var(--ink)]">
          {commits.length}
        </span>
      </div>
      <div>
        <span className="block text-[10px] text-[var(--ink-faint)]">lines added</span>
        <span className="font-display text-[20px] font-bold text-[var(--ok)]">
          + {totals.added.toLocaleString()}
        </span>
      </div>
      <div>
        <span className="block text-[10px] text-[var(--ink-faint)]">lines removed</span>
        <span className="font-display text-[20px] font-bold text-[var(--alert)]">
          − {totals.removed.toLocaleString()}
        </span>
      </div>
      <div>
        <span className="block text-[10px] text-[var(--ink-faint)]">add / rm ratio</span>
        <span className="font-display text-[20px] font-bold text-[var(--amber)]">
          {(ratio * 100).toFixed(0)}%
        </span>
      </div>
    </div>
  );
};
