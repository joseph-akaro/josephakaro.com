import Image from "next/image";
import Link from "next/link";
import { Linkedin, Github, Youtube } from "@boxicons/react";
import { socials } from "@/lib/site";
import { Kicker, SectionTitle } from "./site/Shared";

const roles = [
  { role: "Regional Research Coordinator", org: "OneHope Eastern Africa", when: "2021 → Now" },
  { role: "Backend Developer", org: "Digital Ministry Task Force", when: "Now" },
];

const focus = [
  { role: "Full-Stack Dev", detail: "End-to-end web applications" },
  { role: "WordPress Engineering", detail: "Custom themes & plugins" },
  { role: "API Integrations", detail: "Robust, documented APIs" },
  { role: "Open Source", detail: "Tools for the dev community" },
];

/** "Who Am I" block: portrait card on the left, bio + focus list on the right. */
export default function About() {
  return (
    <section className="mx-auto max-w-7xl px-6 py-20 sm:px-10">
      <div className="text-center">
        <Kicker>Who Am I</Kicker>
        <SectionTitle className="mt-2">
          Crafting Digital <span className="text-ink/35">Experiences</span>
        </SectionTitle>
      </div>

      <div className="mt-14 grid gap-10 md:grid-cols-2">
        <div>
          <div className="relative aspect-[4/3] -rotate-1 overflow-hidden rounded-3xl border-[6px] border-white bg-ink shadow-[0_20px_50px_-20px_rgb(0_0_0/0.4)]">
            <Image
              src="/Joseph-Akaro.png"
              alt="Joseph Akaro"
              fill
              sizes="(min-width: 768px) 50vw, 100vw"
              className="object-cover object-[50%_35%] grayscale"
            />
          </div>
          <div className="mt-5 flex items-center justify-between px-1">
            <div className="flex gap-3 text-ink/70">
              <Link href={socials.linkedin} aria-label="LinkedIn" className="hover:text-ink"><Linkedin /></Link>
              <Link href={socials.github} aria-label="GitHub" className="hover:text-ink"><Github /></Link>
              <Link href={socials.youtube} aria-label="YouTube" className="hover:text-ink"><Youtube /></Link>
            </div>
            <div className="text-right">
              <p className="text-sm text-ink">Joseph Akaro</p>
              <p className="text-xs text-ink/50">Software Engineer · Research Coordinator</p>
            </div>
          </div>
        </div>

        <div className="flex flex-col justify-between gap-10">
          <p className="text-base leading-relaxed text-ink/70">
            I&apos;m a passionate software engineer focused on building clean, scalable, and reliable
            digital solutions. My work spans full-stack development, WordPress engineering, API
            integrations, and open-source projects that empower businesses and developers across
            East Africa. Today I also serve as Regional Research Coordinator at OneHope Eastern
            Africa, and as a backend developer in the Digital Ministry Task Force — combining
            research and engineering to build tools that make a real difference.
          </p>

          <ul className="border-l border-black/10 pl-6">
            {roles.map((r) => (
              <li key={r.role} className="grid grid-cols-[1fr_auto] items-center gap-x-4 gap-y-1 border-b border-black/10 py-4 text-sm sm:grid-cols-[1fr_11rem_5.5rem]">
                <span className="text-ink">{r.role}</span>
                <span className="order-3 col-span-2 text-ink/50 sm:order-none sm:col-span-1">{r.org}</span>
                <span className="text-right text-ink">{r.when}</span>
              </li>
            ))}
            {focus.map((f) => (
              <li key={f.role} className="flex items-center justify-between gap-4 border-b border-black/10 py-4 text-sm">
                <span className="text-ink">{f.role}</span>
                <span className="text-right text-ink/50">{f.detail}</span>
              </li>
            ))}
          </ul>
        </div>
      </div>
    </section>
  );
}
