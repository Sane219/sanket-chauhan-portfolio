import { Terminal, Minus, Square, X } from "lucide-react";
import { cn } from "@/lib/utils";

interface TerminalChromeProps {
  /** Right-side controls rendered inside the chrome bar. */
  actions?: React.ReactNode;
  /** Optional command shown on the right of the bar e.g. `cat README.md`. */
  hint?: string;
  className?: string;
  children: React.ReactNode;
}

/**
 * A flat window-chrome wrapper. Sharp 90° corners, three square
 * buttons (visual only), and a thin amber rule beneath. Inspired
 * by the title bar of an IBM 3270 terminal — not a Mac window.
 */
export const TerminalChrome = ({ actions, hint, className, children }: TerminalChromeProps) => {
  return (
    <div
      className={cn(
        "relative border border-[var(--rule-bright)] bg-[var(--bg-panel)]",
        className
      )}
    >
      {/* Title bar */}
      <header className="flex items-center justify-between border-b border-[var(--rule-bright)] bg-[var(--bg-elevated)] px-3 py-1.5">
        <div className="flex items-center gap-2 text-[11px] uppercase tracking-[0.18em] text-[var(--ink-dim)]">
          <span className="flex items-center gap-1">
            <Minus aria-hidden className="h-3 w-3 text-[var(--ink-faint)]" />
            <Square aria-hidden className="h-3 w-3 text-[var(--ink-faint)]" />
            <X aria-hidden className="h-3 w-3 text-[var(--ink-faint)]" />
          </span>
          <Terminal aria-hidden className="h-3 w-3 text-[var(--amber)]" />
          <span className="text-[var(--ink)]">sanket@chauhan</span>
          <span className="text-[var(--ink-faint)]">~</span>
          {hint && <span className="text-[var(--amber-dim)]">{hint}</span>}
        </div>
        <div className="flex items-center gap-3 text-[11px] uppercase tracking-[0.18em] text-[var(--ink-faint)]">
          {actions}
        </div>
      </header>
      {children}
    </div>
  );
};
