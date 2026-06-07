import { Hero } from "@/components/Hero";
import { About } from "@/components/About";
import { Experience } from "@/components/Experience";
import { Skills } from "@/components/Skills";
import { Portfolio } from "@/components/Portfolio";
import { Contact } from "@/components/Contact";

const Index = () => {
  return (
    <main className="relative isolate">
      {/* Fixed CRT overlay layers. pointer-events-none + z-0
          so they sit above background but never steal input. */}
      <div
        aria-hidden
        className="pointer-events-none fixed inset-0 z-[60] scanlines opacity-[0.35] mix-blend-multiply"
      />
      <div
        aria-hidden
        className="pointer-events-none fixed inset-0 z-[61] crt-vignette"
      />
      <Hero />
      <About />
      <Experience />
      <Skills />
      <Portfolio />
      <Contact />
    </main>
  );
};

export default Index;
