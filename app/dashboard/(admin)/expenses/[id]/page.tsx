import Link from "next/link";
import { notFound } from "next/navigation";
import { requireAdmin } from "@/lib/admin";
import { isUuid } from "@/lib/clients";
import { getFinanceSettings, loadProjectOptions, toExpense, today, recentRates } from "@/lib/finance";
import { deleteExpense } from "@/app/dashboard/finance-actions";
import { PageHeader } from "@/components/admin/PageHeader";
import { DeleteButton } from "@/components/admin/ui";
import { ExpenseForm } from "@/components/admin/FinanceForms";

export default async function EditExpense({ params }: { params: Promise<{ id: string }> }) {
  const { sql } = await requireAdmin();
  const { id } = await params;
  if (!isUuid(id)) notFound();
  const [[row], projects, settings] = await Promise.all([sql`select * from expenses where id = ${id}`, loadProjectOptions(sql), getFinanceSettings()]);
  if (!row) notFound();
  const expense = toExpense(row);
  const rates = await recentRates(sql, settings.baseCurrency);

  return (
    <div className="mx-auto max-w-3xl">
      <Link href="/dashboard/expenses" className="text-sm text-ink/50 hover:text-ink">← Expenses</Link>
      <PageHeader title={expense.vendor} />
      <ExpenseForm expense={expense} projects={projects} settings={settings} today={today()} rates={rates} />
      <div className="mt-6 flex justify-end">
        <DeleteButton action={deleteExpense} id={expense.id} label={`expense to ${expense.vendor}`} />
      </div>
    </div>
  );
}
