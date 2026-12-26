import { useRef, useState, type FormEvent } from "react";
import { profile } from "@/content/profile";
import { Backdrop } from "./Backdrop";
import { External, Stitch, useMagnet, type Dispatch } from "./cloth";
import { canMove, gsap, useGSAP } from "./motion";

const WIDTH = 600;
const LINE = 66;
/** How far a letter's loop rises above the line, or falls below it. */
const reach = (letter: string) => {
  if (/[bdfhklt]/.test(letter) || /\p{Lu}|\d/u.test(letter)) return 44;
  if (/[gjpqy]/.test(letter)) return -26;
  return /\p{L}/u.test(letter) ? 17 : 0;
};

/** The message in one line of looped handwriting: tall letters loop high, g and y loop low. */
function threadOf(message: string) {
  const letters = [...message].slice(-42);
  if (!letters.length) return `M16 104C2 84 12 ${LINE} 40 ${LINE}S92 50 96 72 64 92 72 66`;
  const step = Math.min(15, (WIDTH - 60) / letters.length);
  let d = `M16 104C2 84 6 ${LINE} 28 ${LINE}`;
  letters.forEach((letter, i) => {
    const x = 28 + i * step;
    const y = LINE - reach(letter) * 1.25;
    const lean = reach(letter) * 0.28;
    d += y === LINE ? `H${x + step}` : `C${x + step * 2.5 + lean} ${y} ${x - step + lean} ${y} ${x + step} ${LINE}`;
  });
  return `${d}q12 4 22 -6`;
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

  const copyEmail = () =>
    navigator.clipboard.writeText(profile.email).then(
      () => setCopy("copied"),
      () => setCopy("failed"),
    );

  return (
    <section data-act="signal" id="contact" className="signal" tabIndex={-1} ref={ref} aria-labelledby="signal-title">
      <Backdrop act="signal" />
      <div className="desk">
        <form className="letter cloth" onSubmit={onSubmit}>
          <svg className="gold-thread" viewBox={`0 0 ${WIDTH} 120`} aria-hidden>
            <path d={threadOf(message)} />
          </svg>
          <Stitch />
          <h2 id="signal-title">Contact</h2>
          <div className="who">
            <label>
              Your name
              <input name="name" autoComplete="name" required maxLength={80} />
            </label>
            <label>
              Your email
              <input name="email" type="email" autoComplete="email" required maxLength={120} />
            </label>
          </div>
          <label>
            Message
            <textarea name="message" rows={5} required maxLength={1500} value={message} onChange={(e) => write(e.target.value)} />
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
