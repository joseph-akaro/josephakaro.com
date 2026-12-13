import Link from "next/link";
import { ExternalLink } from "lucide-react";
import { requireAdmin } from "@/lib/admin";
import { expenseCost, formatDay, getFinanceSettings, inRange, money, periodRange, toExpense } from "@/lib/finance";
import { Notice, PageHeader } from "@/components/admin/PageHeader";
import { ChartCard, Kpi, RankedBars, seriesColor } from "@/components/admin/Charts";
import { ExportLink, PeriodTabs } from "@/components/admin/FinanceBits";
import { cn } from "@/lib/utils";

export default async function ExpensesPage({ searchParams }: { searchParams: Promise<Record<string, string | undefined>> }) {
  const { sql } = await requireAdmin();
  const query = await searchParams;
  const [rows, settings] = await Promise.all([sql`select * from expenses order by spent_on desc, created_at desc`, getFinanceSettings()]);
  const range = periodRange(query.period ?? "fy", settings.fiscalYearStart);
  const base = settings.baseCurrency;

  const inPeriod = rows.map(toExpense).filter((e) => inRange(e.spent_on, range));
  const category = query.category && inPeriod.some((e) => e.category === query.category) ? query.category : undefined;
  const shown = category ? inPeriod.filter((e) => e.category === category) : inPeriod;

  const total = inPeriod.reduce((s, e) => s + expenseCost(e, settings), 0);
  const deductible = inPeriod.filter((e) => e.deductible).reduce((s, e) => s + expenseCost(e, settings), 0);
  const byCategory = new Map<string, number>();
  for (const e of inPeriod) byCategory.set(e.category, (byCategory.get(e.category) ?? 0) + expenseCost(e, settings));

  return (
    <>
      <PageHeader title="Expenses" subtitle="What the business spends, for your profit and tax figures." action={{ href: "/dashboard/expenses/new", label: "Add expense" }} />
      <Notice params={query} />

      <div className="mb-6 flex flex-wrap items-center justify-between gap-3">
        <PeriodTabs current={range.key} basePath="/dashboard/expenses" />
        <ExportLink type="expenses" period={range.key} label="Export CSV" />
      </div>

      <div className="mb-6 grid gap-4 lg:grid-cols-[minmax(0,1fr)_minmax(0,1.3fr)]">
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-1">
          <Kpi label={`Spent · ${range.label}`} value={money(total, base)} sub={`${inPeriod.length} expense${inPeriod.length === 1 ? "" : "s"}`} tone="dark" />
          <Kpi label="Tax-deductible" value={money(deductible, base)} sub={total > 0 ? `${Math.round((deductible / total) * 100)}% of spending` : undefined} />
        </div>
        <ChartCard title="By category" subtitle={range.label}>
          <RankedBars rows={[...byCategory].map(([label, value]) => ({ label, value }))} format={(n) => money(n, base, { cents: false })} color={seriesColor.orange} />
        </ChartCard>
      </div>

      {byCategory.size > 1 && (
        <nav className="mb-4 flex flex-wrap gap-1" aria-label="Filter by category">
          {[undefined, ...byCategory.keys()].map((c) => {
            const params = new URLSearchParams({ period: range.key, ...(c ? { category: c } : {}) });
            return (
              <Link key={c ?? "all"} href={`/dashboard/expenses?${params}`} aria-current={c === category ? "page" : undefined}
                className={cn("rounded-full px-3 py-1 text-xs transition", c === category ? "bg-ink text-white" : "text-ink/60 ring-1 ring-black/10 hover:bg-white hover:text-ink")}>
                {c ?? "All categories"}
              </Link>
            );
          })}
        </nav>
      )}

      {shown.length === 0 ? (
        <div className="rounded-3xl bg-white p-10 text-center ring-1 ring-black/5">
          <p className="font-medium">No expenses in this period</p>
          <p className="mx-auto mt-1 max-w-md text-sm text-ink/55">Add software, hosting, internet, equipment and other business costs as you pay them. Keep a link to each receipt for your records.</p>
        </div>
      ) : (
        <div className="overflow-x-auto rounded-3xl bg-white shadow-sm ring-1 ring-black/5">
          <table className="w-full min-w-[36rem] text-sm">
            <thead className="border-b border-black/5 text-left text-xs text-ink/50">
              <tr>
                <th className="px-5 py-3 font-normal">Date</th>
                <th className="px-3 py-3 font-normal">Paid to</th>
                <th className="px-3 py-3 font-normal">Category</th>
                <th className="px-3 py-3 text-right font-normal">Amount</th>
                <th className="px-5 py-3 font-normal"><span className="sr-only">Receipt</span></th>
              </tr>
            </thead>
            <tbody className="divide-y divide-black/5">
              {shown.map((e) => (
                <tr key={e.id} className="hover:bg-neutral-50">
                  <td className="whitespace-nowrap px-5 py-3.5 text-ink/60">{formatDay(e.spent_on)}</td>
                  <td className="max-w-56 px-3 py-3.5">
                    <Link href={`/dashboard/expenses/${e.id}`} className="font-medium hover:underline">{e.vendor}</Link>
                    {e.description && <span className="block truncate text-xs text-ink/45">{e.description}</span>}
                  </td>
                  <td className="px-3 py-3.5 text-ink/65">{e.category}{!e.deductible && <span className="ml-1.5 text-xs text-ink/40">(not deductible)</span>}</td>
                  <td className="whitespace-nowrap px-3 py-3.5 text-right tabular-nums">
                    {money(e.amount, e.currency)}
                    {e.currency !== base && <span className="block text-xs text-ink/45">≈ {money(e.amount * e.fx_rate, base)}</span>}
                  </td>
                  <td className="px-5 py-3.5 text-right">
                    {e.receipt_url && (
                      <a href={e.receipt_url} target="_blank" rel="noreferrer" className="inline-flex items-center gap-1 text-xs text-ink/50 hover:text-ink">Receipt <ExternalLink className="size-3" /></a>
                    )}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </>
  );
}
