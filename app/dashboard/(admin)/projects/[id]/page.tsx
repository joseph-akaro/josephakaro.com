import { notFound } from "next/navigation";
import { requireAdmin } from "@/lib/admin";
import type { Project } from "@/lib/content";
import { serialize } from "@/lib/db";
import { deleteProject } from "@/app/dashboard/actions";
import ProjectForm from "@/components/admin/ProjectForm";
import { PageHeader } from "@/components/admin/PageHeader";
import { DeleteButton } from "@/components/admin/ui";

export default async function EditProject({ params }: { params: Promise<{ id: string }> }) {
  const { sql } = await requireAdmin();
  const { id } = await params;
  // Ignore malformed ids instead of letting Postgres throw on the uuid cast.
  if (!/^[0-9a-f-]{36}$/i.test(id)) notFound();
  const [project] = serialize<Project>(await sql`select * from projects where id = ${id} limit 1`);
  if (!project) notFound();

  return (
    <>
      <div className="flex flex-wrap items-start justify-between gap-4">
        <PageHeader title={`Edit “${project.title}”`} />
        <DeleteButton action={deleteProject} id={project.id} label={project.title} />
      </div>
      <ProjectForm project={project} />
    </>
  );
}
