import { Navigation } from "@/components/Navigation";
import { Hero } from "@/components/Hero";
import { About } from "@/components/About";
import { Experience } from "@/components/Experience";
import { Skills } from "@/components/Skills";
import { Portfolio } from "@/components/Portfolio";
import { Contact } from "@/components/Contact";
import { CommandPaletteRoot } from "@/components/CommandPalette";
import { SystemHUD } from "@/components/SystemHUD";

const Index = () => {
  return (
    <>
      <Navigation />
      <main id="main" className="relative isolate">
        {/* Fixed CRT overlay layers — sit above background, never
            steal pointer events. z-60/61 keeps them under the
            navigation (z-50 → sticky header) but above content. */}
        <div
          aria-hidden
          className="pointer-events-none fixed inset-0 z-[60] scanlines opacity-[0.32] mix-blend-multiply"
        />
        <div
          aria-hidden
          className="pointer-events-none fixed inset-0 z-[61] crt-vignette"
        />
        {/* Industrial noise grain — SVG turbulence, mix-blend-overlay */}
        <div
          aria-hidden
          className="noise pointer-events-none fixed inset-0 z-[59] opacity-[0.45]"
        />
        <Hero />
        <About />
        <Experience />
        <Skills />
        <Portfolio />
        <Contact />
      </main>
      <SystemHUD />
      <CommandPaletteRoot />
    </>
  );
};

export default Index;
