import { ACTS, type Act } from "@/scene/world";

const still = (shape: "wide" | "tall", act: Act) => `${import.meta.env.BASE_URL}stills/${shape}-${ACTS.indexOf(act)}.webp`;

/** One frame of the 3D scene per section. It stands in until the scene draws, or for good where it cannot. */
export function Backdrop({ act }: { act: Act }) {
  return (
    <div className="backdrop" data-still={act} aria-hidden>
      <picture>
        <source media="(orientation: portrait)" srcSet={still("tall", act)} />
        <img src={still("wide", act)} alt="" {...(act === "dawn" ? { fetchPriority: "high" } : { loading: "lazy" })} />
      </picture>
    </div>
  );
}
