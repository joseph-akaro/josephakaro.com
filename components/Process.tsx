import { cn } from "@/lib/utils";
import { Kicker, SectionTitle } from "./site/Shared";

const steps = [
  {
    n: "01",
    title: "Discover",
    text: "Understanding your goals, users and constraints before a single line of code is written.",
    tilt: "sm:-rotate-3 sm:translate-y-10",
  },
  {
    n: "02",
    title: "Build",
    text: "Designing the architecture and shipping clean, tested, scalable features in short iterations.",
    tilt: "sm:rotate-2",
  },
  {
    n: "03",
    title: "Deliver",
    text: "Launching, monitoring and refining — so your product stays fast and reliable as it grows.",
    tilt: "sm:-rotate-2 sm:translate-y-14",
  },
];

/** Lime squiggle connecting the cards, like the inspiration. */
function Squiggle({ className }: { className?: string }) {
  return (
    <svg viewBox="0 0 120 70" fill="none" className={cn("pointer-events-none absolute z-10 hidden h-16 w-28 text-lime-500 sm:block", className)} aria-hidden>
      <path d="M6 62 C 10 20, 50 6, 112 8" stroke="currentColor" strokeWidth="2" strokeLinecap="round" />
      <circle cx="6" cy="62" r="4" stroke="currentColor" strokeWidth="2" fill="white" />
      <circle cx="112" cy="8" r="4" stroke="currentColor" strokeWidth="2" fill="white" />
    </svg>
  );
}

export default function Process() {
  return (
    <section className="relative isolate overflow-hidden py-20">
      <div className="glow-center pointer-events-none absolute inset-x-0 top-1/3 -z-10 h-[500px]" />
      <div className="mx-auto max-w-6xl px-6 text-center sm:px-10">
        <Kicker>How I Work</Kicker>
        <SectionTitle className="mt-2">Here&apos;s how it works</SectionTitle>

        <div className="relative mt-16 grid gap-6 pb-14 sm:grid-cols-3">
          <Squiggle className="left-[24%] top-0" />
          <Squiggle className="right-[22%] top-24 rotate-[160deg]" />
          {steps.map((s) => (
            <article
              key={s.n}
              className={cn(
                "flex min-h-72 flex-col justify-between rounded-3xl border border-white bg-neutral-100/80 p-7 text-left shadow-[0_20px_50px_-20px_rgb(0_0_0/0.25)] backdrop-blur transition hover:rotate-0",
                s.tilt,
              )}
            >
              <span className="text-5xl font-light text-ink">{s.n}</span>
              <div>
                <h3 className="text-2xl text-ink">{s.title}</h3>
                <p className="mt-2 text-sm leading-relaxed text-ink/60">{s.text}</p>
              </div>
            </article>
          ))}
        </div>
      </div>
    </section>
  );
}
