import Link from "next/link";
import { Settings2 } from "lucide-react";
import type { Report } from "@/lib/analytics";
import { formatDay, money, type FinanceSettings } from "@/lib/finance";
import { PageHeader } from "@/components/admin/PageHeader";
import { ChartCard, Funnel, Kpi, MonthlyBars, RankedBars, seriesColor } from "@/components/admin/Charts";
import { ExportLink, InvoiceStatePill, PeriodTabs } from "@/components/admin/FinanceBits";

const pct = (n: number | null) => (n === null ? "—" : `${Math.round(n * 100)}%`);

function vs(changeText: string | null, label: string) {
  return changeText ? `${changeText} vs previous ${label}` : undefined;
}

export function AnalyticsView({ report, settings, basePath = "/dashboard/analytics" }: { report: Report; settings: FinanceSettings; basePath?: string }) {
  const { kpis, tax, range } = report;
  const base = settings.baseCurrency;
  const m = (n: number) => money(n, base, { cents: false });
  const compact = (n: number) => money(n, base, { compact: true });
  const periodWord = range.key === "month" || range.key === "last-month" ? "month" : range.key === "quarter" ? "quarter" : range.key === "12m" ? "12 months" : "year";
  const count = (n: number) => String(Math.round(n));

  return (
    <>
      <PageHeader title="Analytics" subtitle="Leads, sales, money in and out, and what to set aside for tax." />

      <div className="mb-6 flex flex-wrap items-center justify-between gap-3">
        <PeriodTabs current={range.key} basePath={basePath} />
        <div className="flex flex-wrap gap-2">
          <Link href="/dashboard/analytics/settings" className="inline-flex items-center gap-1.5 rounded-full px-3.5 py-1.5 text-sm text-ink/70 ring-1 ring-black/10 transition hover:bg-white hover:text-ink">
            <Settings2 className="size-3.5" /> Tax & currency
          </Link>
        </div>
      </div>

      <h2 className="mb-3 text-xs uppercase tracking-wider text-ink/45">Money · {range.label}</h2>
      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <Kpi label="Revenue" value={m(kpis.revenue)} sub={vs(kpis.revenueChange, periodWord) ?? `Paid invoices, excl. VAT`} />
        <Kpi label="Expenses" value={m(kpis.costs)} sub={vs(kpis.costsChange, periodWord)} href="/dashboard/expenses" />
        <Kpi label="Profit" value={m(kpis.profit)} sub={kpis.margin !== null ? `${pct(kpis.margin)} margin${kpis.profitChange ? ` · ${kpis.profitChange}` : ""}` : undefined} tone="dark" />
        <Kpi
          label="Owed to you now"
          value={m(kpis.outstanding)}
          sub={kpis.overdueCount ? `${m(kpis.overdueSum)} overdue on ${kpis.overdueCount} invoice${kpis.overdueCount === 1 ? "" : "s"}` : `${kpis.openCount} unpaid invoice${kpis.openCount === 1 ? "" : "s"}`}
          tone={kpis.overdueCount ? "warn" : undefined}
          href="/dashboard/invoices?show=unpaid"
        />
      </div>

      <h2 className="mb-3 mt-8 text-xs uppercase tracking-wider text-ink/45">Sales · {range.label}</h2>
      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <Kpi label="New leads" value={String(kpis.leads)} sub={vs(kpis.leadsChange, periodWord)} href="/dashboard/inquiries" />
        <Kpi label="Lead → client rate" value={pct(kpis.conversion)} sub="Inquiries that became client projects" />
        <Kpi label="New clients" value={String(kpis.newClients)} href="/dashboard/clients" />
        <Kpi label="Average project value" value={kpis.avgProjectValue ? m(kpis.avgProjectValue) : "—"} sub="Invoiced per client project, all time" />
      </div>

      <div className="mt-8 grid gap-4 xl:grid-cols-3">
        <ChartCard title="Revenue and expenses" subtitle="Last 12 months, by month paid" className="xl:col-span-2">
          <MonthlyBars
            months={report.monthly.map((x) => ({ label: x.label, values: [x.revenue, x.costs] }))}
            series={[{ name: "Revenue", color: seriesColor.blue }, { name: "Expenses", color: seriesColor.orange }]}
            format={compact}
          />
        </ChartCard>

        <ChartCard title="Tax" subtitle={`${range.label} · estimate`}>
          <dl className="space-y-2 text-sm">
            {settings.vatRegistered && (
              <>
                <div className="flex justify-between gap-3"><dt className="text-ink/60">VAT collected</dt><dd className="tabular-nums">{m(tax.vatCollected)}</dd></div>
                <div className="flex justify-between gap-3"><dt className="text-ink/60">VAT on expenses</dt><dd className="tabular-nums">−{m(tax.vatOnExpenses)}</dd></div>
                <div className="flex justify-between gap-3 border-b border-black/5 pb-2 font-medium"><dt>VAT to pay</dt><dd className="tabular-nums">{m(tax.vatPayable)}</dd></div>
              </>
            )}
            <div className="flex justify-between gap-3"><dt className="text-ink/60">Taxable profit</dt><dd className="tabular-nums">{m(tax.taxableProfit)}</dd></div>
            <div className="flex justify-between gap-3"><dt className="text-ink/60">Income tax at {settings.incomeTaxRate}%</dt><dd className="tabular-nums">{m(tax.incomeTax)}</dd></div>
            {tax.withheld > 0 && <div className="flex justify-between gap-3"><dt className="text-ink/60">Already withheld by clients</dt><dd className="tabular-nums">−{m(tax.withheld)}</dd></div>}
          </dl>
          <div className="mt-4 rounded-2xl bg-lime p-4">
            <p className="text-xs text-ink/70">Set aside for tax</p>
            <p className="text-2xl tracking-tight tabular-nums">{m(tax.setAside)}</p>
          </div>
          <p className="mt-3 text-xs text-ink/45">
            A guide using the rates in <Link href="/dashboard/analytics/settings" className="underline underline-offset-2 hover:text-ink">Tax & currency</Link>. Confirm what you owe with your accountant or tax office.
          </p>
        </ChartCard>
      </div>

      <div className="mt-4 grid gap-4 lg:grid-cols-2">
        <ChartCard title="Leads per month" subtitle="Last 12 months">
          <MonthlyBars months={report.monthly.map((x) => ({ label: x.label, values: [x.leads] }))} series={[{ name: "Leads", color: seriesColor.blue }]} format={count} height={150} />
        </ChartCard>
        <ChartCard title="Sales funnel" subtitle={`Inquiries received ${range.label.toLowerCase()}`}>
          <Funnel steps={report.funnel} />
          <p className="mt-4 text-xs text-ink/45">Clients count here when you create their project from the inquiry.</p>
        </ChartCard>
      </div>

      <div className="mt-4 grid gap-4 lg:grid-cols-3">
        <ChartCard title="Where leads come from" subtitle={range.label}>
          <RankedBars rows={report.breakdowns.sources} format={count} empty="No leads in this period" />
        </ChartCard>
        <ChartCard title="Budgets" subtitle="What leads said they'd spend">
          <RankedBars rows={report.breakdowns.budgets} format={count} empty="No leads in this period" />
        </ChartCard>
        <ChartCard title="What they need" subtitle="Inquiry type">
          <RankedBars rows={report.breakdowns.types} format={count} empty="No leads in this period" />
        </ChartCard>
      </div>

      <div className="mt-4 grid gap-4 lg:grid-cols-3">
        <ChartCard title="Revenue by client" subtitle={range.label}>
          <RankedBars rows={report.breakdowns.revenueByClient} format={m} empty="No payments in this period" />
        </ChartCard>
        <ChartCard title="Revenue by service" subtitle={range.label}>
          <RankedBars rows={report.breakdowns.revenueByService} format={m} empty="No payments in this period" />
        </ChartCard>
        <ChartCard title="Expenses by category" subtitle={range.label}>
          <RankedBars rows={report.breakdowns.costsByCategory} format={m} color={seriesColor.orange} empty="No expenses in this period" />
        </ChartCard>
      </div>

      <div className="mt-4 grid gap-4 lg:grid-cols-[minmax(0,1.4fr)_minmax(0,1fr)]">
        <ChartCard title="Unpaid invoices" subtitle="Oldest due date first" action={<Link href="/dashboard/invoices?show=unpaid" className="text-xs text-ink/50 hover:text-ink">All invoices →</Link>}>
          {report.unpaid.length === 0 ? (
            <p className="py-6 text-center text-xs text-ink/40">Nothing owed right now.</p>
          ) : (
            <ul className="divide-y divide-black/5">
              {report.unpaid.map((u) => (
                <li key={u.id}>
                  <Link href={`/dashboard/invoices/${u.id}`} className="flex items-center gap-3 py-3 text-sm hover:opacity-70">
                    <span className="min-w-0 flex-1">
                      <span className="font-medium">{u.number}</span> <span className="text-ink/55">· {u.client}</span>
                      <span className="block text-xs text-ink/45">Due {formatDay(u.due)}</span>
                    </span>
                    <span className="tabular-nums">{money(u.balance, u.currency)}</span>
                    <InvoiceStatePill state={u.state} />
                  </Link>
                </li>
              ))}
            </ul>
          )}
        </ChartCard>

        <ChartCard title="Records for your accountant" subtitle={`CSV files for ${range.label.toLowerCase()}`}>
          <p className="mb-4 text-sm text-ink/60">Download what happened in this period. Open the files in Excel or Google Sheets.</p>
          <div className="flex flex-wrap gap-2">
            <ExportLink type="payments" period={range.key} label="Payments received" />
            <ExportLink type="invoices" period={range.key} label="Invoices issued" />
            <ExportLink type="expenses" period={range.key} label="Expenses" />
            <ExportLink type="leads" period={range.key} label="Leads" />
          </div>
          <p className="mt-4 text-xs text-ink/45">Revenue is counted when you&apos;re paid (cash basis). Invoices issued in this period come to {m(kpis.invoiced)} before VAT.</p>
        </ChartCard>
      </div>
    </>
  );
}
