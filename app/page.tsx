import Header from "@/components/Header";
import Hero from "@/components/Hero";
import Showcase from "@/components/Showcase";
import Focus from "@/components/Focus";
import Currently from "@/components/Currently";
import Process from "@/components/Process";
import Projects from "@/components/Projects";
import Skills from "@/components/Skills";
import Reviews from "@/components/Reviews";
import About from "@/components/About";
import Footer from "@/components/Footer";
import { SectionScroller } from "@/components/site/SectionLink";

// Backoffice saves refresh pages instantly; this also picks up edits made directly in the database.
export const revalidate = 600;

export default function Home() {
  return (
    <main className="bg-white text-ink">
      <SectionScroller />
      <Header />
      <Hero />
      <Showcase />
      <Focus />
      <Currently />
      <Process />
      <Projects />
      <Reviews />
      <Skills />
      <About />
      <Footer />
    </main>
  );
}
