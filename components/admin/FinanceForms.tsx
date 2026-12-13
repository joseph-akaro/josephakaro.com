"use client";

import { startTransition, useActionState, useEffect, useRef, useState } from "react";
import { Loader2, Plus, RefreshCw, X } from "lucide-react";
import {
  addPayment, fetchExchangeRate, saveExpense, saveFinanceSettings, saveInvoice, type FinanceFormState,
} from "@/app/dashboard/finance-actions";
import { currencyChoices, currencyDigits, invoiceTotals, money, paymentMethods, type Expense, type FinanceSettings, type Invoice, type InvoiceItem } from "@/lib/finance";
import { Field, FormError, SubmitButton, Toggle, inputClass } from "./ui";
import { cn } from "@/lib/utils";

export type ProjectOption = { id: string; title: string; client_name: string; client_email: string; company: string | null };

type Action = (prev: FinanceFormState, fd: FormData) => Promise<FinanceFormState>;

/** useActionState wired to a manual submit, so the form keeps what was typed when there's an error. */
function useFinanceForm(action: Action) {
  const [state, run, pending] = useActionState(action, undefined);
  const onSubmit = (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    const data = new FormData(e.currentTarget, (e.nativeEvent as SubmitEvent).submitter);
    startTransition(() => run(data));
  };
  return { state, pending, onSubmit };
}

function Saved({ state, text = "Saved." }: { state: FinanceFormState; text?: string }) {
  if (!state?.saved) return null;
  return <p className="rounded-xl border border-lime-300 bg-lime-50 px-4 py-3 text-sm text-lime-900">{text}</p>;
}

const card = "space-y-6 rounded-3xl bg-white p-6 shadow-sm ring-1 ring-black/5 sm:p-8";
const sectionTitle = "text-lg tracking-tight";

/** Exchange rate to the base currency: fixed at 1 when the amount is already in the base currency. */
function FxInput({ currency, base, initial, rates }: { currency: string; base: string; initial?: { currency: string; rate: number }; rates: Record<string, number> }) {
  if (currency === base) return <input name="fx_rate" value="1" readOnly className={cn(inputClass, "bg-neutral-50 text-ink/50")} />;
  const start = initial?.currency === currency ? initial.rate : rates[currency];
  return <ForeignRate key={currency} currency={currency} base={base} start={start} />;
}

function ForeignRate({ currency, base, start }: { currency: string; base: string; start?: number }) {
  const [value, setValue] = useState(start ? String(start) : "");
  const [note, setNote] = useState<{ text: string; error?: boolean } | null>(null);
  const [loading, setLoading] = useState(false);

  const useToday = async () => {
    setLoading(true);
    setNote(null);
    const res = await fetchExchangeRate(currency);
    setLoading(false);
    if ("error" in res) return setNote({ text: res.error, error: true });
    setValue(String(res.rate));
    const when = new Date(res.asOf).toLocaleString("en-GB", { day: "numeric", month: "short", hour: "2-digit", minute: "2-digit" });
    setNote({ text: `Mid-market rate, ${when}. Adjust it to what your bank credited.` });
  };

  return (
    <div className="space-y-1.5">
      <input
        name="fx_rate"
        inputMode="decimal"
        required
        value={value}
        onChange={(e) => setValue(e.target.value)}
        placeholder={`${base} for 1 ${currency || "…"}`}
        className={inputClass}
      />
      <button
        type="button"
        onClick={useToday}
        disabled={loading || currency.length !== 3}
        className="inline-flex items-center gap-1 rounded-full px-2 py-0.5 text-[11px] text-ink/60 ring-1 ring-black/10 transition hover:text-ink disabled:opacity-50"
      >
        {loading ? <Loader2 className="size-3 animate-spin" /> : <RefreshCw className="size-3" />} Use today&apos;s rate
      </button>
      {note && <p className={cn("text-[11px] leading-snug", note.error ? "text-red-600" : "text-ink/50")}>{note.text}</p>}
    </div>
  );
}

/** Currency code with one-click picks for the usual ones. */
function CurrencyInput({ value, onChange, choices }: { value: string; onChange: (c: string) => void; choices: string[] }) {
  return (
    <div className="space-y-1.5">
      <input name="currency" required maxLength={3} value={value} onChange={(e) => onChange(e.target.value.toUpperCase())} className={cn(inputClass, "uppercase")} />
      <div className="flex flex-wrap gap-1">
        {choices.map((c) => (
          <button
            key={c}
            type="button"
            onClick={() => onChange(c)}
            aria-pressed={value === c}
            className={cn("rounded-full px-2 py-0.5 text-[11px] transition", value === c ? "bg-ink text-white" : "text-ink/55 ring-1 ring-black/10 hover:text-ink")}
          >
            {c}
          </button>
        ))}
      </div>
    </div>
  );
}

/* ------------------------------------------------------------------------------------------ invoice */

type Row = { key: number; description: string; quantity: string; unit_price: string };
let rowKey = 0;
const toRow = (i?: InvoiceItem): Row => ({
  key: ++rowKey,
  description: i?.description ?? "",
  quantity: i ? String(i.quantity) : "1",
  unit_price: i ? String(i.unit_price) : "",
});

export function InvoiceForm({
  invoice,
  defaults,
  projects,
  categories,
  settings,
  rates = {},
}: {
  invoice?: Invoice;
  defaults: { number: string; issue_date: string; due_date: string; project?: ProjectOption };
  projects: ProjectOption[];
  categories: string[];
  settings: FinanceSettings;
  rates?: Record<string, number>;
}) {
  const { state, pending, onSubmit } = useFinanceForm(saveInvoice);
  const [rows, setRows] = useState<Row[]>(() => (invoice?.items.length ? invoice.items.map(toRow) : [toRow()]));
  const [currency, setCurrency] = useState(invoice?.currency ?? settings.baseCurrency);
  const [taxRate, setTaxRate] = useState(String(invoice?.tax_rate ?? (settings.vatRegistered ? settings.vatRate : 0)));
  const [whtRate, setWhtRate] = useState(String(invoice?.withholding_rate ?? settings.withholdingRate));
  const [projectId, setProjectId] = useState(invoice?.client_project_id ?? defaults.project?.id ?? "");
  const [client, setClient] = useState({
    name: invoice?.client_name ?? (defaults.project ? defaults.project.company || defaults.project.client_name : ""),
    email: invoice?.client_email ?? defaults.project?.client_email ?? "",
  });

  const items: InvoiceItem[] = rows.map((r) => ({ description: r.description, quantity: Number(r.quantity) || 0, unit_price: Number(r.unit_price) || 0 }));
  const totals = invoiceTotals({ items, tax_rate: Number(taxRate) || 0, withholding_rate: Number(whtRate) || 0 });
  const foreign = currency.toUpperCase() !== settings.baseCurrency;

  const update = (key: number, patch: Partial<Row>) => setRows((rs) => rs.map((r) => (r.key === key ? { ...r, ...patch } : r)));
  const pickProject = (id: string) => {
    setProjectId(id);
    const p = projects.find((x) => x.id === id);
    if (p) setClient({ name: p.company || p.client_name, email: p.client_email });
  };

  return (
    <form onSubmit={onSubmit} className="space-y-6">
      {invoice && <input type="hidden" name="id" value={invoice.id} />}
      <input type="hidden" name="items" value={JSON.stringify(items)} />
      <FormError message={state?.error} />
      <Saved state={state} text="Invoice saved." />

      <section className={card}>
        <h2 className={sectionTitle}>Client</h2>
        <Field label="Client project" hint="optional — links the invoice to a client in your portal">
          <select name="client_project_id" value={projectId} onChange={(e) => pickProject(e.target.value)} className={inputClass}>
            <option value="">Not linked</option>
            {projects.map((p) => (
              <option key={p.id} value={p.id}>{p.title} · {p.company || p.client_name}</option>
            ))}
          </select>
        </Field>
        <div className="grid gap-4 sm:grid-cols-2">
          <Field label="Bill to">
            <input name="client_name" required value={client.name} onChange={(e) => setClient({ ...client, name: e.target.value })} placeholder="Company or person" className={inputClass} />
          </Field>
          <Field label="Client email" hint="optional">
            <input name="client_email" type="email" value={client.email} onChange={(e) => setClient({ ...client, email: e.target.value })} className={inputClass} />
          </Field>
        </div>
        <Field label="Client address" hint="optional — shown on the invoice">
          <textarea name="client_address" rows={2} defaultValue={invoice?.client_address ?? ""} className={inputClass} />
        </Field>
      </section>

      <section className={card}>
        <h2 className={sectionTitle}>Invoice</h2>
        <div className="grid gap-4 sm:grid-cols-4">
          <Field label="Number"><input name="number" required defaultValue={invoice?.number ?? defaults.number} className={inputClass} /></Field>
          <Field label="Issued"><input name="issue_date" type="date" required defaultValue={invoice?.issue_date ?? defaults.issue_date} className={inputClass} /></Field>
          <Field label="Due"><input name="due_date" type="date" defaultValue={invoice?.due_date ?? defaults.due_date} className={inputClass} /></Field>
          <Field label="Status">
            <select name="status" defaultValue={invoice?.status ?? "draft"} className={inputClass}>
              <option value="draft">Draft</option>
              <option value="sent">Sent</option>
              <option value="void">Void</option>
            </select>
          </Field>
        </div>
        <Field label="Service" hint="used to report revenue by package">
          <input name="category" list="invoice-categories" defaultValue={invoice?.category ?? ""} placeholder="e.g. Build" className={inputClass} />
          <datalist id="invoice-categories">{categories.map((c) => <option key={c} value={c} />)}</datalist>
        </Field>
      </section>

      <section className={card}>
        <h2 className={sectionTitle}>Line items</h2>
        <div className="space-y-3">
          <div className="hidden grid-cols-[1fr_6rem_9rem_8rem_2rem] gap-3 text-xs text-ink/50 sm:grid">
            <span>Description</span><span>Qty</span><span>Unit price</span><span className="text-right">Amount</span><span />
          </div>
          {rows.map((r) => (
            <div key={r.key} className="grid grid-cols-[1fr_auto] gap-3 rounded-2xl border border-black/5 p-3 sm:grid-cols-[1fr_6rem_9rem_8rem_2rem] sm:items-center sm:border-0 sm:p-0">
              <input aria-label="Description" value={r.description} onChange={(e) => update(r.key, { description: e.target.value })} placeholder="What you delivered" className={cn(inputClass, "col-span-2 sm:col-span-1")} />
              <input aria-label="Quantity" inputMode="decimal" value={r.quantity} onChange={(e) => update(r.key, { quantity: e.target.value })} className={inputClass} />
              <input aria-label="Unit price" inputMode="decimal" value={r.unit_price} onChange={(e) => update(r.key, { unit_price: e.target.value })} placeholder="0.00" className={inputClass} />
              <span className="self-center text-right text-sm tabular-nums">{money((Number(r.quantity) || 0) * (Number(r.unit_price) || 0), currency)}</span>
              <button
                type="button"
                onClick={() => setRows((rs) => (rs.length > 1 ? rs.filter((x) => x.key !== r.key) : rs))}
                aria-label="Remove line"
                disabled={rows.length === 1}
                className="grid size-8 place-items-center rounded-full text-ink/40 transition hover:bg-red-50 hover:text-red-600 disabled:opacity-30"
              >
                <X className="size-4" />
              </button>
            </div>
          ))}
          <button type="button" onClick={() => setRows((rs) => [...rs, toRow()])} className="inline-flex items-center gap-1.5 rounded-full px-3 py-1.5 text-sm text-ink/70 ring-1 ring-black/10 transition hover:bg-neutral-50 hover:text-ink">
            <Plus className="size-4" /> Add line
          </button>
        </div>

        <div className="grid gap-4 border-t border-black/5 pt-6 sm:grid-cols-4">
          <Field label="Currency">
            <CurrencyInput value={currency} onChange={setCurrency} choices={currencyChoices(settings.baseCurrency, Object.keys(rates))} />
          </Field>
          <Field label="Rate to base" hint={foreign ? `1 ${currency || "…"} = ? ${settings.baseCurrency}` : "same as base"}>
            <FxInput currency={currency} base={settings.baseCurrency} initial={invoice && { currency: invoice.currency, rate: invoice.fx_rate }} rates={rates} />
          </Field>
          <Field label="VAT %"><input name="tax_rate" inputMode="decimal" value={taxRate} onChange={(e) => setTaxRate(e.target.value)} className={inputClass} /></Field>
          <Field label="Withholding %" hint="tax the client keeps">
            <input name="withholding_rate" inputMode="decimal" value={whtRate} onChange={(e) => setWhtRate(e.target.value)} className={inputClass} />
          </Field>
        </div>

        <dl className="ml-auto max-w-sm space-y-1.5 text-sm">
          <div className="flex justify-between"><dt className="text-ink/55">Subtotal</dt><dd className="tabular-nums">{money(totals.subtotal, currency)}</dd></div>
          {totals.tax > 0 && <div className="flex justify-between"><dt className="text-ink/55">VAT ({taxRate}%)</dt><dd className="tabular-nums">{money(totals.tax, currency)}</dd></div>}
          <div className="flex justify-between border-t border-black/5 pt-1.5 font-medium"><dt>Total</dt><dd className="tabular-nums">{money(totals.total, currency)}</dd></div>
          {totals.withholding > 0 && (
            <>
              <div className="flex justify-between text-ink/55"><dt>Less withholding ({whtRate}%)</dt><dd className="tabular-nums">−{money(totals.withholding, currency)}</dd></div>
              <div className="flex justify-between font-medium"><dt>Client pays you</dt><dd className="tabular-nums">{money(totals.due, currency)}</dd></div>
            </>
          )}
        </dl>

        <Field label="Notes" hint="optional — printed on the invoice">
          <textarea name="notes" rows={3} defaultValue={invoice?.notes ?? ""} placeholder="Thank you for your business." className={inputClass} />
        </Field>
      </section>

      <SubmitButton pending={pending}>{invoice ? "Save invoice" : "Create invoice"}</SubmitButton>
    </form>
  );
}

/* ------------------------------------------------------------------------------------------ payment */

export function PaymentForm({ invoiceId, balance, currency, today }: { invoiceId: string; balance: number; currency: string; today: string }) {
  const { state, pending, onSubmit } = useFinanceForm(addPayment);
  const formRef = useRef<HTMLFormElement>(null);
  useEffect(() => { if (state?.saved) formRef.current?.reset(); }, [state]);

  return (
    <form ref={formRef} onSubmit={onSubmit} className="space-y-4">
      <input type="hidden" name="invoice_id" value={invoiceId} />
      <FormError message={state?.error} />
      <div className="grid gap-3 sm:grid-cols-2">
        <Field label={`Amount (${currency})`}>
          <input name="amount" inputMode="decimal" required defaultValue={balance > 0 ? balance.toFixed(currencyDigits(currency)) : ""} key={balance} className={inputClass} />
        </Field>
        <Field label="Received on"><input name="paid_on" type="date" required defaultValue={today} className={inputClass} /></Field>
        <Field label="Method">
          <select name="method" defaultValue="Bank transfer" className={inputClass}>
            {paymentMethods.map((m) => <option key={m}>{m}</option>)}
          </select>
        </Field>
        <Field label="Reference" hint="optional"><input name="reference" placeholder="Transaction ID" className={inputClass} /></Field>
      </div>
      <SubmitButton pending={pending}>Record payment</SubmitButton>
    </form>
  );
}

/* ------------------------------------------------------------------------------------------ expense */

export function ExpenseForm({
  expense,
  projects,
  settings,
  today,
  rates = {},
}: {
  expense?: Expense;
  projects: ProjectOption[];
  settings: FinanceSettings;
  today: string;
  rates?: Record<string, number>;
}) {
  const { state, pending, onSubmit } = useFinanceForm(saveExpense);
  const [currency, setCurrency] = useState(expense?.currency ?? settings.baseCurrency);
  const foreign = currency.toUpperCase() !== settings.baseCurrency;
  const categories = expense && !settings.expenseCategories.includes(expense.category)
    ? [...settings.expenseCategories, expense.category]
    : settings.expenseCategories;

  return (
    <form onSubmit={onSubmit} className={card}>
      {expense && <input type="hidden" name="id" value={expense.id} />}
      <FormError message={state?.error} />

      <div className="grid gap-4 sm:grid-cols-2">
        <Field label="Paid to"><input name="vendor" required defaultValue={expense?.vendor ?? ""} placeholder="e.g. Vercel, MTN, landlord" className={inputClass} /></Field>
        <Field label="Category">
          <select name="category" required defaultValue={expense?.category ?? ""} className={inputClass}>
            <option value="" disabled>Choose…</option>
            {categories.map((c) => <option key={c}>{c}</option>)}
          </select>
        </Field>
      </div>

      <Field label="What for" hint="optional"><input name="description" defaultValue={expense?.description ?? ""} className={inputClass} /></Field>

      <div className="grid gap-4 sm:grid-cols-4">
        <Field label="Date"><input name="spent_on" type="date" required defaultValue={expense?.spent_on ?? today} className={inputClass} /></Field>
        <Field label="Amount paid"><input name="amount" inputMode="decimal" required defaultValue={expense?.amount ?? ""} placeholder="0.00" className={inputClass} /></Field>
        <Field label="Currency">
          <CurrencyInput value={currency} onChange={setCurrency} choices={currencyChoices(settings.baseCurrency, Object.keys(rates))} />
        </Field>
        <Field label="Rate to base" hint={foreign ? `1 ${currency || "…"} = ? ${settings.baseCurrency}` : undefined}>
          <FxInput currency={currency} base={settings.baseCurrency} initial={expense && { currency: expense.currency, rate: expense.fx_rate }} rates={rates} />
        </Field>
      </div>

      <div className="grid gap-4 sm:grid-cols-2">
        <Field label="VAT included" hint={settings.vatRegistered ? "reclaimable — not counted as a cost" : "optional"}>
          <input name="tax_amount" inputMode="decimal" defaultValue={expense?.tax_amount || ""} placeholder="0.00" className={inputClass} />
        </Field>
        <Field label="For a client project" hint="optional">
          <select name="client_project_id" defaultValue={expense?.client_project_id ?? ""} className={inputClass}>
            <option value="">General business cost</option>
            {projects.map((p) => <option key={p.id} value={p.id}>{p.title} · {p.company || p.client_name}</option>)}
          </select>
        </Field>
      </div>

      <Field label="Receipt link" hint="optional — e.g. a Google Drive or Dropbox link">
        <input name="receipt_url" type="url" defaultValue={expense?.receipt_url ?? ""} placeholder="https://…" className={inputClass} />
      </Field>

      <Toggle name="deductible" label="Tax-deductible business expense" hint="Counted against your taxable profit." defaultChecked={expense?.deductible ?? true} />

      <div className="flex flex-wrap items-center gap-3">
        <SubmitButton pending={pending}>{expense ? "Save expense" : "Add expense"}</SubmitButton>
        {!expense && (
          <button type="submit" name="again" value="1" disabled={pending} className="rounded-full px-5 py-2.5 text-sm text-ink/70 ring-1 ring-black/10 transition hover:bg-neutral-50 hover:text-ink disabled:opacity-60">
            Save and add another
          </button>
        )}
      </div>
    </form>
  );
}

/* ------------------------------------------------------------------------------------------ settings */

const months = ["January", "February", "March", "April", "May", "June", "July", "August", "September", "October", "November", "December"];

export function FinanceSettingsForm({ settings }: { settings: FinanceSettings }) {
  const { state, pending, onSubmit } = useFinanceForm(saveFinanceSettings);
  const [vat, setVat] = useState(settings.vatRegistered);

  return (
    <form onSubmit={onSubmit} className="space-y-6">
      <FormError message={state?.error} />
      <Saved state={state} text="Settings saved. Reports use them straight away." />

      <section className={card}>
        <div>
          <h2 className={sectionTitle}>Business details</h2>
          <p className="text-sm text-ink/55">Printed at the top of your invoices.</p>
        </div>
        <div className="grid gap-4 sm:grid-cols-2">
          <Field label="Business name"><input name="businessName" defaultValue={settings.businessName} className={inputClass} /></Field>
          <Field label="Billing email"><input name="businessEmail" type="email" defaultValue={settings.businessEmail} className={inputClass} /></Field>
          <Field label="Tax ID" hint="e.g. TIN / KRA PIN"><input name="taxId" defaultValue={settings.taxId} className={inputClass} /></Field>
          <Field label="Address"><textarea name="businessAddress" rows={2} defaultValue={settings.businessAddress} className={inputClass} /></Field>
        </div>
        <Field label="How to pay you" hint="bank or mobile money details, printed on every invoice">
          <textarea name="paymentDetails" rows={4} defaultValue={settings.paymentDetails} className={inputClass} />
        </Field>
      </section>

      <section className={card}>
        <div>
          <h2 className={sectionTitle}>Currency & invoices</h2>
          <p className="text-sm text-ink/55">All reports are in your base currency. Invoices and expenses in other currencies are converted with the rate you enter on each one.</p>
        </div>
        <div className="grid gap-4 sm:grid-cols-4">
          <Field label="Base currency"><input name="baseCurrency" maxLength={3} defaultValue={settings.baseCurrency} className={cn(inputClass, "uppercase")} /></Field>
          <Field label="Invoice prefix" hint={`${settings.invoicePrefix}-2026-001`}><input name="invoicePrefix" defaultValue={settings.invoicePrefix} className={cn(inputClass, "uppercase")} /></Field>
          <Field label="Payment terms" hint="days"><input name="paymentTermsDays" inputMode="numeric" defaultValue={settings.paymentTermsDays} className={inputClass} /></Field>
          <Field label="Financial year starts">
            <select name="fiscalYearStart" defaultValue={settings.fiscalYearStart} className={inputClass}>
              {months.map((m, i) => <option key={m} value={i + 1}>{m}</option>)}
            </select>
          </Field>
        </div>
      </section>

      <section className={card}>
        <div>
          <h2 className={sectionTitle}>Tax</h2>
          <p className="text-sm text-ink/55">Used for new invoices and for the tax estimates on the Analytics page. Check the rates with your accountant or tax office.</p>
        </div>
        <label className="flex cursor-pointer items-start gap-3 rounded-xl border border-black/10 bg-white p-3.5">
          <input type="checkbox" name="vatRegistered" checked={vat} onChange={(e) => setVat(e.target.checked)} className="peer sr-only" />
          <span className="relative mt-0.5 h-5 w-9 shrink-0 rounded-full bg-neutral-200 transition peer-checked:bg-lime-500 after:absolute after:left-0.5 after:top-0.5 after:size-4 after:rounded-full after:bg-white after:shadow after:transition peer-checked:after:translate-x-4" />
          <span>
            <span className="block text-sm font-medium text-ink">I&apos;m registered for VAT</span>
            <span className="block text-xs text-ink/50">Adds VAT to new invoices and tracks VAT you owe and can reclaim.</span>
          </span>
        </label>
        <div className="grid gap-4 sm:grid-cols-3">
          <Field label="VAT rate %"><input name="vatRate" inputMode="decimal" defaultValue={settings.vatRate} disabled={!vat} className={cn(inputClass, !vat && "bg-neutral-50 text-ink/40")} /></Field>
          <Field label="Withholding %" hint="default for new invoices"><input name="withholdingRate" inputMode="decimal" defaultValue={settings.withholdingRate} className={inputClass} /></Field>
          <Field label="Income tax set-aside %" hint="of profit"><input name="incomeTaxRate" inputMode="decimal" defaultValue={settings.incomeTaxRate} className={inputClass} /></Field>
        </div>
        {!vat && <input type="hidden" name="vatRate" value={settings.vatRate} />}
      </section>

      <section className={card}>
        <div>
          <h2 className={sectionTitle}>Expense categories</h2>
          <p className="text-sm text-ink/55">One per line. Renaming one doesn&apos;t change expenses already saved.</p>
        </div>
        <textarea name="expenseCategories" rows={8} defaultValue={settings.expenseCategories.join("\n")} className={inputClass} />
      </section>

      <SubmitButton pending={pending}>Save settings</SubmitButton>
    </form>
  );
}

/** A small form that asks before it runs, for removing financial records. */
export function ConfirmForm({ action, message, children }: { action: (fd: FormData) => Promise<void>; message: string; children: React.ReactNode }) {
  return (
    <form action={action} onSubmit={(e) => { if (!confirm(message)) e.preventDefault(); }}>
      {children}
    </form>
  );
}
