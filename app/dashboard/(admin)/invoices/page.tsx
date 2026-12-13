import Link from "next/link";
import { requireAdmin } from "@/lib/admin";
import { formatDay, getFinanceSettings, invoiceState, invoiceTotals, loadInvoices, money, today, type InvoiceState } from "@/lib/finance";
import { Notice, PageHeader } from "@/components/admin/PageHeader";
import { Kpi } from "@/components/admin/Charts";
import { ExportLink, InvoiceStatePill } from "@/components/admin/FinanceBits";
import { cn } from "@/lib/utils";

const filters: { key: string; label: string; match: (s: InvoiceState) => boolean }[] = [
  { key: "all", label: "All", match: () => true },
  { key: "unpaid", label: "Unpaid", match: (s) => s === "sent" || s === "partial" || s === "overdue" },
  { key: "overdue", label: "Overdue", match: (s) => s === "overdue" },
  { key: "paid", label: "Paid", match: (s) => s === "paid" },
  { key: "draft", label: "Drafts", match: (s) => s === "draft" },
];

export default async function InvoicesPage({ searchParams }: { searchParams: Promise<Record<string, string | undefined>> }) {
  const { sql } = await requireAdmin();
  const query = await searchParams;
  const [invoices, settings] = await Promise.all([loadInvoices(sql), getFinanceSettings()]);
  const base = settings.baseCurrency;
  const now = today();
  const month = now.slice(0, 7);

  const rows = invoices.map((inv) => ({ inv, state: invoiceState(inv, inv.payments, now), totals: invoiceTotals(inv, inv.payments) }));
  const open = rows.filter((r) => ["sent", "partial", "overdue"].includes(r.state));
  const outstanding = open.reduce((s, r) => s + r.totals.balance * r.inv.fx_rate, 0);
  const overdue = open.filter((r) => r.state === "overdue");
  const overdueSum = overdue.reduce((s, r) => s + r.totals.balance * r.inv.fx_rate, 0);
  const receivedThisMonth = invoices.flatMap((i) => i.payments.filter((p) => p.paid_on.startsWith(month)).map((p) => p.amount * i.fx_rate)).reduce((a, b) => a + b, 0);

  const filter = filters.find((f) => f.key === query.show) ?? filters[0];
  const shown = rows.filter((r) => filter.match(r.state));

  return (
    <>
      <PageHeader title="Invoices" subtitle="Bill clients, record what they pay and see what's still owed." action={{ href: "/dashboard/invoices/new", label: "New invoice" }} />
      <Notice params={query} />

      <div className="mb-6 grid gap-4 sm:grid-cols-3">
        <Kpi label="Outstanding" value={money(outstanding, base)} sub={`${open.length} unpaid invoice${open.length === 1 ? "" : "s"}`} />
        <Kpi label="Overdue" value={money(overdueSum, base)} sub={overdue.length ? `${overdue.length} past the due date` : "Nothing overdue"} tone={overdue.length ? "warn" : undefined} />
        <Kpi label="Received this month" value={money(receivedThisMonth, base)} tone="dark" />
      </div>

      <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
        <nav className="flex flex-wrap gap-1" aria-label="Filter invoices">
          {filters.map((f) => (
            <Link
              key={f.key}
              href={f.key === "all" ? "/dashboard/invoices" : `/dashboard/invoices?show=${f.key}`}
              aria-current={f === filter ? "page" : undefined}
              className={cn("rounded-full px-3.5 py-1.5 text-sm transition", f === filter ? "bg-ink text-white" : "text-ink/60 ring-1 ring-black/10 hover:bg-white hover:text-ink")}
            >
              {f.label} <span className="opacity-60">{rows.filter((r) => f.match(r.state)).length}</span>
            </Link>
          ))}
        </nav>
        <div className="flex gap-2">
          <ExportLink type="invoices" period="all" label="Invoices CSV" />
          <ExportLink type="payments" period="all" label="Payments CSV" />
        </div>
      </div>

      {shown.length === 0 ? (
        <div className="rounded-3xl bg-white p-10 text-center ring-1 ring-black/5">
          <p className="font-medium">{invoices.length ? "No invoices match this filter" : "No invoices yet"}</p>
          <p className="mx-auto mt-1 max-w-md text-sm text-ink/55">
            Create an invoice for a client, print it to PDF, and record payments as they come in. Your revenue and tax figures are worked out from them.
          </p>
        </div>
      ) : (
        <div className="overflow-x-auto rounded-3xl bg-white shadow-sm ring-1 ring-black/5">
          <table className="w-full min-w-[40rem] text-sm">
            <thead className="border-b border-black/5 text-left text-xs text-ink/50">
              <tr>
                <th className="px-5 py-3 font-normal">Invoice</th>
                <th className="px-3 py-3 font-normal">Client</th>
                <th className="px-3 py-3 font-normal">Issued</th>
                <th className="px-3 py-3 font-normal">Due</th>
                <th className="px-3 py-3 text-right font-normal">Total</th>
                <th className="px-3 py-3 text-right font-normal">Balance</th>
                <th className="px-5 py-3 font-normal">Status</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-black/5">
              {shown.map(({ inv, state, totals }) => (
                <tr key={inv.id} className="hover:bg-neutral-50">
                  <td className="px-5 py-3.5"><Link href={`/dashboard/invoices/${inv.id}`} className="font-medium hover:underline">{inv.number}</Link></td>
                  <td className="max-w-48 truncate px-3 py-3.5">{inv.client_name}{inv.category && <span className="block text-xs text-ink/45">{inv.category}</span>}</td>
                  <td className="whitespace-nowrap px-3 py-3.5 text-ink/60">{formatDay(inv.issue_date)}</td>
                  <td className={cn("whitespace-nowrap px-3 py-3.5", state === "overdue" ? "text-red-700" : "text-ink/60")}>{formatDay(inv.due_date)}</td>
                  <td className="whitespace-nowrap px-3 py-3.5 text-right tabular-nums">{money(totals.total, inv.currency)}</td>
                  <td className="whitespace-nowrap px-3 py-3.5 text-right tabular-nums text-ink/60">{state === "void" || state === "draft" ? "—" : money(totals.balance, inv.currency)}</td>
                  <td className="px-5 py-3.5"><InvoiceStatePill state={state} /></td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </>
  );
}
