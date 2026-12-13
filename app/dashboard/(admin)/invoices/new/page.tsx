import Link from "next/link";
import { requireAdmin } from "@/lib/admin";
import { isUuid } from "@/lib/clients";
import { getFinanceSettings, loadProjectOptions, nextInvoiceNumber, today, recentRates } from "@/lib/finance";
import { getServices } from "@/lib/services";
import { PageHeader } from "@/components/admin/PageHeader";
import { InvoiceForm } from "@/components/admin/FinanceForms";

export default async function NewInvoice({ searchParams }: { searchParams: Promise<Record<string, string | undefined>> }) {
  const { sql } = await requireAdmin();
  const { project } = await searchParams;
  const settings = await getFinanceSettings();
  const [projects, number, services, rates] = await Promise.all([loadProjectOptions(sql), nextInvoiceNumber(settings.invoicePrefix), getServices(), recentRates(sql, settings.baseCurrency)]);

  const issue = today();
  const due = new Date(Date.parse(issue) + settings.paymentTermsDays * 86_400_000).toISOString().slice(0, 10);
  const preset = project && isUuid(project) ? projects.find((p) => p.id === project) : undefined;

  return (
    <div className="mx-auto max-w-4xl">
      <Link href="/dashboard/invoices" className="text-sm text-ink/50 hover:text-ink">← Invoices</Link>
      <PageHeader title="New invoice" subtitle="Saved as a draft until you mark it sent." />
      <InvoiceForm
        defaults={{ number, issue_date: issue, due_date: due, project: preset }}
        projects={projects}
        categories={[...services.packages.map((p) => p.name), "Other"]}
        settings={settings}
          rates={rates}
      />
    </div>
  );
}
