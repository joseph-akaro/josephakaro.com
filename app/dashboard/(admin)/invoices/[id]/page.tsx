import Link from "next/link";
import { notFound } from "next/navigation";
import { Printer, Trash2 } from "lucide-react";
import { requireAdmin } from "@/lib/admin";
import { isUuid } from "@/lib/clients";
import { formatDay, getFinanceSettings, invoiceState, invoiceTotals, loadInvoices, loadProjectOptions, money, today, recentRates } from "@/lib/finance";
import { getServices } from "@/lib/services";
import { deleteInvoice, deletePayment, setInvoiceStatus } from "@/app/dashboard/finance-actions";
import { PageHeader } from "@/components/admin/PageHeader";
import { DeleteButton } from "@/components/admin/ui";
import { ConfirmForm, InvoiceForm, PaymentForm } from "@/components/admin/FinanceForms";
import { InvoiceStatePill } from "@/components/admin/FinanceBits";

const btn = "inline-flex items-center gap-2 rounded-full px-4 py-2 text-sm text-ink/70 ring-1 ring-black/10 transition hover:bg-white hover:text-ink";

function StatusButton({ id, status, label, primary }: { id: string; status: string; label: string; primary?: boolean }) {
  return (
    <form action={setInvoiceStatus}>
      <input type="hidden" name="id" value={id} />
      <input type="hidden" name="status" value={status} />
      <button type="submit" className={primary ? "rounded-full bg-ink px-4 py-2 text-sm text-white transition hover:bg-black" : btn}>{label}</button>
    </form>
  );
}

export default async function InvoicePage({ params, searchParams }: { params: Promise<{ id: string }>; searchParams: Promise<Record<string, string | undefined>> }) {
  const { sql } = await requireAdmin();
  const { id } = await params;
  const query = await searchParams;
  if (!isUuid(id)) notFound();

  const [[invoice], projects, settings, services] = await Promise.all([
    loadInvoices(sql, { id }),
    loadProjectOptions(sql),
    getFinanceSettings(),
    getServices(),
  ]);
  if (!invoice) notFound();
  const rates = await recentRates(sql, settings.baseCurrency);

  const now = today();
  const state = invoiceState(invoice, invoice.payments, now);
  const totals = invoiceTotals(invoice, invoice.payments);
  const project = projects.find((p) => p.id === invoice.client_project_id);

  return (
    <>
      <Link href="/dashboard/invoices" className="text-sm text-ink/50 hover:text-ink">← Invoices</Link>
      <div className="flex flex-wrap items-start justify-between gap-4">
        <PageHeader title={`Invoice ${invoice.number}`} subtitle={`${invoice.client_name}${project ? ` · ${project.title}` : ""}`} />
        <div className="flex flex-wrap items-center gap-2">
          <InvoiceStatePill state={state} />
          <a href={`/dashboard/invoice-print/${invoice.id}`} target="_blank" className={btn}><Printer className="size-4" /> Print / PDF</a>
          {invoice.status === "draft" && <StatusButton id={invoice.id} status="sent" label="Mark as sent" primary />}
          {invoice.status === "sent" && totals.paid === 0 && <StatusButton id={invoice.id} status="draft" label="Back to draft" />}
          {invoice.status !== "void" && <StatusButton id={invoice.id} status="void" label="Void" />}
          {invoice.status === "void" && <StatusButton id={invoice.id} status="sent" label="Reopen" />}
        </div>
      </div>
      {query.saved && <p className="mb-6 rounded-xl border border-lime-300 bg-lime-50 px-4 py-3 text-sm text-lime-900">Invoice created. Mark it as sent once it&apos;s with the client.</p>}

      <div className="grid gap-6 lg:grid-cols-[minmax(0,1fr)_22rem] lg:items-start">
        <InvoiceForm
          key={invoice.updated_at}
          invoice={invoice}
          defaults={{ number: invoice.number, issue_date: invoice.issue_date, due_date: invoice.due_date ?? "" }}
          projects={projects}
          categories={[...services.packages.map((p) => p.name), "Other"]}
          settings={settings}
          rates={rates}
        />

        <aside className="space-y-4 lg:sticky lg:top-6">
          <section className="rounded-3xl bg-white p-6 shadow-sm ring-1 ring-black/5">
            <h2 className="text-lg tracking-tight">Payments</h2>
            <dl className="mt-4 space-y-1.5 text-sm">
              <div className="flex justify-between"><dt className="text-ink/55">Client pays</dt><dd className="tabular-nums">{money(totals.due, invoice.currency)}</dd></div>
              <div className="flex justify-between"><dt className="text-ink/55">Received</dt><dd className="tabular-nums">{money(totals.paid, invoice.currency)}</dd></div>
              <div className="flex justify-between border-t border-black/5 pt-1.5 font-medium"><dt>Balance</dt><dd className="tabular-nums">{money(totals.balance, invoice.currency)}</dd></div>
              {invoice.currency !== settings.baseCurrency && (
                <p className="pt-1 text-xs text-ink/45">≈ {money(totals.balance * invoice.fx_rate, settings.baseCurrency)} at {invoice.fx_rate} {settings.baseCurrency}/{invoice.currency}</p>
              )}
            </dl>

            {invoice.payments.length > 0 && (
              <ul className="mt-5 divide-y divide-black/5 border-t border-black/5">
                {invoice.payments.map((p) => (
                  <li key={p.id} className="flex items-center gap-3 py-3 text-sm">
                    <div className="min-w-0 flex-1">
                      <p className="tabular-nums">{money(p.amount, invoice.currency)}</p>
                      <p className="truncate text-xs text-ink/50">{formatDay(p.paid_on)}{p.method && ` · ${p.method}`}{p.reference && ` · ${p.reference}`}</p>
                    </div>
                    <ConfirmForm action={deletePayment} message={`Delete the ${money(p.amount, invoice.currency)} payment from ${formatDay(p.paid_on)}?`}>
                      <input type="hidden" name="id" value={p.id} />
                      <input type="hidden" name="invoice_id" value={invoice.id} />
                      <button type="submit" aria-label="Delete payment" className="grid size-8 place-items-center rounded-full text-ink/35 transition hover:bg-red-50 hover:text-red-600">
                        <Trash2 className="size-4" />
                      </button>
                    </ConfirmForm>
                  </li>
                ))}
              </ul>
            )}
          </section>

          {invoice.status !== "void" && totals.balance > 0 && (
            <section className="rounded-3xl bg-white p-6 shadow-sm ring-1 ring-black/5">
              <h2 className="mb-4 text-lg tracking-tight">Record a payment</h2>
              <PaymentForm invoiceId={invoice.id} balance={totals.balance} currency={invoice.currency} today={now} />
            </section>
          )}

          <div className="flex justify-end">
            <DeleteButton action={deleteInvoice} id={invoice.id} label={`invoice ${invoice.number}`} />
          </div>
        </aside>
      </div>
    </>
  );
}
