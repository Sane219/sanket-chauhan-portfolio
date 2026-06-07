import { cn } from "@/lib/utils";

type SectionHeaderProps = {
  title: string;
  right?: React.ReactNode;
  id?: string;
  className?: string;
};

/**
 * Brutalist section heading — single source of truth.
 *
 * Deliberately NO eyebrow / kicker: the section title alone (a $ command)
 * carries the section's identity. The skill rule `max 1 eyebrow per 3
 * sections` is enforced by *omission* — adding one here is a flag.
 */
export const SectionHeader = ({
  title,
  right,
  id,
  className,
}: SectionHeaderProps) => (
  <header className={cn("mb-10", className)}>
    <div className="flex items-end justify-between gap-3">
      <h2
        id={id}
        className="macro text-[clamp(2rem,5vw,3.75rem)] text-[var(--ink)]"
      >
        <span className="text-[var(--amber)]">$</span> {title}
      </h2>
      {right && (
        <span className="industrial-marker hidden shrink-0 text-[var(--ink-faint)] sm:inline">
          {right}
        </span>
      )}
    </div>
  </header>
);
