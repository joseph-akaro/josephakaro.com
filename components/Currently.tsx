import { BookOpenText, ServerCog } from "lucide-react";
import { cn } from "@/lib/utils";
import { Kicker, SectionTitle } from "./site/Shared";

// Copy is intentionally general — edit freely to describe your exact responsibilities.
const roles = [
  {
    icon: BookOpenText,
    role: "Regional Research Coordinator",
    org: "OneHope · Eastern Africa",
    since: "2021 → Now",
    text: "Coordinating research across the Eastern Africa region — working with partners and field teams to gather reliable data and turn it into insights that shape programmes for children and youth.",
    tags: ["Research", "Data", "Partnerships", "Eastern Africa"],
    dark: false,
    tilt: "md:-rotate-1",
  },
  {
    icon: ServerCog,
    role: "Backend Developer",
    org: "Digital Ministry Task Force · Sub-working group",
    since: "Now",
    text: "Designing and building the backend services, APIs and data layer behind the task force's digital ministry tools.",
    built: [
      { name: "Baobab", detail: "Internal tool" },
      { name: "FOCU App", detail: "Community web & mobile app for university students" },
    ],
    tags: ["Backend", "APIs", "Databases"],
    dark: true,
    tilt: "md:rotate-1 md:translate-y-8",
  },
];

/** Current roles: research coordination alongside engineering. */
export default function Currently() {
  return (
    <section id="currently" className="relative isolate overflow-hidden py-20">
      <div className="glow-center pointer-events-none absolute inset-x-0 top-1/4 -z-10 h-[460px]" />
      <div className="mx-auto max-w-7xl px-6 sm:px-10">
        <div className="text-center">
          <Kicker>Currently</Kicker>
          <SectionTitle className="mt-2">
            Where research <span className="text-ink/35">meets code</span>
          </SectionTitle>
          <p className="mx-auto mt-5 max-w-xl text-sm leading-relaxed text-ink/60">
            Alongside software engineering, I coordinate research for OneHope in Eastern Africa —
            and bring that data-driven mindset to the backend systems I build.
          </p>
        </div>

        <div className="mt-14 grid gap-6 pb-8 md:grid-cols-2">
          {roles.map(({ icon: Icon, ...r }) => (
            <article
              key={r.role}
              className={cn(
                "flex flex-col justify-between gap-10 rounded-3xl p-8 shadow-[0_20px_50px_-20px_rgb(0_0_0/0.3)] transition hover:rotate-0",
                r.dark ? "bg-ink text-white" : "border border-white bg-neutral-100/90 text-ink",
                r.tilt,
              )}
            >
              <div className="flex items-start justify-between gap-4">
                <span className={cn("grid size-12 place-items-center rounded-2xl", r.dark ? "bg-lime text-ink" : "bg-white text-ink shadow-sm")}>
                  <Icon className="size-6" />
                </span>
                <span className={cn("inline-flex items-center gap-2 rounded-full px-3 py-1 text-xs", r.dark ? "bg-white/10" : "bg-white shadow-sm")}>
                  <span className="size-1.5 rounded-full bg-lime-500" />
                  {r.since}
                </span>
              </div>

              <div>
                <p className={cn("font-serif text-lg italic", r.dark ? "text-white/60" : "text-ink/55")}>{r.org}</p>
                <h3 className="mt-1 text-3xl tracking-tight">{r.role}</h3>
                <p className={cn("mt-4 text-sm leading-relaxed", r.dark ? "text-white/65" : "text-ink/65")}>{r.text}</p>
                {"built" in r && r.built && (
                  <ul className="mt-5 border-t border-white/10">
                    {r.built.map((b) => (
                      <li key={b.name} className="flex items-baseline justify-between gap-4 border-b border-white/10 py-3 text-sm">
                        <span className="font-medium text-lime">{b.name}</span>
                        <span className="text-right text-white/55">{b.detail}</span>
                      </li>
                    ))}
                  </ul>
                )}
                <div className="mt-6 flex flex-wrap gap-2">
                  {r.tags.map((t) => (
                    <span key={t} className={cn("rounded-full px-3 py-1 text-xs", r.dark ? "bg-white/10 text-white/80" : "bg-white text-ink/70")}>
                      {t}
                    </span>
                  ))}
                </div>
              </div>
            </article>
          ))}
        </div>
      </div>
    </section>
  );
}
