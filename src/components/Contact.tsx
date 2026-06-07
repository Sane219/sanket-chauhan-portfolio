import { useState, useRef, type FormEvent } from "react";
import { Send, Github, Linkedin, Mail, MapPin } from "lucide-react";
import { useToast } from "@/hooks/use-toast";
import { TerminalChrome } from "@/components/TerminalChrome";

const SERVICE = import.meta.env.VITE_EMAILJS_SERVICE_ID as string | undefined;
const TEMPLATE = import.meta.env.VITE_EMAILJS_TEMPLATE_ID as string | undefined;
const PUBLIC_KEY = import.meta.env.VITE_EMAILJS_PUBLIC_KEY as string | undefined;

const emailConfigured = Boolean(SERVICE && TEMPLATE && PUBLIC_KEY);

interface FormState {
  name: string;
  email: string;
  message: string;
}

export const Contact = () => {
  const { toast } = useToast();
  const [form, setForm] = useState<FormState>({ name: "", email: "", message: "" });
  const [sending, setSending] = useState(false);
  const formRef = useRef<HTMLFormElement>(null);

  const update = <K extends keyof FormState>(key: K, value: FormState[K]) => {
    setForm((f) => ({ ...f, [key]: value }));
  };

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
      toast({
        title: "email service not configured",
        description: "add VITE_EMAILJS_* env vars to enable sending",
        variant: "destructive",
      });
      return;
    }
    setSending(true);
    try {
      const emailjs = (await import("@emailjs/browser")).default;
      await emailjs.send(
        SERVICE!,
        TEMPLATE!,
        {
          from_name: form.name,
          from_email: form.email,
          message: form.message,
        },
        { publicKey: PUBLIC_KEY! }
      );
      toast({ title: "transmission sent", description: "i'll get back within 48h" });
      setForm({ name: "", email: "", message: "" });
    } catch (err) {
      toast({
        title: "transmission failed",
        description: err instanceof Error ? err.message : "unknown error",
        variant: "destructive",
      });
    } finally {
      setSending(false);
    }
  };

  return (
    <section
      id="contact"
      aria-labelledby="contact-title"
      className="relative border-b border-[var(--rule-bright)] py-20 md:py-28"
    >
      <div className="mx-auto max-w-6xl px-4">
        <header className="mb-8 flex items-baseline gap-3">
          <span className="font-mono text-[12px] uppercase tracking-[0.24em] text-[var(--ink-faint)]">
            [06]
          </span>
          <h2
            id="contact-title"
            className="font-display text-[26px] font-bold tracking-[-0.03em] text-[var(--ink)] sm:text-[32px]"
          >
            <span className="text-[var(--amber)]">$</span> write me
          </h2>
        </header>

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
              />
              <Field
                id="email"
                label="email"
                type="email"
                value={form.email}
                onChange={(v) => update("email", v)}
                placeholder="jane@example.com"
                autoComplete="email"
              />
              <TextArea
                id="message"
                label="message"
                value={form.message}
                onChange={(v) => update("message", v)}
                placeholder="tell me about the role, the team, the work"
              />

              <div className="flex flex-wrap items-center justify-between gap-3 border-t border-[var(--rule)] pt-4 font-mono text-[11px]">
                <span className="text-[var(--ink-faint)]">
                  <span className="text-[var(--ink-muted)]">status:</span>{" "}
                  <span
                    className={
                      emailConfigured ? "text-[var(--ok)]" : "text-[var(--alert)]"
                    }
                  >
                    {emailConfigured ? "transmitter ready" : "no env config"}
                  </span>
                </span>
                <button
                  type="submit"
                  disabled={sending}
                  className="group inline-flex items-center gap-2 border border-[var(--amber)] bg-[var(--amber)] px-4 py-2 font-mono text-[12px] uppercase tracking-[0.12em] text-[var(--bg-base)] transition-all hover:bg-transparent hover:text-[var(--amber)] disabled:cursor-not-allowed disabled:opacity-50"
                >
                  {sending ? (
                    <>
                      <span className="inline-block h-3 w-3 animate-spin border-2 border-[var(--bg-base)] border-t-transparent" />
                      <span>transmitting…</span>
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
                <li>
                  <a
                    href="mailto:sanket@example.com"
                    className="flex items-center gap-3 px-3 py-2.5 text-[var(--ink-dim)] transition-colors hover:bg-[var(--bg-hover)] hover:text-[var(--amber)]"
                  >
                    <Mail className="h-3.5 w-3.5" />
                    <span className="select-all">sanket@example.com</span>
                  </a>
                </li>
                <li>
                  <a
                    href="https://github.com/Sane219"
                    target="_blank"
                    rel="noreferrer"
                    className="flex items-center gap-3 px-3 py-2.5 text-[var(--ink-dim)] transition-colors hover:bg-[var(--bg-hover)] hover:text-[var(--amber)]"
                  >
                    <Github className="h-3.5 w-3.5" />
                    <span>github.com/Sane219</span>
                  </a>
                </li>
                <li>
                  <a
                    href="https://linkedin.com/in/sanketchauhan"
                    target="_blank"
                    rel="noreferrer"
                    className="flex items-center gap-3 px-3 py-2.5 text-[var(--ink-dim)] transition-colors hover:bg-[var(--bg-hover)] hover:text-[var(--amber)]"
                  >
                    <Linkedin className="h-3.5 w-3.5" />
                    <span>linkedin.com/in/sanketchauhan</span>
                  </a>
                </li>
                <li className="flex items-center gap-3 px-3 py-2.5 text-[var(--ink-dim)]">
                  <MapPin className="h-3.5 w-3.5" />
                  <span>new delhi, in · utc+5:30</span>
                </li>
              </ul>
            </TerminalChrome>

            <TerminalChrome hint="availability">
              <div className="p-3 font-mono text-[12px] leading-[1.7] text-[var(--ink-dim)]">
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

interface FieldProps {
  id: string;
  label: string;
  type: "text" | "email";
  value: string;
  onChange: (v: string) => void;
  placeholder?: string;
  autoComplete?: string;
}

const Field = ({ id, label, type, value, onChange, placeholder, autoComplete }: FieldProps) => (
  <label htmlFor={id} className="block">
    <span className="font-mono text-[11px] uppercase tracking-[0.18em] text-[var(--ink-muted)]">
      <span className="text-[var(--amber)]">▸</span> {label}:
    </span>
    <div className="mt-1 flex items-center gap-2 border-b border-[var(--rule)] pb-1 focus-within:border-[var(--amber)]">
      <span className="select-none font-mono text-[13px] text-[var(--ink-faint)]">{`>`}</span>
      <input
        id={id}
        type={type}
        value={value}
        onChange={(e) => onChange(e.target.value)}
        placeholder={placeholder}
        autoComplete={autoComplete}
        className="w-full bg-transparent font-mono text-[14px] text-[var(--ink)] outline-none placeholder:text-[var(--ink-faint)]"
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
}

const TextArea = ({ id, label, value, onChange, placeholder }: TextAreaProps) => (
  <label htmlFor={id} className="block">
    <span className="font-mono text-[11px] uppercase tracking-[0.18em] text-[var(--ink-muted)]">
      <span className="text-[var(--amber)]">▸</span> {label}:
    </span>
    <div className="mt-1 flex gap-2 border border-[var(--rule)] bg-[var(--bg-base)] p-2 focus-within:border-[var(--amber)]">
      <span className="select-none pt-1 font-mono text-[13px] text-[var(--ink-faint)]">{`>`}</span>
      <textarea
        id={id}
        value={value}
        onChange={(e) => onChange(e.target.value)}
        placeholder={placeholder}
        rows={5}
        className="w-full resize-y bg-transparent font-mono text-[14px] leading-[1.6] text-[var(--ink)] outline-none placeholder:text-[var(--ink-faint)]"
      />
    </div>
  </label>
);
