import type { Metadata } from "next";
import { getProjects } from "@/lib/content";
import ProjectCard from "@/components/ProjectCard";
import PageShell from "@/components/site/PageShell";
import { Kicker, SectionTitle } from "@/components/site/Shared";

// Backoffice saves refresh pages instantly; this also picks up edits made directly in Supabase.
export const revalidate = 600;

export const metadata: Metadata = {
  title: "Projects · Joseph Akaro",
  description: "Software, platforms and tools built by Joseph Akaro.",
};

export default async function ProjectsPage() {
  const projects = await getProjects();

  return (
    <PageShell>
      <section className="mx-auto max-w-7xl px-6 pb-24 sm:px-10">
        <div className="text-center">
          <Kicker>All Projects</Kicker>
          <SectionTitle className="mt-2">
            Things I&apos;ve <span className="text-ink/35">built</span>
          </SectionTitle>
          <p className="mx-auto mt-5 max-w-xl text-sm leading-relaxed text-ink/60">
            Platforms, internal tools and websites — from backend services and APIs to complete products.
          </p>
        </div>

        {projects.length ? (
          <div className="mt-16 grid gap-x-8 gap-y-12 sm:grid-cols-2">
            {projects.map((p) => <ProjectCard key={p.id} project={p} />)}
          </div>
        ) : (
          <p className="mt-16 text-center text-ink/50">Projects are on their way.</p>
        )}
      </section>
    </PageShell>
  );
}
