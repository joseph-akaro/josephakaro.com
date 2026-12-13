import Link from "next/link";
import { notFound } from "next/navigation";
import { requireAdmin } from "@/lib/admin";
import { isUuid } from "@/lib/clients";
import { formatDay, getFinanceSettings, invoiceState, invoiceTotals, loadInvoices, money } from "@/lib/finance";
import { PrintButton } from "@/components/admin/PrintButton";

export const dynamic = "force-dynamic";
export const metadata = { robots: { index: false } };

export default async function PrintInvoice({ params }: { params: Promise<{ id: string }> }) {
  const { sql } = await requireAdmin();
  const { id } = await params;
  if (!isUuid(id)) notFound();
  const [[invoice], settings] = await Promise.all([loadInvoices(sql, { id }), getFinanceSettings()]);
  if (!invoice) notFound();

  const t = invoiceTotals(invoice, invoice.payments);
  const state = invoiceState(invoice, invoice.payments);
  const c = invoice.currency;

  return (
    <div className="min-h-dvh bg-neutral-100 py-8 text-ink print:bg-white print:py-0">
      <title>{`Invoice ${invoice.number} · ${settings.businessName}`}</title>
      <div className="mx-auto mb-6 flex max-w-[52rem] items-center justify-between px-4 print:hidden">
        <Link href={`/dashboard/invoices/${invoice.id}`} className="text-sm text-ink/55 hover:text-ink">← Back to invoice</Link>
        <PrintButton />
      </div>

      <article className="mx-auto max-w-[52rem] bg-white p-10 shadow-sm sm:p-14 print:max-w-none print:p-0 print:shadow-none">
        <header className="flex flex-wrap items-start justify-between gap-8">
          <div>
            <p className="font-serif text-4xl italic">{settings.businessName}</p>
            <div className="mt-2 space-y-0.5 text-sm text-ink/60">
              {settings.businessAddress && <p className="whitespace-pre-line">{settings.businessAddress}</p>}
              {settings.businessEmail && <p>{settings.businessEmail}</p>}
              {settings.taxId && <p>Tax ID: {settings.taxId}</p>}
            </div>
          </div>
          <div className="text-right">
            <p className="text-3xl tracking-tight">{invoice.status === "void" ? "Void invoice" : "Invoice"}</p>
            <p className="mt-1 text-sm text-ink/60">{invoice.number}</p>
            {state === "paid" && <p className="mt-3 inline-block rounded-full bg-lime px-3 py-1 text-xs font-medium">Paid</p>}
          </div>
        </header>

        <section className="mt-12 grid gap-8 text-sm sm:grid-cols-2">
          <div>
            <p className="text-xs uppercase tracking-wider text-ink/45">Bill to</p>
            <p className="mt-2 font-medium">{invoice.client_name}</p>
            {invoice.client_address && <p className="whitespace-pre-line text-ink/65">{invoice.client_address}</p>}
            {invoice.client_email && <p className="text-ink/65">{invoice.client_email}</p>}
          </div>
          <dl className="grid grid-cols-[auto_1fr] gap-x-6 gap-y-1 sm:justify-self-end">
            <dt className="text-ink/45">Issued</dt><dd>{formatDay(invoice.issue_date)}</dd>
            {invoice.due_date && <><dt className="text-ink/45">Due</dt><dd>{formatDay(invoice.due_date)}</dd></>}
            {invoice.category && <><dt className="text-ink/45">Service</dt><dd>{invoice.category}</dd></>}
          </dl>
        </section>

        <table className="mt-12 w-full text-sm">
          <thead>
            <tr className="border-b border-ink text-left text-xs uppercase tracking-wider text-ink/55">
              <th className="pb-2 font-normal">Description</th>
              <th className="pb-2 text-right font-normal">Qty</th>
              <th className="pb-2 text-right font-normal">Unit price</th>
              <th className="pb-2 text-right font-normal">Amount</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-black/10">
            {invoice.items.map((i, n) => (
              <tr key={n}>
                <td className="py-3 pr-4">{i.description}</td>
                <td className="py-3 text-right tabular-nums">{i.quantity}</td>
                <td className="py-3 text-right tabular-nums">{money(i.unit_price, c)}</td>
                <td className="py-3 text-right tabular-nums">{money(i.quantity * i.unit_price, c)}</td>
              </tr>
            ))}
          </tbody>
        </table>

        <dl className="ml-auto mt-6 max-w-xs space-y-1.5 text-sm">
          <div className="flex justify-between"><dt className="text-ink/55">Subtotal</dt><dd className="tabular-nums">{money(t.subtotal, c)}</dd></div>
          {t.tax > 0 && <div className="flex justify-between"><dt className="text-ink/55">VAT ({invoice.tax_rate}%)</dt><dd className="tabular-nums">{money(t.tax, c)}</dd></div>}
          <div className="flex justify-between border-t border-ink pt-2 text-base font-medium"><dt>Total</dt><dd className="tabular-nums">{money(t.total, c)}</dd></div>
          {t.withholding > 0 && (
            <>
              <div className="flex justify-between text-ink/55"><dt>Withholding tax ({invoice.withholding_rate}%)</dt><dd className="tabular-nums">−{money(t.withholding, c)}</dd></div>
              <div className="flex justify-between font-medium"><dt>Amount payable</dt><dd className="tabular-nums">{money(t.due, c)}</dd></div>
            </>
          )}
          {t.paid > 0 && (
            <>
              <div className="flex justify-between text-ink/55"><dt>Paid</dt><dd className="tabular-nums">−{money(t.paid, c)}</dd></div>
              <div className="flex justify-between font-medium"><dt>Balance due</dt><dd className="tabular-nums">{money(t.balance, c)}</dd></div>
            </>
          )}
        </dl>

        {(settings.paymentDetails || invoice.notes) && (
          <section className="mt-14 grid gap-8 border-t border-black/10 pt-8 text-sm sm:grid-cols-2">
            {settings.paymentDetails && (
              <div>
                <p className="text-xs uppercase tracking-wider text-ink/45">How to pay</p>
                <p className="mt-2 whitespace-pre-line text-ink/75">{settings.paymentDetails}</p>
              </div>
            )}
            {invoice.notes && (
              <div>
                <p className="text-xs uppercase tracking-wider text-ink/45">Notes</p>
                <p className="mt-2 whitespace-pre-line text-ink/75">{invoice.notes}</p>
              </div>
            )}
          </section>
        )}
      </article>
    </div>
  );
}
