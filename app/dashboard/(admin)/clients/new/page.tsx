import { requireAdmin } from "@/lib/admin";
import { isUuid } from "@/lib/clients";
import { PageHeader } from "@/components/admin/PageHeader";
import { ClientProjectForm, type ProjectDefaults } from "@/components/admin/ClientForms";

export default async function NewClient({ searchParams }: { searchParams: Promise<{ inquiry?: string }> }) {
  const { sql } = await requireAdmin();
  const { inquiry } = await searchParams;

  // Onboarding from an inquiry pre-fills the client and brief.
  let defaults: ProjectDefaults | undefined;
  if (inquiry && isUuid(inquiry)) {
    const [q] = await sql`select id, name, email, inquiry_type, description from inquiries where id = ${inquiry}`;
    if (q) defaults = { client_name: q.name, client_email: q.email, title: `${q.inquiry_type} for ${q.name}`, summary: q.description, inquiry_id: q.id };
  }

  return (
    <>
      <PageHeader
        title="Onboard a client"
        subtitle={defaults ? "Pre-filled from their inquiry — adjust anything before saving." : "Create a project your client can follow from their portal."}
      />
      <div className="rounded-3xl bg-white p-6 shadow-sm ring-1 ring-black/5 sm:p-8">
        <ClientProjectForm defaults={defaults} />
      </div>
    </>
  );
}
