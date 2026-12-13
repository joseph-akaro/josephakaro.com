import Link from "next/link";
import { requireAdmin } from "@/lib/admin";
import { getFinanceSettings } from "@/lib/finance";
import { PageHeader } from "@/components/admin/PageHeader";
import { FinanceSettingsForm } from "@/components/admin/FinanceForms";

export default async function FinanceSettingsPage() {
  await requireAdmin();
  const settings = await getFinanceSettings();
  return (
    <div className="mx-auto max-w-3xl">
      <Link href="/dashboard/analytics" className="text-sm text-ink/50 hover:text-ink">← Analytics</Link>
      <PageHeader title="Tax & currency" subtitle="Your business details, base currency, tax rates and expense categories." />
      <FinanceSettingsForm settings={settings} />
    </div>
  );
}
