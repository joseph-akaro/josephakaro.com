import Link from "next/link";
import { navLinks } from "@/lib/site";
import { GetInTouch } from "./site/Shared";
import { SectionLink } from "./site/SectionLink";

export default function Footer() {
  return (
    <footer className="overflow-hidden">
      {/* Call to action on a lime gradient */}
      <section className="glow-cta px-6 pb-24 pt-28 text-center">
        <h2 className="text-5xl tracking-tight text-ink sm:text-7xl">Let&apos;s Make It Happen</h2>
        <p className="mx-auto mt-4 max-w-md text-sm text-ink/70">
          Always open to new projects, collaborations and creative challenges. Let&apos;s work
          together to bring your ideas to life.
        </p>
        <div className="mt-10">
          <GetInTouch />
        </div>
      </section>

      <div className="mx-auto flex max-w-7xl flex-col items-center justify-between gap-4 px-6 py-6 sm:flex-row sm:px-10">
        <ul className="flex flex-wrap justify-center gap-6 text-sm text-ink">
          <li><Link href="/">Home</Link></li>
          {navLinks.map((l) => (
            <li key={l.title}><SectionLink href={l.url}>{l.title}</SectionLink></li>
          ))}
          <li><Link href="/dashboard">Dashboard</Link></li>
        </ul>
        <p className="text-xs text-ink/50">© {new Date().getFullYear()} Joseph Akaro. All rights reserved.</p>
      </div>

      <p
        aria-hidden
        className="select-none whitespace-nowrap text-center font-serif text-[19vw] italic leading-[0.8] tracking-tight text-ink"
      >
        Joseph Akaro
      </p>
    </footer>
  );
}
