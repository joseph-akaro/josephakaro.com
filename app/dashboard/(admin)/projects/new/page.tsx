import { requireAdmin } from "@/lib/admin";
import ProjectForm from "@/components/admin/ProjectForm";
import { PageHeader } from "@/components/admin/PageHeader";

export default async function NewProject() {
  await requireAdmin();
  return (
    <>
      <PageHeader title="New project" />
      <ProjectForm />
    </>
  );
}
