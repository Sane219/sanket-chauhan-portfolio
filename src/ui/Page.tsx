import { jobs, powers, profile } from "@/content/profile";
import { projects } from "@/content/projects";
import type { Command } from "@/scene/world";

export interface PageProps {
  /** True once the 3D scene is drawing. The page must stand on its own without it. */
  live: boolean;
  dispatch: (command: Command) => void;
  scrollTo: (target: string) => void;
}

/** Placeholder layout with the real section contract; the UI build replaces it. */
export function Page(_: PageProps) {
  const act = { minHeight: "180vh", padding: "20vh 6vw" };
  return (
    <main>
      <section data-act="dawn" id="top" style={act}><h1>{profile.name}</h1></section>
      <section data-act="story" id="story" style={act}>{jobs.map((j) => <h2 key={j.org}>{j.org}</h2>)}</section>
      <section data-act="powers" id="powers" style={act}>{powers.map((p) => <h2 key={p.name}>{p.name}</h2>)}</section>
      <section data-act="work" id="projects" style={act}>{projects.map((p) => <h2 key={p.slug}>{p.title}</h2>)}</section>
      <section data-act="signal" id="contact" style={act}><a href={`mailto:${profile.email}`}>{profile.email}</a></section>
    </main>
  );
}
