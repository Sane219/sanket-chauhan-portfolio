import { useState } from "react";
import { Terminal } from "lucide-react";
import { cn } from "@/lib/utils";
import { SectionHeader } from "@/components/SectionHeader";
import { TerminalChrome } from "@/components/TerminalChrome";
import { useInView } from "@/hooks/use-in-view";

type SkillLevel = "daily" | "proficient" | "familiar";

interface SkillNode {
  name: string;
  level: SkillLevel;
  note?: string;
  /** Optional command that "previews" what working in this stack looks like. */
  preview?: string[];
}

interface SkillBranch {
  name: string;
  description: string;
  items: SkillNode[];
}

const BRANCHES: SkillBranch[] = [
  {
    name: "ml",
    description: "models i actually train or serve, not just import",
    items: [
      {
        name: "pytorch",
        level: "proficient",
        preview: [
          "$ python train.py --bs 32 --lr 3e-5",
          "epoch 1/3  loss 0.481  ↘  lr 3e-5",
          "epoch 2/3  loss 0.214  ↘  lr 1e-5",
          "epoch 3/3  loss 0.108  ↘  lr 3e-6",
          "✓ checkpoint saved → runs/v8/last.pt",
        ],
      },
      {
        name: "transformers",
        level: "proficient",
        preview: [
          "from transformers import AutoModel",
          "model = AutoModel.from_pretrained('legal-bert-base')",
          "model.gradient_checkpointing_enable()",
          "→ params: 110.5M · grad-ckpt: on",
        ],
      },
      { name: "legal-bert · bart", level: "proficient" },
      {
        name: "vllm · ollama",
        level: "proficient",
        preview: [
          "$ vllm serve phi-4-mini --tp 1 --max-model-len 8192",
          "INFO  loaded weights in 1.42s",
          "INFO  serving at http://0.0.0.0:8000",
          "INFO  warmup ok  ·  p50 18ms  p95 84ms",
        ],
      },
      { name: "faiss · rag", level: "daily" },
      { name: "spacy · nltk", level: "proficient" },
      { name: "langgraph", level: "familiar", note: "shipping SyntaxAgent on top" },
    ],
  },
  {
    name: "systems",
    description: "what i reach for when things have to be reliable",
    items: [
      { name: "python", level: "daily" },
      { name: "typescript", level: "daily" },
      { name: "rust", level: "familiar", note: "comfortable reading, slow writing" },
      { name: "go", level: "familiar" },
      {
        name: "fastapi",
        level: "proficient",
        preview: [
          "@app.post('/infer')",
          "async def infer(req: InferReq) -> InferRes:",
          "    return await pipeline(req)",
          "uvicorn  ·  4 workers  ·  uvloop",
        ],
      },
      { name: "nestjs", level: "proficient" },
      { name: "next.js 15", level: "proficient" },
    ],
  },
  {
    name: "infra",
    description: "where i spend more weekends than i should",
    items: [
      {
        name: "kubernetes",
        level: "proficient",
        preview: [
          "$ kubectl rollout status deploy/inference-gw",
          "Waiting for deployment 'inference-gw' rollout to finish:",
          "  2 out of 3 new replicas have been updated…",
          "  3/3 ready  ·  rollout complete  ✓",
        ],
      },
      { name: "argo cd", level: "proficient" },
      { name: "kustomize", level: "proficient" },
      { name: "docker · compose", level: "daily" },
      { name: "kafka", level: "familiar" },
      { name: "edgedb", level: "familiar" },
      { name: "robyn", level: "familiar", note: "build ForgeOps webhooks on it" },
    ],
  },
  {
    name: "tooling",
    description: "things that make the day-to-day bearable",
    items: [
      {
        name: "git · gh",
        level: "daily",
        preview: [
          "$ gh pr create --fill --draft",
          "https://github.com/Sane219/ForgeOps/pull/142",
          "✓ opened as draft  ·  reviewers requested",
        ],
      },
      { name: "tmux · vim", level: "daily" },
      { name: "obsidian", level: "daily" },
      { name: "playwright", level: "proficient" },
      { name: "tailwind · radix", level: "proficient" },
      { name: "tanstack query", level: "proficient" },
    ],
  },
];

const LEVEL_META: Record<
  SkillLevel,
  { color: string; weight: number; label: string }
> = {
  daily: { color: "var(--ok)", weight: 3, label: "daily" },
  proficient: { color: "var(--amber)", weight: 2, label: "proficient" },
  familiar: { color: "var(--ink-muted)", weight: 1, label: "familiar" },
};

export const Skills = () => {
  const [open, setOpen] = useState<Set<string>>(
    new Set(BRANCHES.map((b) => b.name))
  );
  const [active, setActive] = useState<{ branch: string; item: SkillNode }>({
    branch: BRANCHES[0].name,
    item: BRANCHES[0].items[0],
  });

  const toggle = (n: string) => {
    setOpen((prev) => {
      const next = new Set(prev);
      if (next.has(n)) next.delete(n);
      else next.add(n);
      return next;
    });
  };

  return (
    <section
      id="skills"
      aria-labelledby="skills-title"
      className="relative border-b border-[var(--rule-bright)] py-20 md:py-28"
    >
      <div className="mx-auto max-w-6xl px-4">
        <SectionHeader
          title="tree ~/skills"
          right={`${BRANCHES.length} branches`}
          id="skills-title"
        />
        <div className="mb-6 flex justify-end">
          <button
            type="button"
            onClick={() => {
              if (open.size === BRANCHES.length) setOpen(new Set());
              else setOpen(new Set(BRANCHES.map((b) => b.name)));
            }}
            className="font-mono text-[11px] uppercase tracking-[0.18em] text-[var(--ink-dim)] underline-amber"
          >
            {open.size === BRANCHES.length ? "− collapse all" : "+ expand all"}
          </button>
        </div>

        <div className="grid gap-4 lg:grid-cols-[1.45fr_1fr]">
          {/* Tree column */}
          <TerminalChrome hint="tree">
            <ul className="divide-y divide-[var(--rule)] font-mono text-[13px]">
              {BRANCHES.map((branch) => {
                const isOpen = open.has(branch.name);
                const counts = branch.items.reduce(
                  (acc, it) => {
                    acc[it.level] += 1;
                    return acc;
                  },
                  { daily: 0, proficient: 0, familiar: 0 } as Record<SkillLevel, number>
                );
                return (
                  <li key={branch.name}>
                    <button
                      type="button"
                      onClick={() => toggle(branch.name)}
                      className="group flex w-full items-center gap-2 px-3 py-2.5 text-left transition-colors hover:bg-[var(--bg-hover)] sm:px-5"
                      aria-expanded={isOpen}
                    >
                      <span
                        className={cn(
                          "inline-block w-3 select-none text-[var(--amber)] transition-transform duration-200",
                          isOpen ? "rotate-90" : ""
                        )}
                        aria-hidden
                      >
                        ▸
                      </span>
                      <span className="text-[var(--ink)]">skills/</span>
                      <span className="font-bold text-[var(--amber)]">{branch.name}/</span>
                      <span className="hidden flex-1 truncate text-[12px] text-[var(--ink-muted)] sm:inline">
                        — {branch.description}
                      </span>
                      <BranchBar counts={counts} />
                      <span className="ml-2 text-[10px] uppercase tracking-[0.18em] text-[var(--ink-faint)]">
                        {branch.items.length}
                      </span>
                    </button>
                    <div
                      className="grid overflow-hidden transition-[grid-template-rows] duration-300 ease-out"
                      style={{ gridTemplateRows: isOpen ? "1fr" : "0fr" }}
                    >
                      <ul className="min-h-0 bg-[var(--bg-base)]/40">
                        {branch.items.map((item, i) => {
                          const meta = LEVEL_META[item.level];
                          const isActive =
                            active.branch === branch.name && active.item.name === item.name;
                          return (
                            <li key={item.name}>
                              <button
                                type="button"
                                onMouseEnter={() => setActive({ branch: branch.name, item })}
                                onFocus={() => setActive({ branch: branch.name, item })}
                                className={cn(
                                  "grid w-full items-baseline gap-3 px-3 py-2 text-left transition-colors sm:grid-cols-[1.5rem_1fr_5.5rem] sm:px-12",
                                  isActive
                                    ? "bg-[var(--bg-hover)]"
                                    : "hover:bg-[var(--bg-hover)]/40"
                                )}
                                style={{
                                  transitionDelay: isOpen ? `${i * 20}ms` : "0ms",
                                }}
                              >
                                <span className="hidden text-[var(--ink-faint)] sm:inline">│</span>
                                <div>
                                  <span
                                    className={cn(
                                      "text-[var(--ink)] transition-colors",
                                      isActive && "text-[var(--amber)]"
                                    )}
                                  >
                                    {item.name}
                                  </span>
                                  {item.note && (
                                    <span className="ml-2 text-[11px] text-[var(--ink-muted)]">
                                      // {item.note}
                                    </span>
                                  )}
                                </div>
                                <div className="flex items-center gap-2 sm:justify-end">
                                  <LevelBars level={item.level} />
                                  <span
                                    className="text-[10px] uppercase tracking-[0.18em]"
                                    style={{ color: meta.color }}
                                  >
                                    {meta.label}
                                  </span>
                                </div>
                              </button>
                            </li>
                          );
                        })}
                      </ul>
                    </div>
                  </li>
                );
              })}
            </ul>
          </TerminalChrome>

          {/* Preview pane */}
          <PreviewPane branch={active.branch} item={active.item} />
        </div>

        <p className="mt-4 font-mono text-[11px] text-[var(--ink-faint)]">
          legend: <span className="text-[var(--ok)]">●●●</span> daily ·{" "}
          <span className="text-[var(--amber)]">●●</span> proficient ·{" "}
          <span className="text-[var(--ink-muted)]">●</span> familiar · hover a leaf to preview
        </p>
      </div>
    </section>
  );
};

const LevelBars = ({ level }: { level: SkillLevel }) => {
  const meta = LEVEL_META[level];
  return (
    <span className="flex items-center gap-0.5" aria-hidden>
      {[1, 2, 3].map((n) => (
        <span
          key={n}
          className="h-2 w-1.5 transition-colors"
          style={{
            background: n <= meta.weight ? meta.color : "var(--rule)",
          }}
        />
      ))}
    </span>
  );
};

const BranchBar = ({
  counts,
}: {
  counts: Record<SkillLevel, number>;
}) => {
  const total = counts.daily + counts.proficient + counts.familiar;
  if (total === 0) return null;
  const seg = (n: number, color: string) => (
    <span
      className="h-full transition-all"
      style={{ width: `${(n / total) * 100}%`, background: color }}
    />
  );
  return (
    <span className="ml-auto hidden h-1.5 w-24 overflow-hidden border border-[var(--rule)] sm:flex" aria-hidden>
      {seg(counts.daily, "var(--ok)")}
      {seg(counts.proficient, "var(--amber)")}
      {seg(counts.familiar, "var(--ink-muted)")}
    </span>
  );
};

const PreviewPane = ({
  branch,
  item,
}: {
  branch: string;
  item: SkillNode;
}) => {
  const { ref, inView } = useInView<HTMLDivElement>();
  const meta = LEVEL_META[item.level];
  const preview =
    item.preview ?? [
      `$ man ${item.name.split(" ")[0]}`,
      `→ used in: ${branch}/`,
      `→ level: ${item.level}`,
      item.note ? `// ${item.note}` : "// no extra notes",
    ];

  return (
    <div
      ref={ref}
      className={cn(
        "transition-all duration-500",
        inView ? "translate-y-0 opacity-100" : "translate-y-4 opacity-0"
      )}
    >
      <TerminalChrome hint={`preview/${item.name.split(" ")[0]}`}>
        <div className="flex items-center justify-between border-b border-[var(--rule)] px-3 py-1.5 font-mono text-[10px] uppercase tracking-[0.2em] text-[var(--ink-muted)]">
          <span className="flex items-center gap-2">
            <Terminal className="h-3 w-3 text-[var(--amber)]" aria-hidden />
            <span>{branch}/{item.name.split(" ")[0]}</span>
          </span>
          <span className="flex items-center gap-2">
            <span
              className="h-1.5 w-1.5"
              style={{ background: meta.color }}
              aria-hidden
            />
            <span style={{ color: meta.color }}>{meta.label}</span>
          </span>
        </div>
        <pre
          key={`${branch}-${item.name}`}
          className="m-0 max-h-[260px] overflow-auto p-4 font-mono text-[12px] leading-[1.7] text-[var(--ink-dim)] animate-boot-in"
        >
          {preview.map((line, i) => (
            <div
              key={i}
              className="animate-boot-in"
              style={{ animationDelay: `${i * 60}ms` }}
            >
              {line}
            </div>
          ))}
        </pre>
        {item.note && (
          <div className="border-t border-[var(--rule)] bg-[var(--bg-elevated)] px-3 py-2 font-mono text-[11px] text-[var(--ink-muted)]">
            <span className="text-[var(--ink-faint)]">note:</span> {item.note}
          </div>
        )}
      </TerminalChrome>
    </div>
  );
};
