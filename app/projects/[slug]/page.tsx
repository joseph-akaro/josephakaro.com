import type { Metadata } from "next";
import Image from "next/image";
import Link from "next/link";
import { notFound } from "next/navigation";
import { ArrowLeft, ArrowRight, ArrowUpRight } from "lucide-react";
import { Github } from "@boxicons/react";
import { getProject, getProjects } from "@/lib/content";
import { Markdown } from "@/lib/markdown";
import { CoverFallback } from "@/components/ProjectCard";
import PageShell from "@/components/site/PageShell";
import { GetInTouch } from "@/components/site/Shared";

type Props = { params: Promise<{ slug: string }> };

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const project = await getProject((await params).slug);
  if (!project) return { title: "Project not found · Joseph Akaro" };
  return {
    title: `${project.title} · Joseph Akaro`,
    description: project.summary,
    openGraph: project.cover_url ? { images: [project.cover_url] } : undefined,
  };
}

export default async function ProjectPage({ params }: Props) {
  const { slug } = await params;
  const project = await getProject(slug);
  if (!project) notFound();

  // "Next project" link, wrapping around to the first.
  const all = await getProjects();
  const idx = all.findIndex((p) => p.slug === project.slug);
  const next = all.length > 1 ? all[(idx + 1) % all.length] : null;

  const facts = [
    { label: "Role", value: project.role },
    { label: "Organisation", value: project.organization },
    { label: "Timeline", value: project.period },
  ].filter((f) => f.value);

  return (
    <PageShell>
      <article className="mx-auto max-w-6xl px-6 pb-24 sm:px-10">
        <Link href="/projects" className="inline-flex items-center gap-2 text-sm text-ink/60 transition hover:text-ink">
          <ArrowLeft className="size-4" /> All projects
        </Link>

        <header className="mt-8 grid gap-8 md:grid-cols-[1.4fr_1fr] md:items-end">
          <div>
            {project.organization && (
              <p className="font-serif text-xl italic text-ink/60">/ {project.organization}</p>
            )}
            <h1 className="mt-2 text-5xl tracking-tight text-ink sm:text-7xl">{project.title}</h1>
            <p className="mt-5 max-w-xl text-lg leading-relaxed text-ink/65">{project.summary}</p>
          </div>
          <div className="flex flex-wrap gap-3 md:justify-end">
            {project.live_url && (
              <a href={project.live_url} target="_blank" rel="noopener noreferrer" className="inline-flex items-center gap-2 rounded-full bg-ink px-5 py-2.5 text-sm text-white transition hover:-translate-y-0.5">
                Visit live site <ArrowUpRight className="size-4" />
              </a>
            )}
            {project.repo_url && (
              <a href={project.repo_url} target="_blank" rel="noopener noreferrer" className="inline-flex items-center gap-2 rounded-full border border-black/10 bg-white px-5 py-2.5 text-sm text-ink transition hover:bg-neutral-100">
                <Github className="size-4" /> Source code
              </a>
            )}
          </div>
        </header>

        <div className="mt-12 rounded-[2rem] bg-neutral-100 p-3 sm:p-4">
          <div className="relative aspect-[16/9] overflow-hidden rounded-3xl bg-white">
            {project.cover_url ? (
              <Image src={project.cover_url} alt={project.title} fill priority sizes="(min-width: 1152px) 1100px, 100vw" className="object-cover" />
            ) : (
              <CoverFallback title={project.title} />
            )}
          </div>
        </div>

        <div className="mt-14 grid gap-12 md:grid-cols-[1fr_18rem]">
          <Markdown source={project.content || project.summary} />

          <aside className="h-fit space-y-8 md:sticky md:top-8">
            {facts.length > 0 && (
              <dl className="border-l border-black/10 pl-6">
                {facts.map((f) => (
                  <div key={f.label} className="border-b border-black/10 py-4 first:pt-0">
                    <dt className="font-serif text-sm italic text-ink/50">{f.label}</dt>
                    <dd className="mt-1 text-ink">{f.value}</dd>
                  </div>
                ))}
              </dl>
            )}
            {project.stack.length > 0 && (
              <div>
                <p className="font-serif text-sm italic text-ink/50">Built with</p>
                <div className="mt-3 flex flex-wrap gap-2">
                  {project.stack.map((s) => (
                    <span key={s} className="rounded-full bg-neutral-100 px-3 py-1.5 text-sm text-ink/80">{s}</span>
                  ))}
                </div>
              </div>
            )}
            {project.tags.length > 0 && (
              <div className="flex flex-wrap gap-2">
                {project.tags.map((t) => (
                  <span key={t} className="rounded-full border border-black/10 px-3 py-1 text-xs text-ink/60">{t}</span>
                ))}
              </div>
            )}
            <div className="rounded-3xl bg-ink p-6 text-white">
              <p className="font-serif text-2xl italic">Have a similar project?</p>
              <p className="mt-2 text-sm text-white/60">Let&apos;s talk about what you&apos;re building.</p>
              <GetInTouch className="mt-5 bg-lime text-ink hover:bg-lime" />
            </div>
          </aside>
        </div>

        {next && (
          <Link href={`/projects/${next.slug}`} className="group mt-20 flex items-center justify-between gap-6 border-t border-black/10 pt-8">
            <div>
              <p className="font-serif italic text-ink/50">Next project</p>
              <p className="mt-1 text-3xl tracking-tight text-ink sm:text-5xl">{next.title}</p>
            </div>
            <span className="grid size-14 shrink-0 place-items-center rounded-full bg-lime text-ink transition group-hover:translate-x-1">
              <ArrowRight className="size-6" />
            </span>
          </Link>
        )}
      </article>
    </PageShell>
  );
}
