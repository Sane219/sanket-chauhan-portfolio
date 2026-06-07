import { useState } from "react";
import { cn } from "@/lib/utils";
import { TerminalChrome } from "@/components/TerminalChrome";

interface SkillNode {
  name: string;
  level: "daily" | "proficient" | "familiar";
  note?: string;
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
      { name: "pytorch", level: "proficient" },
      { name: "transformers", level: "proficient" },
      { name: "legal-bert · bart", level: "proficient" },
      { name: "vllm · ollama", level: "proficient" },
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
      { name: "fastapi", level: "proficient" },
      { name: "nestjs", level: "proficient" },
      { name: "next.js 15", level: "proficient" },
    ],
  },
  {
    name: "infra",
    description: "where i spend more weekends than i should",
    items: [
      { name: "kubernetes", level: "proficient" },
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
      { name: "git · gh", level: "daily" },
      { name: "tmux · vim", level: "daily" },
      { name: "obsidian", level: "daily" },
      { name: "playwright", level: "proficient" },
      { name: "tailwind · radix", level: "proficient" },
      { name: "tanstack query", level: "proficient" },
    ],
  },
];

const levelColor: Record<SkillNode["level"], string> = {
  daily: "var(--ok)",
  proficient: "var(--amber)",
  familiar: "var(--ink-muted)",
};

export const Skills = () => {
  const [open, setOpen] = useState<Set<string>>(
    new Set(BRANCHES.map((b) => b.name))
  );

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
        <header className="mb-8 flex items-baseline gap-3">
          <span className="font-mono text-[12px] uppercase tracking-[0.24em] text-[var(--ink-faint)]">
            [04]
          </span>
          <h2
            id="skills-title"
            className="font-display text-[26px] font-bold tracking-[-0.03em] text-[var(--ink)] sm:text-[32px]"
          >
            <span className="text-[var(--amber)]">$</span> tree ~/skills
          </h2>
          <button
            type="button"
            onClick={() => {
              if (open.size === BRANCHES.length) setOpen(new Set());
              else setOpen(new Set(BRANCHES.map((b) => b.name)));
            }}
            className="ml-auto font-mono text-[11px] uppercase tracking-[0.18em] text-[var(--ink-dim)] underline-amber"
          >
            {open.size === BRANCHES.length ? "collapse" : "expand"}
          </button>
        </header>

        <TerminalChrome hint="tree">
          <ul className="divide-y divide-[var(--rule)] font-mono text-[13px]">
            {BRANCHES.map((branch) => {
              const isOpen = open.has(branch.name);
              return (
                <li key={branch.name}>
                  <button
                    type="button"
                    onClick={() => toggle(branch.name)}
                    className="flex w-full items-baseline gap-2 px-3 py-2.5 text-left transition-colors hover:bg-[var(--bg-hover)] sm:px-5"
                    aria-expanded={isOpen}
                  >
                    <span
                      className={cn(
                        "inline-block w-3 select-none text-[var(--amber)] transition-transform",
                        isOpen ? "rotate-90" : ""
                      )}
                      aria-hidden
                    >
                      ▸
                    </span>
                    <span className="text-[var(--ink)]">skills/</span>
                    <span className="font-bold text-[var(--amber)]">{branch.name}/</span>
                    <span className="hidden text-[12px] text-[var(--ink-muted)] sm:inline">
                      — {branch.description}
                    </span>
                    <span className="ml-auto text-[10px] uppercase tracking-[0.18em] text-[var(--ink-faint)]">
                      {branch.items.length} items
                    </span>
                  </button>
                  {isOpen && (
                    <ul className="bg-[var(--bg-base)]/40 pb-2">
                      {branch.items.map((item) => (
                        <li
                          key={item.name}
                          className="grid items-baseline gap-3 px-3 py-1.5 sm:grid-cols-[1.5rem_1fr_5.5rem] sm:px-12"
                        >
                          <span className="hidden text-[var(--ink-faint)] sm:inline">│</span>
                          <div>
                            <span className="text-[var(--ink)]">{item.name}</span>
                            {item.note && (
                              <span className="ml-2 text-[11px] text-[var(--ink-muted)]">
                                // {item.note}
                              </span>
                            )}
                          </div>
                          <div className="flex items-center gap-2 sm:justify-end">
                            <span
                              className="h-1.5 w-1.5"
                              style={{ background: levelColor[item.level] }}
                              aria-hidden
                            />
                            <span
                              className="text-[10px] uppercase tracking-[0.18em]"
                              style={{ color: levelColor[item.level] }}
                            >
                              {item.level}
                            </span>
                          </div>
                        </li>
                      ))}
                    </ul>
                  )}
                </li>
              );
            })}
          </ul>
        </TerminalChrome>

        <p className="mt-4 font-mono text-[11px] text-[var(--ink-faint)]">
          legend: <span className="text-[var(--ok)]">●</span> daily ·{" "}
          <span className="text-[var(--amber)]">●</span> proficient ·{" "}
          <span className="text-[var(--ink-muted)]">●</span> familiar
        </p>
      </div>
    </section>
  );
};
