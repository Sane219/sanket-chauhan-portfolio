import { useRef, useState, type FormEvent } from "react";
import { profile } from "@/content/profile";
import { Backdrop } from "./Backdrop";
import { External, Stitch, useMagnet, type Dispatch } from "./cloth";
import { canMove, gsap, useGSAP } from "./motion";

const WIDTH = 600;
const MIDDLE = 60;

/** Every character of the message bends the thread by its own amount. */
function threadOf(message: string) {
  const letters = [...message].slice(-90);
  const step = Math.min(14, (WIDTH - 30) / Math.max(letters.length, 1));
  let d = `M0 ${MIDDLE}`;
  let x = 0;
  let y = MIDDLE;
  for (const letter of letters) {
    const next = letter === " " ? MIDDLE : MIDDLE + (((letter.codePointAt(0) ?? 0) * 37) % 71) - 35;
    d += `Q${x} ${y} ${x + step / 2} ${(y + next) / 2}`;
    x += step;
    y = next;
  }
  return `${d}Q${x} ${y} ${x + 16} ${MIDDLE}`;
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
