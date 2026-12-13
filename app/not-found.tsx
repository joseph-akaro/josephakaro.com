import type { Metadata } from "next";
import Link from "next/link";
import { ArrowLeft, ArrowRight, FolderKanban, Package, PenLine } from "lucide-react";
import PageShell from "@/components/site/PageShell";
import { GetInTouch, Kicker } from "@/components/site/Shared";
import { SectionLink } from "@/components/site/SectionLink";
import { MissingPath } from "@/components/site/MissingPath";

export const metadata: Metadata = { title: "Page not found · Joseph Akaro", robots: { index: false } };

const places = [
  { href: "/services", label: "Services", text: "Audits, builds and care plans", icon: Package },
  { href: "/#projects", label: "Projects", text: "Systems I've built and shipped", icon: FolderKanban },
  { href: "/blog", label: "Blog", text: "Notes on engineering and research", icon: PenLine },
];

export default function NotFound() {
  return (
    <PageShell>
      <section className="mx-auto grid max-w-6xl items-center gap-12 overflow-x-clip px-6 pb-16 pt-6 sm:px-10 lg:grid-cols-[1.1fr_1fr] lg:pb-24 lg:pt-12">
        <div className="min-w-0">
          <Kicker>Error 404</Kicker>
          <h1 className="mt-3 text-5xl tracking-tight text-ink sm:text-7xl">
            This page <span className="font-serif italic">went missing</span>
          </h1>
          <p className="mt-5 max-w-md text-lg leading-relaxed text-ink/60">
            The link may be out of date, or the page has moved. Nothing you did wrong. Here are some better places to go.
          </p>
          <div className="mt-8 flex flex-wrap items-center gap-3">
            <Link
              href="/"
              className="inline-flex items-center gap-2 rounded-full bg-ink px-5 py-2.5 text-sm font-medium text-white shadow-[0_6px_20px_-6px_rgb(0_0_0/0.5)] transition hover:-translate-y-0.5 hover:bg-black"
            >
              <ArrowLeft className="size-4" /> Back to home
            </Link>
            <SectionLink href="/#projects" className="inline-flex items-center gap-2 rounded-full px-5 py-2.5 text-sm font-medium text-ink ring-1 ring-black/10 transition hover:bg-white hover:ring-black/25">
              See my work <ArrowRight className="size-4" />
            </SectionLink>
          </div>
        </div>

        {/* A backend developer's 404: the request and the response. */}
        <div className="relative min-w-0">
          <div className="glow-center pointer-events-none absolute -inset-10 -z-10 opacity-80" />
          <div className="overflow-hidden rounded-3xl bg-ink font-mono text-[13px] leading-relaxed text-white/80 shadow-[0_40px_80px_-30px_rgb(0_0_0/0.6)] ring-1 ring-white/10">
            <div className="flex items-center gap-2 border-b border-white/10 px-5 py-3.5">
              <span className="size-2.5 rounded-full bg-white/15" />
              <span className="size-2.5 rounded-full bg-white/15" />
              <span className="size-2.5 rounded-full bg-white/15" />
              <span className="ml-3 truncate font-sans text-xs text-white/40">josephakaro.com</span>
            </div>
            <div className="space-y-4 p-5 sm:p-6">
              <p className="truncate">
                <span className="text-lime">GET</span> <MissingPath />
              </p>
              <p>
                <span className="text-white/45">HTTP/1.1</span> <span className="rounded bg-lime px-1.5 py-0.5 font-medium text-ink">404</span>{" "}
                <span className="text-white">Not Found</span>
              </p>
              <pre className="overflow-x-auto whitespace-pre text-white/70">
{`{
  "error": "not_found",
  "path": `}<span className="text-lime"><MissingPath quoted /></span>{`,
  "try": [
    "/services",
    "/#projects",
    "/blog"
  ]
}`}
              </pre>
            </div>
          </div>
        </div>
      </section>

      <section className="mx-auto max-w-6xl px-6 pb-24 sm:px-10">
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          {places.map(({ href, label, text, icon: Icon }) => (
            <SectionLink
              key={href}
              href={href}
              className="group flex flex-col rounded-3xl bg-neutral-50 p-6 ring-1 ring-black/5 transition hover:-translate-y-0.5 hover:bg-white hover:shadow-sm"
            >
              <span className="grid size-10 place-items-center rounded-2xl bg-lime text-ink"><Icon className="size-5" /></span>
              <span className="mt-5 flex items-center justify-between text-lg tracking-tight text-ink">
                {label} <ArrowRight className="size-4 text-ink/30 transition group-hover:translate-x-0.5 group-hover:text-ink" />
              </span>
              <span className="mt-1 text-sm text-ink/55">{text}</span>
            </SectionLink>
          ))}
          <div className="flex flex-col justify-between rounded-3xl bg-ink p-6 text-white">
            <div>
              <p className="font-serif text-2xl italic">Looking for me?</p>
              <p className="mt-1 text-sm text-white/60">Tell me what you need and I&apos;ll get back to you.</p>
            </div>
            <GetInTouch label="Get In Touch" className="mt-5 self-start bg-lime text-ink hover:bg-lime" />
          </div>
        </div>
      </section>
    </PageShell>
  );
}
