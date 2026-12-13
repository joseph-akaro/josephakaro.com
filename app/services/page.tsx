import type { Metadata } from "next";
import { ArrowRight, Check, Clock, LayoutDashboard } from "lucide-react";
import PageShell from "@/components/site/PageShell";
import { GetInTouch, Kicker, SectionTitle } from "@/components/site/Shared";
import { SectionLink } from "@/components/site/SectionLink";
import Process from "@/components/Process";
import Reviews from "@/components/Reviews";
import { ProgressBar, StageStepper } from "@/components/portal/Progress";
import { getServices, type Package } from "@/lib/services";
import { cn } from "@/lib/utils";

// Backoffice saves refresh it straight away; this also picks up direct database edits.
export const revalidate = 600;

export async function generateMetadata(): Promise<Metadata> {
  const s = await getServices();
  return { title: "Services · Joseph Akaro", description: s.intro, openGraph: { title: "Services · Joseph Akaro", description: s.intro } };
}

function PackageCard({ p, label }: { p: Package; label: string }) {
  const dark = p.highlight;
  return (
    <article
      className={cn(
        "relative flex flex-col rounded-3xl p-7 sm:p-8",
        dark ? "bg-ink text-white shadow-[0_30px_70px_-30px_rgb(0_0_0/0.7)] lg:-my-4 lg:py-12" : "bg-white shadow-sm ring-1 ring-black/5",
      )}
    >
      {dark && label && (
        <span className="absolute -top-3 left-7 rounded-full bg-lime px-3 py-1 text-xs font-semibold text-ink shadow-sm">{label}</span>
      )}
      <h3 className="text-2xl tracking-tight">{p.name}</h3>
      {p.tagline && <p className={cn("mt-1 font-serif text-lg italic", dark ? "text-white/65" : "text-ink/60")}>{p.tagline}</p>}

      <div className="mt-6">
        {p.price ? (
          <p className="text-3xl font-medium tracking-tight">{p.price}</p>
        ) : (
          <p className="text-lg font-medium">
            Fixed price <span className={cn("block text-sm font-normal", dark ? "text-white/55" : "text-ink/50")}>quoted after a free call</span>
          </p>
        )}
        {p.duration && (
          <p className={cn("mt-3 inline-flex items-center gap-1.5 rounded-full px-3 py-1 text-xs", dark ? "bg-white/10 text-white/75" : "bg-neutral-100 text-ink/65")}>
            <Clock className="size-3.5" /> {p.duration}
          </p>
        )}
      </div>

      <ul className={cn("mt-6 flex-1 space-y-3 border-t pt-6 text-sm", dark ? "border-white/10" : "border-black/5")}>
        {p.includes.map((item) => (
          <li key={item} className="flex gap-3">
            <span className={cn("mt-0.5 grid size-5 shrink-0 place-items-center rounded-full", dark ? "bg-lime text-ink" : "bg-lime/50 text-ink")}>
              <Check className="size-3" strokeWidth={3} />
            </span>
            <span className={dark ? "text-white/85" : "text-ink/75"}>{item}</span>
          </li>
        ))}
      </ul>

      <div className="mt-8">
        <GetInTouch label={p.cta} className={cn("w-full justify-center", dark && "bg-lime text-ink hover:bg-lime/90")} />
      </div>
    </article>
  );
}

export default async function ServicesPage() {
  const s = await getServices();
  const cols = s.packages.length >= 4 ? "lg:grid-cols-4" : s.packages.length === 2 ? "md:grid-cols-2" : "lg:grid-cols-3";

  return (
    <PageShell>
      {/* Intro */}
      <section className="mx-auto max-w-6xl px-6 pb-16 sm:px-10">
        <Kicker>Services</Kicker>
        <h1 className="mt-4 max-w-4xl text-4xl leading-[1.05] tracking-tight text-ink sm:text-6xl lg:text-7xl">{s.headline}</h1>
        <p className="mt-6 max-w-2xl text-lg leading-relaxed text-ink/60">{s.intro}</p>
        <div className="mt-8 flex flex-wrap items-center gap-3">
          <GetInTouch label="Start a project" />
          <SectionLink href="/#projects" className="inline-flex items-center gap-2 rounded-full px-5 py-2.5 text-sm font-medium text-ink ring-1 ring-black/10 transition hover:bg-white hover:ring-black/25">
            See my work <ArrowRight className="size-4" />
          </SectionLink>
        </div>
      </section>

      {/* Who it's for */}
      {s.audiences.length > 0 && (
        <section className="mx-auto max-w-6xl px-6 pb-20 sm:px-10">
          <div className={cn("grid gap-4", s.audiences.length >= 3 ? "md:grid-cols-3" : "md:grid-cols-2")}>
            {s.audiences.map((a, i) => (
              <div key={a.title} className="rounded-3xl bg-neutral-50 p-6 ring-1 ring-black/5">
                <span className="font-serif text-lg italic text-ink/45">0{i + 1}</span>
                <h2 className="mt-3 text-xl tracking-tight text-ink">{a.title}</h2>
                <p className="mt-2 text-sm leading-relaxed text-ink/60">{a.detail}</p>
              </div>
            ))}
          </div>
        </section>
      )}

      {/* Packages */}
      <section id="packages" className="relative isolate scroll-mt-24 overflow-hidden py-16">
        <div className="glow-center pointer-events-none absolute inset-x-0 top-1/4 -z-10 h-[520px] opacity-80" />
        <div className="mx-auto max-w-6xl px-6 sm:px-10">
          <div className="text-center">
            <Kicker>Packages</Kicker>
            <SectionTitle className="mt-2">
              Clear scope, <span className="font-serif italic">fixed price</span>
            </SectionTitle>
            <p className="mx-auto mt-4 max-w-xl text-ink/60">Start small with an Audit, or go straight to a Build if you already know what you need.</p>
          </div>
          <div className={cn("mt-14 grid items-stretch gap-6 lg:gap-5", cols)}>
            {s.packages.map((p) => (
              <PackageCard key={p.name} p={p} label={s.highlightLabel} />
            ))}
          </div>
        </div>
      </section>

      {/* Portal: the differentiator */}
      <section className="mx-auto max-w-6xl px-6 py-16 sm:px-10">
        <div className="grid items-center gap-10 rounded-[2rem] bg-neutral-50 p-6 ring-1 ring-black/5 sm:p-10 lg:grid-cols-[1fr_1.4fr]">
          <div>
            <span className="inline-grid size-11 place-items-center rounded-2xl bg-lime text-ink"><LayoutDashboard className="size-5" /></span>
            <h2 className="mt-5 text-3xl tracking-tight text-ink sm:text-4xl">
              Always know <span className="font-serif italic">where things stand</span>
            </h2>
            <p className="mt-4 leading-relaxed text-ink/60">
              Every Build comes with your own private project portal. Sign in any time to see the current stage, upcoming milestones and my written updates. No chasing for news.
            </p>
          </div>
          <div className="rounded-3xl bg-white p-5 shadow-[0_30px_60px_-30px_rgb(0_0_0/0.35)] ring-1 ring-black/5 sm:p-7" aria-label="Example of the client portal">
            <div className="flex items-center justify-between gap-3">
              <p className="text-sm font-medium text-ink">Your project</p>
              <span className="text-xs text-ink/45">Example</span>
            </div>
            <ProgressBar value={58} className="mt-4" />
            <div className="mt-6">
              <StageStepper stage="development" status="active" />
            </div>
          </div>
        </div>
      </section>

      <Process />
      <Reviews />

      {/* Questions */}
      {s.faqs.length > 0 && (
        <section className="mx-auto max-w-3xl px-6 py-16 sm:px-10">
          <div className="text-center">
            <Kicker>Questions</Kicker>
            <SectionTitle className="mt-2">Good to know</SectionTitle>
          </div>
          <div className="mt-10 divide-y divide-black/10 border-y border-black/10">
            {s.faqs.map((f) => (
              <details key={f.q} className="group py-5">
                <summary className="flex cursor-pointer list-none items-center justify-between gap-4 text-lg text-ink [&::-webkit-details-marker]:hidden">
                  {f.q}
                  <span className="grid size-8 shrink-0 place-items-center rounded-full bg-neutral-100 text-ink/60 transition group-open:rotate-45">+</span>
                </summary>
                <p className="mt-3 max-w-2xl leading-relaxed text-ink/60">{f.a}</p>
              </details>
            ))}
          </div>
        </section>
      )}

      {/* Closing call to action */}
      <section className="mx-auto max-w-6xl px-6 pb-24 pt-8 sm:px-10">
        <div className="relative isolate overflow-hidden rounded-[2rem] bg-ink px-6 py-14 text-center text-white sm:px-12">
          <div className="pointer-events-none absolute inset-x-0 -bottom-40 -z-10 mx-auto h-80 max-w-xl rounded-full bg-lime/30 blur-3xl" />
          <h2 className="text-3xl tracking-tight sm:text-5xl">
            Not sure which <span className="font-serif italic text-lime">fits?</span>
          </h2>
          <p className="mx-auto mt-4 max-w-lg text-white/65">Tell me what you&apos;re working on. I&apos;ll reply with honest advice on the best place to start.</p>
          <div className="mt-8 flex justify-center">
            <GetInTouch label="Book a free call" className="bg-lime text-ink hover:bg-lime/90" />
          </div>
        </div>
      </section>
    </PageShell>
  );
}
