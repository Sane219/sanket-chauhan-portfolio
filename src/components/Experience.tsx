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
}

const COMMITS: Commit[] = [
  {
    hash: "a7f1c3d",
    date: "2026-01 → present",
    branch: "feat/ai-engineer",
    branchType: "feat",
    role: "ai engineer",
    org: "codeacious · remote",
    period: "current",
    bullets: [
      "split model inference out of the application layer: p95 api response time down ~45%, and inference and backend pods now scale independently",
      "moved the python environment from venv to uv: docker image builds ~65% faster, cold-start setup from ~3 minutes to under 15 seconds",
      "containerized services with docker and ran them on aws-hosted kubernetes via rancher, with rolling updates and horizontal scaling",
      "added kafka pub/sub event streaming to decouple microservices and handle asynchronous data pipelines",
      "built ai product features end to end: computer vision inference, react/typescript frontends, nestjs/mongodb backends",
    ],
  },
  {
    hash: "9d2e8b4",
    date: "2025-07 → 2025-12",
    branch: "feat/nlp-agents",
    branchType: "feat",
    role: "data science intern · nlp & ai agents",
    org: "cantilever.in · remote",
    period: "past",
    bullets: [
      "designed agentic nlp pipelines for resume parsing, combining entity recognition, semantic embeddings and rule-based orchestration",
      "built an ats optimization engine that scores resumes against a job using keyword matching and vector similarity",
      "delivered a streamlit interface for pdf, docx and txt, with models that can be swapped without refactoring the pipeline",
    ],
  },
  {
    hash: "4b8a0f1",
    date: "2025-06 → 2025-08",
    branch: "feat/watson-agents",
    branchType: "main",
    role: "summer trainee · ai agents & automation",
    org: "ibm · remote",
    period: "past",
    bullets: [
      "built conversational agents on ibm watson with intent classification, entity extraction and multi-turn memory",
      "fine-tuned transformer models (bert, gpt) for domain-specific dialogue and orchestrated tool-use flows",
      "designed rest apis to connect the agents to web and mobile apps",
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
        <SectionHeader
          title="git log --oneline"
          right={`${COMMITS.length} roles · HEAD → main`}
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
        </div>
      </div>
    </li>
  );
};
