import Link from "next/link";
import { ArrowRight } from "lucide-react";
import { getProjects } from "@/lib/content";
import ProjectCard from "./ProjectCard";
import { Kicker, SectionTitle } from "./site/Shared";

/** Homepage "Selected Works": featured projects, each linking to its detail page. */
export default async function Projects() {
  const projects = await getProjects({ featuredOnly: true });

  return (
    <section id="projects" className="relative isolate py-20">
      <div className="glow-center pointer-events-none absolute inset-x-0 top-0 -z-10 h-[420px]" />
      <div className="mx-auto max-w-7xl px-6 sm:px-10">
        <div className="text-center">
          <Kicker>Best Projects</Kicker>
          <SectionTitle className="mt-2">Selected Works</SectionTitle>
        </div>

        <div className="mt-14 grid gap-x-8 gap-y-12 sm:grid-cols-2">
          {projects.map((p) => <ProjectCard key={p.id} project={p} />)}
        </div>

        <div className="mt-14 text-center">
          <Link href="/projects" className="inline-flex items-center gap-2 rounded-full border border-black/10 px-5 py-2.5 text-sm text-ink transition hover:bg-neutral-100">
            View all projects <ArrowRight className="size-4" />
          </Link>
        </div>
      </div>
    </section>
  );
}
