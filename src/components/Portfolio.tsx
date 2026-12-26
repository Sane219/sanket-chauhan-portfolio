import { useMemo, useState } from "react";
import { ExternalLink, Github, Star } from "lucide-react";
import { SectionHeader } from "@/components/SectionHeader";
import { TerminalChrome } from "@/components/TerminalChrome";
import { projects, type Project, type ProjectStatus } from "@/lib/projects";
import { useInView } from "@/hooks/use-in-view";
import { cn } from "@/lib/utils";

const statusMap: Record<ProjectStatus, { label: string; color: string; pulse: boolean }> = {
  live: { label: "live", color: "var(--ok)", pulse: true },
  building: { label: "building", color: "var(--amber)", pulse: true },
  source: { label: "source", color: "var(--ink-faint)", pulse: false },
};

const FILTERS: { id: ProjectStatus | "all"; label: string }[] = [
  { id: "all", label: "all" },
  { id: "live", label: "live" },
  { id: "building", label: "building" },
  { id: "source", label: "source" },
];

export const Portfolio = () => {
  const [filter, setFilter] = useState<ProjectStatus | "all">("all");
  const featured = useMemo(() => projects.find((p) => p.featured) ?? projects[0], []);
  const rest = useMemo(() => projects.filter((p) => p.slug !== featured.slug), [featured]);
  const visibleRest = useMemo(
    () => (filter === "all" ? rest : rest.filter((p) => p.status === filter)),
    [filter, rest]
  );

  return (
    <section
      id="portfolio"
      aria-labelledby="portfolio-title"
      className="relative border-b border-[var(--rule-bright)] py-20 md:py-28"
    >
      <div className="mx-auto max-w-6xl px-4">
        <SectionHeader
          title="ls -la ~/projects"
          right={`${projects.length} entries`}
          id="portfolio-title"
        />

        {/* Featured row */}
        <FeaturedCard project={featured} />

        {/* Filter chips */}
        <div
          className="mt-8 flex flex-wrap items-center gap-2 border-b border-[var(--rule)] pb-3 font-mono text-[11px] uppercase tracking-[0.18em]"
          role="tablist"
          aria-label="Filter projects by status"
        >
          <span className="text-[var(--ink-faint)]">
            <span className="text-[var(--amber)]">$</span> grep --status=
          </span>
          {FILTERS.map((f) => (
            <button
              key={f.id}
              type="button"
              role="tab"
              aria-selected={filter === f.id}
              onClick={() => setFilter(f.id)}
              className={cn(
                "border px-2 py-1 transition-colors",
                filter === f.id
                  ? "border-[var(--amber)] bg-[var(--amber)] text-[var(--bg-base)]"
                  : "border-[var(--rule)] text-[var(--ink-dim)] hover:border-[var(--amber)] hover:text-[var(--amber)]"
              )}
            >
              {f.label}
            </button>
          ))}
          <span className="ml-auto text-[var(--ink-faint)] tabular-nums">
            {visibleRest.length} match
          </span>
        </div>

        {/* Rest of the grid */}
        <ul className="mt-6 grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {visibleRest.map((p, i) => (
            <RevealCard key={p.slug} project={p} index={i} />
          ))}
        </ul>
        {visibleRest.length === 0 && (
          <p className="mt-10 border border-dashed border-[var(--rule)] bg-[var(--bg-panel)] py-10 text-center font-mono text-[12px] text-[var(--ink-muted)]">
            no projects match: <span className="text-[var(--alert)]">{filter}</span>.
            try <span className="text-[var(--amber)]">all</span>.
          </p>
        )}
      </div>
    </section>
  );
};

const FeaturedCard = ({ project }: { project: Project }) => {
  const status = statusMap[project.status];
  return (
    <article className="group relative grid grid-cols-1 gap-0 overflow-hidden border border-[var(--rule-bright)] bg-[var(--bg-panel)] transition-all duration-300 hover:border-[var(--amber)] hover:shadow-[0_28px_60px_-30px_var(--amber-glow)] lg:grid-cols-[1.4fr_1fr]">
      {/* Sweep highlight on hover */}
      <span
        aria-hidden
        className="pointer-events-none absolute inset-y-0 left-[-25%] z-10 w-[20%] -skew-x-12 bg-gradient-to-r from-transparent via-[var(--amber-glow)] to-transparent opacity-0 transition-all duration-700 group-hover:left-[120%] group-hover:opacity-60"
      />

      {/* Meta column */}
      <header className="relative z-10 flex items-center justify-between border-b border-[var(--rule-bright)] bg-[var(--bg-elevated)] px-4 py-2 font-mono text-[11px] uppercase tracking-[0.18em] lg:border-b-0 lg:border-r">
        <div className="flex items-center gap-2 text-[var(--ink-muted)]">
          <Star className="h-3 w-3 fill-[var(--amber)] text-[var(--amber)]" aria-hidden />
          <span className="text-[var(--amber)]">featured</span>
        </div>
        <div className="flex items-center gap-3 text-[var(--ink-faint)]">
          <span>{project.dateDisplay}</span>
          <span>·</span>
          <span style={{ color: status.color }} className="flex items-center gap-1">
            <span
              className={cn(
                "h-1.5 w-1.5",
                status.pulse && "animate-glow-pulse"
              )}
              style={{ background: status.color }}
            />
            {status.label}
          </span>
        </div>
      </header>
      <div className="relative z-10 hidden items-center justify-end gap-3 border-b border-[var(--rule-bright)] bg-[var(--bg-elevated)] px-4 py-2 font-mono text-[11px] uppercase tracking-[0.18em] lg:flex">
        <span className="text-[var(--ink-faint)]">{project.hash}</span>
        <a
          href={project.repo}
          target="_blank"
          rel="noreferrer"
          className="text-[var(--ink-dim)] transition-colors hover:text-[var(--amber)]"
        >
          <Github className="h-3.5 w-3.5" />
          <span className="sr-only">View on GitHub</span>
        </a>
      </div>

      {/* Body */}
      <div className="relative z-10 flex flex-col justify-between p-5 sm:p-6">
        <div>
          <p className="mb-3 font-mono text-[11px] uppercase tracking-[0.2em] text-[var(--ink-faint)]">
            <span className="text-[var(--amber)]">$</span> ./run
          </p>
          <h3 className="font-mono text-[20px] font-bold leading-tight text-[var(--ink)] sm:text-[26px]">
            {project.title}
            <span className="ml-1 inline-block h-[0.85em] w-[0.08em] translate-y-[0.1em] animate-cursor-blink bg-[var(--amber)] align-baseline opacity-0 transition-opacity group-hover:opacity-100" />
          </h3>
          <p className="mt-2 font-mono text-[13px] uppercase tracking-[0.08em] text-[var(--ink-dim)]">
            {project.tagline}
          </p>
          <p className="mt-4 text-[14px] leading-[1.7] text-[var(--ink-dim)]">
            {project.description}
          </p>
        </div>
        <div className="mt-5 flex flex-wrap items-center gap-2">
          {project.stack.map((s) => (
            <span key={s} className="tag transition-colors group-hover:border-[var(--amber-dim)]">
              {s}
            </span>
          ))}
        </div>
        <footer className="mt-5 flex items-center gap-4 border-t border-[var(--rule)] pt-3 font-mono text-[11px] uppercase tracking-[0.18em]">
          <a
            href={project.repo}
            target="_blank"
            rel="noreferrer"
            className="inline-flex items-center gap-1.5 text-[var(--amber)] underline-amber"
          >
            <Github className="h-3 w-3" />
            source
          </a>
          {project.live && (
            <a
              href={project.live}
              target="_blank"
              rel="noreferrer"
              className="inline-flex items-center gap-1.5 text-[var(--ink-dim)] underline-amber"
            >
              <ExternalLink className="h-3 w-3" />
              open demo
            </a>
          )}
          <span className="ml-auto text-[var(--ink-faint)]">{project.language}</span>
        </footer>
      </div>
    </article>
  );
};

const RevealCard = ({ project, index }: { project: Project; index: number }) => {
  const { ref, inView } = useInView<HTMLLIElement>();
  return (
    <li
      ref={ref}
      className={cn(
        "transition-all duration-500",
        inView ? "translate-y-0 opacity-100" : "translate-y-4 opacity-0"
      )}
      style={{ transitionDelay: inView ? `${index * 60}ms` : "0ms" }}
    >
      <Card project={project} />
    </li>
  );
};

const Card = ({ project }: { project: Project }) => {
  const status = statusMap[project.status];
  return (
    <div className="card-hover-glow group relative h-full border border-[var(--rule)] bg-[var(--bg-panel)]">
      <TerminalChrome hint={project.title} className="h-full border-0">
        <div className="px-3 pt-3">
          <h3 className="font-mono text-[14px] font-bold text-[var(--ink)] transition-colors group-hover:text-[var(--amber)]">
            {/* Stretched link: the whole card opens the repo */}
            <a
              href={project.repo}
              target="_blank"
              rel="noreferrer"
              className="after:absolute after:inset-0"
            >
              {project.title}
            </a>
          </h3>
          <p className="mt-1 font-mono text-[11px] uppercase tracking-[0.08em] text-[var(--ink-dim)]">
            {project.tagline}
          </p>
        </div>
        <p className="px-3 py-3 font-mono text-[12px] leading-[1.6] text-[var(--ink-dim)]">
          {project.description}
        </p>
        <div className="flex flex-wrap items-center gap-1.5 px-3 pb-3">
          {project.stack.slice(0, 3).map((s) => (
            <span key={s} className="tag">
              {s}
            </span>
          ))}
          {project.stack.length > 3 && (
            <span className="text-[10px] uppercase tracking-[0.18em] text-[var(--ink-faint)]">
              +{project.stack.length - 3}
            </span>
          )}
        </div>
        {/* On-hover: simulated terminal preview */}
        <div className="grid grid-rows-[0fr] overflow-hidden border-t border-[var(--rule)] transition-[grid-template-rows] duration-300 group-hover:grid-rows-[1fr]">
          <pre className="m-0 min-h-0 bg-[var(--bg-base)]/60 px-3 group-hover:py-2 font-mono text-[11px] leading-[1.55] text-[var(--ink-muted)]">
            <span className="text-[var(--amber)]">$</span> git log --oneline -1{"\n"}
            <span className="text-[var(--amber)]">{project.hash}</span>{" "}
            <span className="text-[var(--ink)]">{project.tagline.toLowerCase()}</span>
            {"\n"}
            <span className="text-[var(--ink-faint)]">→ language: {project.language}</span>
          </pre>
        </div>
        <footer className="flex items-center justify-between border-t border-[var(--rule)] px-3 py-1.5 font-mono text-[10px] uppercase tracking-[0.18em]">
          <span className="flex items-center gap-2">
            <span
              className={cn("h-1.5 w-1.5", status.pulse && "animate-glow-pulse")}
              style={{ background: status.color }}
            />
            <span className="text-[var(--ink-muted)]">{status.label}</span>
          </span>
          {project.live && (
            <a
              href={project.live}
              target="_blank"
              rel="noreferrer"
              aria-label={`Open ${project.title} demo`}
              className="relative z-10 inline-flex items-center gap-1.5 text-[var(--amber)] underline-amber"
            >
              <ExternalLink className="h-3 w-3" />
              open demo
            </a>
          )}
          <span className="text-[var(--ink-faint)]">{project.dateDisplay}</span>
        </footer>
      </TerminalChrome>
    </div>
  );
};
