import { requireAdmin } from "@/lib/admin";
import { getServices } from "@/lib/services";
import { PageHeader } from "@/components/admin/PageHeader";
import ServicesForm from "@/components/admin/ServicesForm";

export default async function AdminServices() {
  await requireAdmin();
  return (
    <div className="mx-auto max-w-5xl">
      <PageHeader title="Services" subtitle="Your packages, who they're for, and common questions, shown on /services." />
      <ServicesForm services={await getServices()} />
    </div>
  );
}
