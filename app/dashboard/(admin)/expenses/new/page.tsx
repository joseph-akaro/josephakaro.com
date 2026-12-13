import Link from "next/link";
import { requireAdmin } from "@/lib/admin";
import { getFinanceSettings, loadProjectOptions, today, recentRates } from "@/lib/finance";
import { PageHeader } from "@/components/admin/PageHeader";
import { ExpenseForm } from "@/components/admin/FinanceForms";

export default async function NewExpense({ searchParams }: { searchParams: Promise<Record<string, string | undefined>> }) {
  const { sql } = await requireAdmin();
  const { saved } = await searchParams;
  const [projects, settings] = await Promise.all([loadProjectOptions(sql), getFinanceSettings()]);
  const rates = await recentRates(sql, settings.baseCurrency);
  return (
    <div className="mx-auto max-w-3xl">
      <Link href="/dashboard/expenses" className="text-sm text-ink/50 hover:text-ink">← Expenses</Link>
      <PageHeader title="Add expense" />
      {saved && <p className="mb-6 rounded-xl border border-lime-300 bg-lime-50 px-4 py-3 text-sm text-lime-900">Expense saved. Add the next one.</p>}
      <ExpenseForm projects={projects} settings={settings} today={today()} rates={rates} />
    </div>
  );
}
