import { ExternalLink, Github } from "lucide-react";
import { TerminalChrome } from "@/components/TerminalChrome";
import { projects, type Project, type ProjectStatus } from "@/lib/projects";
import { cn } from "@/lib/utils";

const statusMap: Record<ProjectStatus, { label: string; color: string }> = {
  shipping: { label: "shipping", color: "var(--ok)" },
  building: { label: "building", color: "var(--amber)" },
  archived: { label: "archived", color: "var(--ink-faint)" },
};

export const Portfolio = () => {
  const featured = projects.find((p) => p.featured) ?? projects[0];
  const rest = projects.filter((p) => p.slug !== featured.slug);

  return (
    <section
      id="portfolio"
      aria-labelledby="portfolio-title"
      className="relative border-b border-[var(--rule-bright)] py-20 md:py-28"
    >
      <div className="mx-auto max-w-6xl px-4">
        <header className="mb-8 flex items-baseline gap-3">
          <span className="font-mono text-[12px] uppercase tracking-[0.24em] text-[var(--ink-faint)]">
            [05]
          </span>
          <h2
            id="portfolio-title"
            className="font-display text-[26px] font-bold tracking-[-0.03em] text-[var(--ink)] sm:text-[32px]"
          >
            <span className="text-[var(--amber)]">$</span> ls -la ~/projects
          </h2>
          <span className="ml-auto font-mono text-[11px] uppercase tracking-[0.18em] text-[var(--ink-faint)]">
            {projects.length} entries
          </span>
        </header>

        {/* Featured row */}
        <FeaturedCard project={featured} />

        {/* Rest of the grid */}
        <ul className="mt-6 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {rest.map((p) => (
            <li key={p.slug}>
              <Card project={p} />
            </li>
          ))}
        </ul>
      </div>
    </section>
  );
};

const FeaturedCard = ({ project }: { project: Project }) => {
  const status = statusMap[project.status];
  return (
    <article className="group relative grid grid-cols-1 gap-0 border border-[var(--rule-bright)] bg-[var(--bg-panel)] lg:grid-cols-[1.4fr_1fr]">
      {/* Meta column */}
      <header className="flex items-center justify-between border-b border-[var(--rule-bright)] bg-[var(--bg-elevated)] px-4 py-2 font-mono text-[11px] uppercase tracking-[0.18em] lg:border-b-0 lg:border-r">
        <div className="flex items-center gap-2 text-[var(--ink-muted)]">
          <span className="text-[var(--amber)]">★ featured</span>
        </div>
        <div className="flex items-center gap-3 text-[var(--ink-faint)]">
          <span>{project.dateDisplay}</span>
          <span className="text-[var(--ink-faint)]">·</span>
          <span style={{ color: status.color }}>● {status.label}</span>
        </div>
      </header>
      <div className="hidden items-center justify-end gap-3 border-b border-[var(--rule-bright)] bg-[var(--bg-elevated)] px-4 py-2 font-mono text-[11px] uppercase tracking-[0.18em] lg:flex">
        <span className="text-[var(--ink-faint)]">{project.hash}</span>
        <a
          href={project.repo}
          target="_blank"
          rel="noreferrer"
          className="text-[var(--ink-dim)] hover:text-[var(--amber)]"
        >
          <Github className="h-3.5 w-3.5" />
          <span className="sr-only">View on GitHub</span>
        </a>
      </div>

      {/* Body */}
      <div className="flex flex-col justify-between p-5 sm:p-6">
        <div>
          <h3 className="font-mono text-[20px] font-bold leading-tight text-[var(--ink)] sm:text-[22px]">
            {project.title}
            <span className="ml-1 inline-block h-[0.85em] w-[0.08em] translate-y-[0.1em] bg-[var(--amber)] align-baseline opacity-0 transition-opacity group-hover:opacity-100" />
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
            <span key={s} className="tag">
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
            git clone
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
          <span className="ml-auto text-[var(--ink-faint)]">{project.language.name}</span>
        </footer>
      </div>
    </article>
  );
};

const Card = ({ project }: { project: Project }) => {
  const status = statusMap[project.status];
  return (
    <a
      href={project.repo}
      target="_blank"
      rel="noreferrer"
      className="group block h-full border border-[var(--rule)] bg-[var(--bg-panel)] transition-colors hover:border-[var(--amber)]"
    >
      <TerminalChrome hint={project.title} className="border-0">
        <div className="px-3 pt-3">
          <h3 className="font-mono text-[14px] font-bold text-[var(--ink)]">
            {project.title}
          </h3>
          <p className="mt-1 font-mono text-[11px] uppercase tracking-[0.08em] text-[var(--ink-dim)]">
            {project.tagline}
          </p>
        </div>
        <p
          className={cn(
            "px-3 py-3 font-mono text-[12px] leading-[1.6] text-[var(--ink-dim)]"
          )}
        >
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
        <footer className="flex items-center justify-between border-t border-[var(--rule)] px-3 py-1.5 font-mono text-[10px] uppercase tracking-[0.18em]">
          <span className="flex items-center gap-2">
            <span style={{ color: status.color }}>●</span>
            <span className="text-[var(--ink-muted)]">{status.label}</span>
          </span>
          <span className="text-[var(--ink-faint)]">{project.dateDisplay}</span>
        </footer>
      </TerminalChrome>
    </a>
  );
};
