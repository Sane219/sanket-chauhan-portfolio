import { useRef, useState, type FormEvent } from "react";
import { profile } from "@/content/profile";
import { Backdrop } from "./Backdrop";
import { External, Stitch, useMagnet, type Dispatch } from "./cloth";
import { canMove, gsap, useGSAP } from "./motion";

const WIDTH = 600;
const LETTER = 14;

/** The gold thread under the message. It leaves the hem, then runs on for as many letters as it holds. */
function threadUnder(letters: number) {
  if (!letters) return "M16 104C2 84 12 66 40 66S92 50 96 72 64 92 72 66";
  const waves = Math.ceil((letters * LETTER) / 60);
  return `M16 104C2 84 6 66 28 66${"q15 -9 30 0t30 0".repeat(waves)}`;
}

/** The end of the message, cut at a word so the thread never starts mid-letter. */
function lastWords(message: string) {
  const text = message.replace(/\s+/g, " ").trimStart();
  return text.length <= 38 ? text : text.slice(-38).replace(/^\S*\s/, "");
}

type Outbox = "writing" | "rising" | "sent";
type Copy = "idle" | "copied" | "failed";

export function Signal({ dispatch }: { dispatch: Dispatch }) {
  const ref = useRef<HTMLElement>(null);
  const send = useMagnet<HTMLButtonElement>();
  const [message, setMessage] = useState("");
  const [outbox, setOutbox] = useState<Outbox>("writing");
  const [copy, setCopy] = useState<Copy>("idle");
  const { contextSafe } = useGSAP({ scope: ref });

  const onSubmit = contextSafe((e: FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    if (outbox === "rising") return;
    const form = new FormData(e.currentTarget);
    const field = (name: string) => String(form.get(name) ?? "").trim();
    const subject = `Message from ${field("name")}`;
    const body = `${field("message")}\n\n${field("name")}\n${field("email")}`;
    const mail = `mailto:${profile.email}?subject=${encodeURIComponent(subject)}&body=${encodeURIComponent(body)}`;
    const deliver = () => {
      setOutbox("sent");
      location.href = mail;
    };
    if (!canMove()) {
      dispatch({ type: "light-signal" });
      deliver();
      return;
    }
    setOutbox("rising");
    gsap
      .timeline({ onComplete: deliver })
      .to(".gold-thread", { y: -26, rotation: -3, duration: 0.35, ease: "power2.out" })
      .to(".gold-thread", { y: () => -innerHeight, x: () => innerWidth * 0.12, scale: 0.35, rotation: 8, duration: 0.95, ease: "power3.in" })
      .call(() => dispatch({ type: "light-signal" }), undefined, 0.85)
      .to(".gold-thread", { autoAlpha: 0, duration: 0.2 }, "-=0.2");
  });

  const write = contextSafe((text: string) => {
    if (outbox === "sent") {
      gsap.set(".gold-thread", { clearProps: "all" });
      setOutbox("writing");
    }
    setMessage(text);
  });

  /** The fight goes one step on for every field that is filled in, and hears each key. */
  const feel = (e: FormEvent<HTMLFormElement>) => {
    const fields = [...e.currentTarget.elements].filter((f) => f instanceof HTMLInputElement || f instanceof HTMLTextAreaElement);
    dispatch({ type: "stroke" });
    dispatch({ type: "step", beat: fields.filter((f) => f.value.trim() && f.validity.valid).length });
  };

  const words = lastWords(message);
  const copyEmail = () =>
    navigator.clipboard.writeText(profile.email).then(
      () => setCopy("copied"),
      () => setCopy("failed"),
    );

  return (
    <section data-act="signal" id="contact" className="signal" tabIndex={-1} ref={ref} aria-labelledby="signal-title">
      <Backdrop act="signal" />
      <div className="desk">
        <form className="letter cloth" onSubmit={onSubmit} onInput={feel}>
          <svg className="gold-thread" viewBox={`0 0 ${WIDTH} 120`} aria-hidden>
            <path d={threadUnder(words.length)} />
            <text x="32" y="52">{words}</text>
          </svg>
          <Stitch />
          <h2 id="signal-title">Contact</h2>
          <div className="who">
            <label>
              Your name
              <input name="name" onFocus={() => dispatch({ type: "touch", item: 0 })} autoComplete="name" required maxLength={80} />
            </label>
            <label>
              Your email
              <input name="email" onFocus={() => dispatch({ type: "touch", item: 1 })} type="email" autoComplete="email" required maxLength={120} />
            </label>
          </div>
          <label>
            Message
            <textarea name="message" onFocus={() => dispatch({ type: "touch", item: 2 })} data-lenis-prevent rows={5} required maxLength={1500} value={message} onChange={(e) => write(e.target.value)} />
          </label>
          <div className="send">
            <button ref={send} type="submit" className="button fabric cloth crimson" aria-disabled={outbox === "rising"}>
              <Stitch />
              Open in my mail app
            </button>
            <p role="status">
              {outbox === "sent"
                ? "Your mail app should now show the message, ready to send. If nothing opened, copy the address instead."
                : "This opens your own mail app with the message filled in. You send it from there."}
            </p>
          </div>
        </form>
        <address className="reach cloth indigo">
          <Stitch />
          <a className="link email" href={`mailto:${profile.email}`}>{profile.email}</a>
          <button type="button" className="copy" onClick={copyEmail}>
            <span aria-live="polite">{copy === "copied" ? "Address copied" : copy === "failed" ? "Copy blocked, select it instead" : "Copy the address"}</span>
          </button>
          <ul>
            <li><External href={profile.github}>GitHub</External></li>
            <li><External href={profile.linkedin}>LinkedIn</External></li>
            <li><External href={profile.leetcode}>LeetCode</External></li>
            <li><External href={profile.resume}>Resume</External></li>
          </ul>
          <p>{profile.place}</p>
        </address>
      </div>
    </section>
  );
}
