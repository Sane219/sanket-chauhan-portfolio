import { useEffect, useRef, useState, type FormEvent } from "react";
import { Send, Github, Linkedin, Mail, MapPin, Check, Radio } from "lucide-react";
import { useToast } from "@/hooks/use-toast";
import { SectionHeader } from "@/components/SectionHeader";
import { TerminalChrome } from "@/components/TerminalChrome";
import { cn } from "@/lib/utils";

const SERVICE = import.meta.env.VITE_EMAILJS_SERVICE_ID as string | undefined;
const TEMPLATE = import.meta.env.VITE_EMAILJS_TEMPLATE_ID as string | undefined;
const PUBLIC_KEY = import.meta.env.VITE_EMAILJS_PUBLIC_KEY as string | undefined;

const emailConfigured = Boolean(SERVICE && TEMPLATE && PUBLIC_KEY);

interface FormState {
  name: string;
  email: string;
  message: string;
}

type TransmitPhase =
  | { kind: "idle" }
  | { kind: "active"; step: number }
  | { kind: "done" }
  | { kind: "error"; message: string };

const TRANSMIT_STEPS = [
  "encrypting payload …",
  "negotiating tls handshake …",
  "writing to outbound queue …",
  "awaiting recipient ack …",
] as const;

export const Contact = () => {
  const { toast } = useToast();
  const [form, setForm] = useState<FormState>({ name: "", email: "", message: "" });
  const [phase, setPhase] = useState<TransmitPhase>({ kind: "idle" });
  const formRef = useRef<HTMLFormElement>(null);

  const update = <K extends keyof FormState>(key: K, value: FormState[K]) => {
    setForm((f) => ({ ...f, [key]: value }));
  };

  useEffect(() => {
    if (phase.kind !== "active") return;
    if (phase.step >= TRANSMIT_STEPS.length) return;
    const id = setTimeout(() => {
      setPhase({ kind: "active", step: phase.step + 1 });
    }, 380);
    return () => clearTimeout(id);
  }, [phase]);

  const submit = async (e: FormEvent) => {
    e.preventDefault();
    if (!form.name || !form.email || !form.message) {
      toast({
        title: "missing fields",
        description: "all prompts require input",
        variant: "destructive",
      });
      return;
    }
    if (!emailConfigured) {
      // No real backend — run the visual sequence anyway so the
      // page still shows what success looks like.
      setPhase({ kind: "active", step: 0 });
      await new Promise((r) => setTimeout(r, TRANSMIT_STEPS.length * 380 + 200));
      setPhase({ kind: "error", message: "no env config — set VITE_EMAILJS_* to enable sending" });
      toast({
        title: "email service not configured",
        description: "add VITE_EMAILJS_* env vars to enable sending",
        variant: "destructive",
      });
      return;
    }
    setPhase({ kind: "active", step: 0 });
    try {
      const emailjs = (await import("@emailjs/browser")).default;
      await Promise.all([
        emailjs.send(
          SERVICE!,
          TEMPLATE!,
          {
            from_name: form.name,
            from_email: form.email,
            message: form.message,
          },
          { publicKey: PUBLIC_KEY! }
        ),
        // Hold for at least the full visual sequence so users see
        // the steps even if the backend resolves quickly.
        new Promise((r) => setTimeout(r, TRANSMIT_STEPS.length * 380 + 200)),
      ]);
      setPhase({ kind: "done" });
      toast({ title: "transmission sent", description: "i'll get back within 48h" });
      setForm({ name: "", email: "", message: "" });
      setTimeout(() => setPhase({ kind: "idle" }), 3200);
    } catch (err) {
      const message = err instanceof Error ? err.message : "unknown error";
      setPhase({ kind: "error", message });
      toast({
        title: "transmission failed",
        description: message,
        variant: "destructive",
      });
    }
  };

  const sending = phase.kind === "active";
  const done = phase.kind === "done";

  return (
    <section
      id="contact"
      aria-labelledby="contact-title"
      className="relative border-b border-[var(--rule-bright)] py-20 md:py-28"
    >
      <div className="mx-auto max-w-6xl px-4">
        <SectionHeader
          title="write me"
          right="tx secure · tls 1.3"
          id="contact-title"
        />

        <div className="grid gap-6 lg:grid-cols-[1.6fr_1fr]">
          <TerminalChrome hint="contact.form">
            <form ref={formRef} onSubmit={submit} className="flex flex-col gap-4 p-5 sm:p-6">
              <Field
                id="name"
                label="name"
                type="text"
                value={form.name}
                onChange={(v) => update("name", v)}
                placeholder="jane q. hiring"
                autoComplete="name"
                disabled={sending}
              />
              <Field
                id="email"
                label="email"
                type="email"
                value={form.email}
                onChange={(v) => update("email", v)}
                placeholder="jane@example.com"
                autoComplete="email"
                disabled={sending}
              />
              <TextArea
                id="message"
                label="message"
                value={form.message}
                onChange={(v) => update("message", v)}
                placeholder="tell me about the role, the team, the work"
                disabled={sending}
              />

              {/* Transmission progress — replaces the static status row */}
              <TransmissionPanel phase={phase} />

              <div className="flex flex-wrap items-center justify-between gap-3 border-t border-[var(--rule)] pt-4 font-mono text-[11px]">
                <span className="text-[var(--ink-faint)]">
                  <span className="text-[var(--ink-muted)]">tx-state:</span>{" "}
                  <span
                    className={cn(
                      done
                        ? "text-[var(--ok)]"
                        : sending
                          ? "text-[var(--amber)]"
                          : emailConfigured
                            ? "text-[var(--ok)]"
                            : "text-[var(--alert)]"
                    )}
                  >
                    {done
                      ? "delivered"
                      : sending
                        ? "transmitting"
                        : emailConfigured
                          ? "transmitter ready"
                          : "no env config (visual only)"}
                  </span>
                </span>
                <button
                  type="submit"
                  disabled={sending || done}
                  className={cn(
                    "group inline-flex items-center gap-2 border px-4 py-2 font-mono text-[12px] uppercase tracking-[0.12em] transition-all duration-200 disabled:cursor-not-allowed",
                    done
                      ? "border-[var(--ok)] bg-[var(--ok)] text-[var(--bg-base)]"
                      : "border-[var(--amber)] bg-[var(--amber)] text-[var(--bg-base)] hover:bg-transparent hover:text-[var(--amber)] hover:shadow-[0_0_24px_-6px_var(--amber-glow)] disabled:opacity-50"
                  )}
                >
                  {sending ? (
                    <>
                      <span className="inline-block h-3 w-3 animate-spin border-2 border-[var(--bg-base)] border-t-transparent" />
                      <span>transmitting…</span>
                    </>
                  ) : done ? (
                    <>
                      <Check className="h-3 w-3" />
                      <span>delivered</span>
                    </>
                  ) : (
                    <>
                      <span>[ execute ]</span>
                      <Send className="h-3 w-3 transition-transform group-hover:translate-x-0.5" />
                    </>
                  )}
                </button>
              </div>
            </form>
          </TerminalChrome>

          <aside className="flex flex-col gap-4">
            <TerminalChrome hint="links">
              <ul className="divide-y divide-[var(--rule)] font-mono text-[12px]">
                <ContactRow
                  icon={Mail}
                  href="mailto:sanketchauhan0987@gmail.com"
                  label="sanketchauhan0987@gmail.com"
                  copyable
                />
                <ContactRow
                  icon={Github}
                  href="https://github.com/Sane219"
                  label="github.com/Sane219"
                  external
                />
                <ContactRow
                  icon={Linkedin}
                  href="https://linkedin.com/in/sanket-chauhan-2b8511285"
                  label="linkedin.com/sanketchauhan"
                  external
                />
                <li className="flex items-center gap-3 px-3 py-2.5 text-[var(--ink-dim)]">
                  <MapPin className="h-3.5 w-3.5" />
                  <span>new delhi, in · utc+5:30</span>
                </li>
              </ul>
            </TerminalChrome>

            <TerminalChrome hint="availability">
              <div className="border-b border-[var(--rule)] bg-[var(--bg-elevated)] px-3 py-1.5 font-mono text-[10px] uppercase tracking-[0.2em] text-[var(--ink-muted)]">
                <span className="flex items-center gap-2">
                  <Radio className="h-3 w-3 animate-glow-pulse text-[var(--ok)]" aria-hidden />
                  <span>uplink stable</span>
                </span>
              </div>
              <div className="p-3 font-mono text-[12px] leading-[1.8] text-[var(--ink-dim)]">
                <p>
                  <span className="text-[var(--ink-faint)]">→</span> open to{" "}
                  <span className="text-[var(--ink)]">summer 2026 swe / ml</span> internships and
                  full-time conversations.
                </p>
                <p className="mt-2">
                  <span className="text-[var(--ink-faint)]">→</span> typical response time:{" "}
                  <span className="text-[var(--amber)]">~ 24h</span>
                </p>
                <p className="mt-2">
                  <span className="text-[var(--ink-faint)]">→</span> best channel:{" "}
                  <span className="text-[var(--ink)]">email</span>
                </p>
              </div>
            </TerminalChrome>
          </aside>
        </div>
      </div>
    </section>
  );
};

const TransmissionPanel = ({ phase }: { phase: TransmitPhase }) => {
  if (phase.kind === "idle") return null;
  return (
    <div className="border border-[var(--rule)] bg-[var(--bg-base)]/60 p-3 font-mono text-[12px]">
      <header className="mb-2 flex items-center justify-between font-mono text-[10px] uppercase tracking-[0.2em] text-[var(--ink-muted)]">
        <span className="flex items-center gap-2">
          <Radio
            className={cn(
              "h-3 w-3",
              phase.kind === "done"
                ? "text-[var(--ok)]"
                : phase.kind === "error"
                  ? "text-[var(--alert)]"
                  : "animate-glow-pulse text-[var(--amber)]"
            )}
            aria-hidden
          />
          <span>tx.log</span>
        </span>
        <span>
          {phase.kind === "active"
            ? `${Math.min(phase.step + 1, TRANSMIT_STEPS.length)}/${TRANSMIT_STEPS.length}`
            : phase.kind === "done"
              ? "complete"
              : "halted"}
        </span>
      </header>
      <ul className="space-y-1">
        {TRANSMIT_STEPS.map((step, i) => {
          const reached =
            phase.kind === "active"
              ? i < phase.step
              : phase.kind === "done" || phase.kind === "error";
          const active = phase.kind === "active" && i === phase.step;
          return (
            <li
              key={step}
              className={cn(
                "flex items-center gap-2 transition-colors duration-200",
                reached
                  ? "text-[var(--ink)]"
                  : active
                    ? "text-[var(--amber)]"
                    : "text-[var(--ink-faint)]"
              )}
            >
              <span className="w-4 text-center">
                {reached ? (
                  <span className="text-[var(--ok)]">✓</span>
                ) : active ? (
                  <span className="inline-block h-2 w-2 animate-glow-pulse bg-[var(--amber)]" />
                ) : (
                  <span className="text-[var(--ink-faint)]">·</span>
                )}
              </span>
              <span>{step}</span>
              {active && (
                <span className="ml-auto inline-block h-3 w-1.5 animate-cursor-blink bg-[var(--amber)]" />
              )}
            </li>
          );
        })}
      </ul>
      {phase.kind === "done" && (
        <p className="mt-2 border-t border-[var(--rule)] pt-2 text-[var(--ok)]">
          ✓ message landed in inbox — sanket@chauhan
        </p>
      )}
      {phase.kind === "error" && (
        <p className="mt-2 border-t border-[var(--rule)] pt-2 text-[var(--alert)]">
          ✗ {phase.message}
        </p>
      )}
    </div>
  );
};

const ContactRow = ({
  icon: Icon,
  href,
  label,
  external,
  copyable,
}: {
  icon: React.ComponentType<{ className?: string }>;
  href: string;
  label: string;
  external?: boolean;
  copyable?: boolean;
}) => {
  const [copied, setCopied] = useState(false);
  const copy = (e: React.MouseEvent) => {
    if (!copyable) return;
    const text = href.replace(/^mailto:/, "");
    if (e.altKey || e.metaKey || e.shiftKey) return; // let modifier clicks pass
    e.preventDefault();
    void navigator.clipboard?.writeText(text).then(() => {
      setCopied(true);
      setTimeout(() => setCopied(false), 1400);
    });
  };
  return (
    <li>
      <a
        href={href}
        target={external ? "_blank" : undefined}
        rel={external ? "noreferrer" : undefined}
        onClick={copy}
        className="group flex items-center gap-3 px-3 py-2.5 text-[var(--ink-dim)] transition-colors hover:bg-[var(--bg-hover)] hover:text-[var(--amber)]"
      >
        <Icon className="h-3.5 w-3.5" />
        <span className="flex-1 select-all">{label}</span>
        <span className="text-[10px] uppercase tracking-[0.18em] text-[var(--ink-faint)] group-hover:text-[var(--amber)]">
          {copied ? "copied" : copyable ? "click to copy" : external ? "↗" : ""}
        </span>
      </a>
    </li>
  );
};

interface FieldProps {
  id: string;
  label: string;
  type: "text" | "email";
  value: string;
  onChange: (v: string) => void;
  placeholder?: string;
  autoComplete?: string;
  disabled?: boolean;
}

const Field = ({
  id,
  label,
  type,
  value,
  onChange,
  placeholder,
  autoComplete,
  disabled,
}: FieldProps) => (
  <label htmlFor={id} className="block">
    <span className="font-mono text-[11px] uppercase tracking-[0.18em] text-[var(--ink-muted)]">
      <span className="text-[var(--amber)]">▸</span> {label}:
    </span>
    <div className="mt-1 flex items-center gap-2 border-b border-[var(--rule)] pb-1 transition-colors focus-within:border-[var(--amber)]">
      <span className="select-none font-mono text-[13px] text-[var(--ink-faint)]">{`>`}</span>
      <input
        id={id}
        type={type}
        value={value}
        onChange={(e) => onChange(e.target.value)}
        placeholder={placeholder}
        autoComplete={autoComplete}
        disabled={disabled}
        className="w-full bg-transparent font-mono text-[14px] text-[var(--ink)] outline-none placeholder:text-[var(--ink-faint)] disabled:opacity-50"
      />
    </div>
  </label>
);

interface TextAreaProps {
  id: string;
  label: string;
  value: string;
  onChange: (v: string) => void;
  placeholder?: string;
  disabled?: boolean;
}

const TextArea = ({
  id,
  label,
  value,
  onChange,
  placeholder,
  disabled,
}: TextAreaProps) => (
  <label htmlFor={id} className="block">
    <span className="font-mono text-[11px] uppercase tracking-[0.18em] text-[var(--ink-muted)]">
      <span className="text-[var(--amber)]">▸</span> {label}:
    </span>
    <div className="mt-1 flex gap-2 border border-[var(--rule)] bg-[var(--bg-base)] p-2 transition-colors focus-within:border-[var(--amber)]">
      <span className="select-none pt-1 font-mono text-[13px] text-[var(--ink-faint)]">{`>`}</span>
      <textarea
        id={id}
        value={value}
        onChange={(e) => onChange(e.target.value)}
        placeholder={placeholder}
        rows={5}
        disabled={disabled}
        className="w-full resize-y bg-transparent font-mono text-[14px] leading-[1.6] text-[var(--ink)] outline-none placeholder:text-[var(--ink-faint)] disabled:opacity-50"
      />
    </div>
  </label>
);
