import { useEffect, useMemo, useRef, useState } from "react";
import { createPortal } from "react-dom";
import {
  ArrowRight,
  FileText,
  Github,
  Linkedin,
  Mail,
  MapPin,
  Search,
  Terminal,
} from "lucide-react";
import { cn } from "@/lib/utils";

interface PaletteItem {
  id: string;
  label: string;
  hint: string;
  icon: React.ComponentType<{ className?: string }>;
  group: "navigate" | "external" | "action";
  action: () => void;
  keywords?: string;
}

const scrollTo = (id: string) => {
  document.getElementById(id)?.scrollIntoView({ behavior: "smooth", block: "start" });
};

const openExternal = (url: string) => () => window.open(url, "_blank", "noopener,noreferrer");

const ITEMS: PaletteItem[] = [
  { id: "nav-hero", label: "go: whoami", hint: "/hero", icon: Terminal, group: "navigate", action: () => scrollTo("hero") },
  { id: "nav-about", label: "go: cat README.md", hint: "/about", icon: Terminal, group: "navigate", action: () => scrollTo("about") },
  { id: "nav-exp", label: "go: git log", hint: "/experience", icon: Terminal, group: "navigate", action: () => scrollTo("experience") },
  { id: "nav-skills", label: "go: tree ~/skills", hint: "/skills", icon: Terminal, group: "navigate", action: () => scrollTo("skills") },
  { id: "nav-proj", label: "go: ls ~/projects", hint: "/portfolio", icon: Terminal, group: "navigate", action: () => scrollTo("portfolio") },
  { id: "nav-contact", label: "go: write me", hint: "/contact", icon: Terminal, group: "navigate", action: () => scrollTo("contact") },
  {
    id: "act-resume",
    label: "cat resume.pdf",
    hint: "open pdf",
    icon: FileText,
    group: "action",
    action: openExternal(`${import.meta.env.BASE_URL}Sanket_Chauhan_Resume.pdf`),
    keywords: "cv download",
  },
  {
    id: "act-email",
    label: "compose mail",
    hint: "mailto:",
    icon: Mail,
    group: "action",
    action: () => {
      window.location.href = "mailto:sanketchauhan0987@gmail.com";
    },
    keywords: "email contact",
  },
  {
    id: "act-copy-email",
    label: "echo email | xclip",
    hint: "copy to clipboard",
    icon: Mail,
    group: "action",
    action: () => {
      void navigator.clipboard?.writeText("sanketchauhan0987@gmail.com");
    },
    keywords: "email copy clipboard",
  },
  {
    id: "ext-github",
    label: "github.com/Sane219",
    hint: "↗ external",
    icon: Github,
    group: "external",
    action: openExternal("https://github.com/Sane219"),
  },
  {
    id: "ext-linkedin",
    label: "linkedin.com/in/sanket-chauhan-2b8511285",
    hint: "↗ external",
    icon: Linkedin,
    group: "external",
    action: openExternal("https://www.linkedin.com/in/sanket-chauhan-2b8511285"),
  },
  {
    id: "ext-leetcode",
    label: "leetcode.com/u/Sanket6766",
    hint: "↗ external",
    icon: MapPin,
    group: "external",
    action: openExternal("https://leetcode.com/u/Sanket6766/"),
  },
];

const groupLabel: Record<PaletteItem["group"], string> = {
  navigate: "navigate",
  action: "actions",
  external: "external",
};

interface Props {
  open: boolean;
  onClose: () => void;
}

/**
 * Spotlight-style command palette. Opens on ⌘K / ctrl+K. Fuzzy
 * keyword filter, arrow-key navigation, enter to execute. Themed
 * to look like the rest of the operator console.
 */
export const CommandPalette = ({ open, onClose }: Props) => {
  const [query, setQuery] = useState("");
  const [active, setActive] = useState(0);
  const inputRef = useRef<HTMLInputElement>(null);

  // Focus the input when the palette opens; reset state on close.
  useEffect(() => {
    if (open) {
      const id = window.setTimeout(() => inputRef.current?.focus(), 30);
      return () => window.clearTimeout(id);
    }
    setQuery("");
    setActive(0);
  }, [open]);

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    if (!q) return ITEMS;
    return ITEMS.filter((it) => {
      const hay = `${it.label} ${it.hint} ${it.keywords ?? ""}`.toLowerCase();
      return q.split(/\s+/).every((part) => hay.includes(part));
    });
  }, [query]);

  useEffect(() => {
    if (active >= filtered.length) setActive(0);
  }, [filtered.length, active]);

  // Keyboard nav
  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        e.preventDefault();
        onClose();
        return;
      }
      if (e.key === "ArrowDown") {
        e.preventDefault();
        setActive((i) => Math.min(filtered.length - 1, i + 1));
      } else if (e.key === "ArrowUp") {
        e.preventDefault();
        setActive((i) => Math.max(0, i - 1));
      } else if (e.key === "Enter") {
        e.preventDefault();
        const item = filtered[active];
        if (item) {
          item.action();
          onClose();
        }
      }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [open, filtered, active, onClose]);

  if (!open || typeof document === "undefined") return null;

  // Group display in render
  const groups: Record<string, PaletteItem[]> = {};
  filtered.forEach((it) => {
    (groups[it.group] = groups[it.group] || []).push(it);
  });
  const groupOrder: PaletteItem["group"][] = ["navigate", "action", "external"];

  let flatIndex = -1;

  return createPortal(
    <div
      role="dialog"
      aria-label="Command palette"
      aria-modal="true"
      className="fixed inset-0 z-[80] flex items-start justify-center px-4 pt-[12vh]"
    >
      {/* Backdrop with subtle scanline veil */}
      <button
        type="button"
        aria-label="Close command palette"
        onClick={onClose}
        className="absolute inset-0 bg-[var(--bg-base)]/80 backdrop-blur-sm animate-in fade-in duration-150"
      />

      {/* Window */}
      <div className="relative w-full max-w-xl border border-[var(--rule-bright)] bg-[var(--bg-panel)] shadow-[0_24px_60px_-30px_rgba(0,0,0,0.9)] animate-in fade-in slide-in-from-top-4 duration-200">
        {/* Title bar */}
        <header className="flex items-center justify-between border-b border-[var(--rule-bright)] bg-[var(--bg-elevated)] px-3 py-1.5 font-mono text-[11px] uppercase tracking-[0.18em] text-[var(--ink-muted)]">
          <span className="flex items-center gap-2">
            <Terminal className="h-3 w-3 text-[var(--amber)]" aria-hidden />
            <span className="text-[var(--ink)]">sanket@chauhan</span>
            <span className="text-[var(--ink-faint)]">~ palette</span>
          </span>
          <kbd className="border border-[var(--rule)] bg-[var(--bg-base)] px-1.5 py-0.5 text-[10px] text-[var(--ink-faint)]">
            esc
          </kbd>
        </header>

        {/* Query input */}
        <label className="flex items-center gap-2 border-b border-[var(--rule)] px-3 py-2.5">
          <Search className="h-3.5 w-3.5 text-[var(--amber)]" aria-hidden />
          <span className="select-none font-mono text-[12px] text-[var(--ink-faint)]">{`>`}</span>
          <input
            ref={inputRef}
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="type a command, or press ↑↓ to browse"
            className="flex-1 bg-transparent font-mono text-[14px] text-[var(--ink)] outline-none placeholder:text-[var(--ink-faint)]"
            aria-label="Filter commands"
          />
          <span className="font-mono text-[10px] uppercase tracking-[0.18em] text-[var(--ink-faint)]">
            {filtered.length} match
          </span>
        </label>

        {/* Results */}
        <div className="max-h-[50vh] overflow-y-auto">
          {filtered.length === 0 ? (
            <p className="px-3 py-6 text-center font-mono text-[12px] text-[var(--ink-muted)]">
              command not found: <span className="text-[var(--alert)]">{query}</span>
            </p>
          ) : (
            groupOrder.map((g) => {
              const items = groups[g];
              if (!items?.length) return null;
              return (
                <div key={g} className="border-b border-[var(--rule)] last:border-b-0">
                  <p className="px-3 pb-1 pt-2 font-mono text-[10px] uppercase tracking-[0.22em] text-[var(--ink-faint)]">
                    {groupLabel[g]}
                  </p>
                  <ul role="listbox" aria-label={groupLabel[g]}>
                    {items.map((it) => {
                      flatIndex += 1;
                      const isActive = flatIndex === active;
                      const Icon = it.icon;
                      return (
                        <li key={it.id}>
                          <button
                            type="button"
                            role="option"
                            aria-selected={isActive}
                            onMouseEnter={() => setActive(flatIndex)}
                            onClick={() => {
                              it.action();
                              onClose();
                            }}
                            className={cn(
                              "flex w-full items-center gap-3 px-3 py-2 text-left font-mono text-[13px] transition-colors",
                              isActive
                                ? "bg-[var(--bg-hover)] text-[var(--amber)]"
                                : "text-[var(--ink-dim)] hover:bg-[var(--bg-hover)]/60"
                            )}
                          >
                            <Icon className="h-3.5 w-3.5 flex-shrink-0" aria-hidden />
                            <span className="truncate">{it.label}</span>
                            <span className="ml-auto flex items-center gap-2 text-[10px] uppercase tracking-[0.18em] text-[var(--ink-faint)]">
                              <span>{it.hint}</span>
                              {isActive && (
                                <ArrowRight
                                  className="h-3 w-3 text-[var(--amber)]"
                                  aria-hidden
                                />
                              )}
                            </span>
                          </button>
                        </li>
                      );
                    })}
                  </ul>
                </div>
              );
            })
          )}
        </div>

        {/* Footer hints */}
        <footer className="flex flex-wrap items-center gap-3 border-t border-[var(--rule-bright)] bg-[var(--bg-elevated)] px-3 py-1.5 font-mono text-[10px] uppercase tracking-[0.18em] text-[var(--ink-faint)]">
          <span className="flex items-center gap-1">
            <Key>↑</Key>
            <Key>↓</Key>
            move
          </span>
          <span className="flex items-center gap-1">
            <Key>↵</Key>
            run
          </span>
          <span className="flex items-center gap-1">
            <Key>esc</Key>
            close
          </span>
          <span className="ml-auto text-[var(--ink-dim)]">
            <span className="text-[var(--ok)]">●</span> shell ready
          </span>
        </footer>
      </div>
    </div>,
    document.body
  );
};

const Key = ({ children }: { children: React.ReactNode }) => (
  <kbd className="border border-[var(--rule)] bg-[var(--bg-base)] px-1.5 py-0.5 text-[10px] text-[var(--ink-dim)]">
    {children}
  </kbd>
);

/**
 * Provider that wires up the global ⌘K / ctrl+K shortcut. Renders
 * the palette and exposes nothing else — components don't need to
 * import open/close.
 */
export const CommandPaletteRoot = () => {
  const [open, setOpen] = useState(false);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      const mod = e.metaKey || e.ctrlKey;
      if (mod && (e.key === "k" || e.key === "K")) {
        e.preventDefault();
        setOpen((v) => !v);
      } else if (e.key === "/" && !mod && !["INPUT", "TEXTAREA"].includes((e.target as HTMLElement)?.tagName)) {
        e.preventDefault();
        setOpen(true);
      }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, []);

  return <CommandPalette open={open} onClose={() => setOpen(false)} />;
};
