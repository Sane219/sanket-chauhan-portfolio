import { useRef } from "react";
import { jobs, profile, type Job } from "@/content/profile";
import { Backdrop } from "./Backdrop";
import { External, Seam } from "./cloth";
import { gsap, MOVES, useGSAP } from "./motion";

const DYES = ["crimson", "", "indigo"];

const Length = ({ job, dye }: { job: Job; dye: string }) => (
  <article className={`length cloth ${dye}`}>
    <div className="job">
      <h3>{job.org}</h3>
      <p className="post">
        {job.role}
        <span>
          {job.from} to {job.to}
        </span>
      </p>
      <ul>
        {job.points.map((point) => (
          <li key={point}>{point}</li>
        ))}
      </ul>
      {job.links && (
        <p className="links">
          {job.links.map(({ label, href }) => (
            <External key={href} href={href}>{label}</External>
          ))}
        </p>
      )}
    </div>
  </article>
);

/** Three jobs as three lengths of cloth, unrolled and sewn together by scrolling. */
export function Story() {
  const ref = useRef<HTMLElement>(null);
  const { education } = profile;

  useGSAP(
    () => {
      const mm = gsap.matchMedia();
      mm.add(MOVES, () => {
        gsap.utils.toArray<HTMLElement>(".bolt", ref.current).forEach((bolt) => {
          const cloth = bolt.querySelector(".length");
          const roll = bolt.querySelector(".roll");
          gsap
            .timeline({
              defaults: { ease: "none", duration: 1 },
              scrollTrigger: { trigger: bolt, start: "top 88%", end: () => `+=${Math.min(bolt.offsetHeight, innerHeight) * 0.75}`, scrub: 0.4, invalidateOnRefresh: true },
            })
            .fromTo(cloth, { clipPath: "inset(0% 0% 97% 0%)" }, { clipPath: "inset(0% 0% 0% 0%)" }, 0)
            .fromTo(roll, { y: 0, scaleY: 1, autoAlpha: 1 }, { y: () => bolt.offsetHeight - 12, scaleY: 0.35 }, 0)
            .to(roll, { autoAlpha: 0, duration: 0.08 }, 1);
        });
        gsap.utils.toArray<HTMLElement>(".joint", ref.current).forEach((joint) => {
          const along = { trigger: joint, start: "top 82%", end: "top 42%", scrub: 0.5 };
          gsap.fromTo(joint.querySelector(".seam"), { clipPath: "inset(0 100% 0 0)" }, { clipPath: "inset(0 0% 0 0)", ease: "none", scrollTrigger: along });
          gsap.fromTo(joint.querySelector(".needle"), { x: 0, autoAlpha: 1 }, { x: () => joint.offsetWidth - 50, ease: "none", scrollTrigger: { ...along, invalidateOnRefresh: true } });
        });
      });
    },
    { scope: ref },
  );

  const joint = (
    <div className="joint" aria-hidden>
      <Seam />
      <svg className="needle" viewBox="0 0 64 12" width="64" height="12">
        <path d="M1 6C14 2.4 36 3.4 63 6 36 8.6 14 9.6 1 6Z" fill="#e8e3da" stroke="#4d463f" />
        <path d="M6 6h9" stroke="#4d463f" strokeWidth="1.8" strokeLinecap="round" />
      </svg>
    </div>
  );

  return (
    <section data-act="story" id="story" className="story" ref={ref} tabIndex={-1} aria-labelledby="story-title">
      <Backdrop act="story" />
      <div className="quilt">
        <h2 id="story-title" className="tape cloth gold">Experience</h2>
        <div className="bolt">
          <Length job={jobs[0]} dye={DYES[0]} />
          <div className="roll cloth crimson" aria-hidden />
        </div>
        {joint}
        <div className="pair">
          {jobs.slice(1).map((job, i) => (
            <div className="bolt" key={job.org}>
              <Length job={job} dye={DYES[i + 1]} />
              <div className={`roll cloth ${DYES[i + 1]}`} aria-hidden />
            </div>
          ))}
        </div>
        {joint}
        <div className="selvedge cloth gold">
          <h3>{education.degree}</h3>
          <p>
            {education.school}, {education.years}. GPA {education.gpa}.
          </p>
        </div>
      </div>
    </section>
  );
}
