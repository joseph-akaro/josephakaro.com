import { requireAdmin } from "@/lib/admin";
import { buildReport, type ClientRow, type Lead } from "@/lib/analytics";
import { getFinanceSettings, loadInvoices, toExpense } from "@/lib/finance";
import { serialize } from "@/lib/db";
import { AnalyticsView } from "@/components/admin/AnalyticsView";

export default async function AnalyticsPage({ searchParams }: { searchParams: Promise<Record<string, string | undefined>> }) {
  const { sql } = await requireAdmin();
  const { period } = await searchParams;
  const [invoices, expenseRows, leads, clients, settings] = await Promise.all([
    loadInvoices(sql),
    sql`select * from expenses`,
    sql`select id, created_at, inquiry_type, budget, status, source from inquiries`.then((r) => serialize<Lead>(r)),
    sql`select id, inquiry_id, created_at, client_name, company, title from client_projects`.then((r) => serialize<ClientRow>(r)),
    getFinanceSettings(),
  ]);

  const report = buildReport({ invoices, expenses: expenseRows.map(toExpense), leads, clients }, settings, period);
  return <AnalyticsView report={report} settings={settings} />;
}
