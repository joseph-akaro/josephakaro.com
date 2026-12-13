import { getSql } from "@/lib/db";

/* ------------------------------------------------------------------------------------------------
 * Types
 * ---------------------------------------------------------------------------------------------- */

export type InvoiceItem = { description: string; quantity: number; unit_price: number };
export type InvoiceStatus = "draft" | "sent" | "void";
/** What an invoice shows as, once payments and due dates are taken into account. */
export type InvoiceState = "draft" | "sent" | "partial" | "paid" | "overdue" | "void";

export type Payment = {
  id: string;
  invoice_id: string;
  paid_on: string;
  amount: number;
  method: string | null;
  reference: string | null;
  created_at: string;
};

export type Invoice = {
  id: string;
  number: string;
  client_project_id: string | null;
  client_name: string;
  client_email: string | null;
  client_address: string | null;
  category: string | null;
  items: InvoiceItem[];
  currency: string;
  fx_rate: number;
  tax_rate: number;
  withholding_rate: number;
  status: InvoiceStatus;
  issue_date: string;
  due_date: string | null;
  notes: string | null;
  created_at: string;
  updated_at: string;
};

export type Expense = {
  id: string;
  spent_on: string;
  vendor: string;
  category: string;
  description: string | null;
  amount: number;
  tax_amount: number;
  currency: string;
  fx_rate: number;
  deductible: boolean;
  client_project_id: string | null;
  receipt_url: string | null;
  created_at: string;
  updated_at: string;
};

export type FinanceSettings = {
  businessName: string;
  businessAddress: string;
  businessEmail: string;
  taxId: string;
  paymentDetails: string;
  baseCurrency: string;
  invoicePrefix: string;
  paymentTermsDays: number;
  vatRegistered: boolean;
  vatRate: number;
  withholdingRate: number;
  incomeTaxRate: number;
  /** 1–12: the month the financial year starts in. */
  fiscalYearStart: number;
  expenseCategories: string[];
};

export const defaultFinanceSettings: FinanceSettings = {
  businessName: "Joseph Akaro",
  businessAddress: "",
  businessEmail: "info@josephakaro.com",
  taxId: "",
  paymentDetails: "",
  baseCurrency: "UGX",
  invoicePrefix: "INV",
  paymentTermsDays: 14,
  vatRegistered: false,
  vatRate: 0,
  withholdingRate: 0,
  incomeTaxRate: 30,
  fiscalYearStart: 1,
  expenseCategories: [
    "Software & subscriptions",
    "Hosting & infrastructure",
    "Equipment",
    "Internet & phone",
    "Workspace",
    "Contractors",
    "Marketing",
    "Travel",
    "Training & books",
    "Bank & payment fees",
    "Licences & registration",
    "Other",
  ],
};

export const paymentMethods = ["Bank transfer", "Mobile money", "Card", "PayPal / Wise", "Cash", "Other"];

/* ------------------------------------------------------------------------------------------------
 * Normalising rows from Postgres (numeric columns arrive as strings)
 * ---------------------------------------------------------------------------------------------- */

const num = (v: unknown, fallback = 0) => {
  const n = typeof v === "number" ? v : Number(v);
  return Number.isFinite(n) ? n : fallback;
};
const day = (v: unknown) => (v instanceof Date ? v.toISOString() : String(v ?? "")).slice(0, 10);
const iso = (v: unknown) => (v instanceof Date ? v.toISOString() : String(v ?? ""));

export function toInvoice(r: Record<string, unknown>): Invoice {
  const items = Array.isArray(r.items) ? r.items : [];
  return {
    id: String(r.id),
    number: String(r.number),
    client_project_id: (r.client_project_id as string) ?? null,
    client_name: String(r.client_name ?? ""),
    client_email: (r.client_email as string) ?? null,
    client_address: (r.client_address as string) ?? null,
    category: (r.category as string) ?? null,
    items: items.map((i: Record<string, unknown>) => ({
      description: String(i.description ?? ""),
      quantity: num(i.quantity, 1),
      unit_price: num(i.unit_price),
    })),
    currency: String(r.currency ?? "USD"),
    fx_rate: num(r.fx_rate, 1),
    tax_rate: num(r.tax_rate),
    withholding_rate: num(r.withholding_rate),
    status: r.status as InvoiceStatus,
    issue_date: day(r.issue_date),
    due_date: r.due_date ? day(r.due_date) : null,
    notes: (r.notes as string) ?? null,
    created_at: iso(r.created_at),
    updated_at: iso(r.updated_at),
  };
}

export function toPayment(r: Record<string, unknown>): Payment {
  return {
    id: String(r.id),
    invoice_id: String(r.invoice_id),
    paid_on: day(r.paid_on),
    amount: num(r.amount),
    method: (r.method as string) ?? null,
    reference: (r.reference as string) ?? null,
    created_at: iso(r.created_at),
  };
}

export function toExpense(r: Record<string, unknown>): Expense {
  return {
    id: String(r.id),
    spent_on: day(r.spent_on),
    vendor: String(r.vendor ?? ""),
    category: String(r.category ?? "Other"),
    description: (r.description as string) ?? null,
    amount: num(r.amount),
    tax_amount: num(r.tax_amount),
    currency: String(r.currency ?? "USD"),
    fx_rate: num(r.fx_rate, 1),
    deductible: Boolean(r.deductible),
    client_project_id: (r.client_project_id as string) ?? null,
    receipt_url: (r.receipt_url as string) ?? null,
    created_at: iso(r.created_at),
    updated_at: iso(r.updated_at),
  };
}

export function normalizeFinanceSettings(raw: unknown): FinanceSettings {
  const d = (raw && typeof raw === "object" ? raw : {}) as Partial<Record<keyof FinanceSettings, unknown>>;
  const s = defaultFinanceSettings;
  const str = (v: unknown, fb: string) => (typeof v === "string" ? v : fb);
  const rate = (v: unknown, fb: number) => Math.min(100, Math.max(0, num(v, fb)));
  const cats = Array.isArray(d.expenseCategories)
    ? d.expenseCategories.map((c) => String(c).trim()).filter(Boolean)
    : [];
  const currency = str(d.baseCurrency, s.baseCurrency).toUpperCase();
  return {
    businessName: str(d.businessName, s.businessName),
    businessAddress: str(d.businessAddress, s.businessAddress),
    businessEmail: str(d.businessEmail, s.businessEmail),
    taxId: str(d.taxId, s.taxId),
    paymentDetails: str(d.paymentDetails, s.paymentDetails),
    baseCurrency: /^[A-Z]{3}$/.test(currency) ? currency : s.baseCurrency,
    invoicePrefix: str(d.invoicePrefix, s.invoicePrefix) || s.invoicePrefix,
    paymentTermsDays: Math.min(365, Math.max(0, Math.round(num(d.paymentTermsDays, s.paymentTermsDays)))),
    vatRegistered: typeof d.vatRegistered === "boolean" ? d.vatRegistered : s.vatRegistered,
    vatRate: rate(d.vatRate, s.vatRate),
    withholdingRate: rate(d.withholdingRate, s.withholdingRate),
    incomeTaxRate: rate(d.incomeTaxRate, s.incomeTaxRate),
    fiscalYearStart: Math.min(12, Math.max(1, Math.round(num(d.fiscalYearStart, s.fiscalYearStart)))),
    expenseCategories: cats.length ? cats : s.expenseCategories,
  };
}

export async function getFinanceSettings(): Promise<FinanceSettings> {
  const sql = getSql();
  if (!sql) return defaultFinanceSettings;
  try {
    const [row] = await sql`select data from finance_settings where id = 1`;
    return normalizeFinanceSettings(row?.data);
  } catch {
    return defaultFinanceSettings;
  }
}

/* ------------------------------------------------------------------------------------------------
 * Invoice maths
 * ---------------------------------------------------------------------------------------------- */

const round2 = (n: number) => Math.round(n * 100) / 100;

export function invoiceTotals(inv: Pick<Invoice, "items" | "tax_rate" | "withholding_rate">, payments: Pick<Payment, "amount">[] = []) {
  const subtotal = round2(inv.items.reduce((s, i) => s + i.quantity * i.unit_price, 0));
  const tax = round2((subtotal * inv.tax_rate) / 100);
  const total = round2(subtotal + tax);
  const withholding = round2((subtotal * inv.withholding_rate) / 100);
  /** What the client actually transfers: the total less tax they withhold and pay to the tax office. */
  const due = round2(total - withholding);
  const paid = round2(payments.reduce((s, p) => s + p.amount, 0));
  const balance = Math.max(0, round2(due - paid));
  return { subtotal, tax, total, withholding, due, paid, balance };
}

export function today() {
  return new Date().toISOString().slice(0, 10);
}

export function invoiceState(inv: Pick<Invoice, "status" | "due_date" | "items" | "tax_rate" | "withholding_rate">, payments: Pick<Payment, "amount">[] = [], on = today()): InvoiceState {
  if (inv.status === "void") return "void";
  if (inv.status === "draft") return "draft";
  const t = invoiceTotals(inv, payments);
  if (t.due > 0 && t.balance <= 0.005) return "paid";
  if (inv.due_date && inv.due_date < on) return "overdue";
  return t.paid > 0 ? "partial" : "sent";
}

export const stateLabel: Record<InvoiceState, string> = {
  draft: "Draft",
  sent: "Sent",
  partial: "Part paid",
  paid: "Paid",
  overdue: "Overdue",
  void: "Void",
};

/**
 * Splits one payment into what it represents, in the base currency. A payment covers the same share of
 * every part of the invoice: income (excl. VAT), VAT collected and the tax the client withheld.
 */
export function allocatePayment(inv: Invoice, amount: number) {
  const t = invoiceTotals(inv);
  const share = t.due > 0 ? amount / t.due : 0;
  return {
    cash: amount * inv.fx_rate,
    income: share * t.subtotal * inv.fx_rate,
    vat: share * t.tax * inv.fx_rate,
    withheld: share * t.withholding * inv.fx_rate,
  };
}

/** Cost of an expense in the base currency. VAT you can reclaim isn't a cost when you're VAT registered. */
export function expenseCost(e: Expense, settings: FinanceSettings) {
  return (e.amount - (settings.vatRegistered ? e.tax_amount : 0)) * e.fx_rate;
}

export async function nextInvoiceNumber(prefix: string) {
  const sql = getSql();
  const year = new Date().getFullYear();
  const stem = `${prefix}-${year}-`;
  if (!sql) return `${stem}001`;
  const rows = await sql`select number from invoices where number like ${stem + "%"}`;
  const max = rows.reduce((m, r) => Math.max(m, Number(String(r.number).slice(stem.length)) || 0), 0);
  return stem + String(max + 1).padStart(3, "0");
}

/* ------------------------------------------------------------------------------------------------
 * Formatting
 * ---------------------------------------------------------------------------------------------- */

/** Decimal places a currency normally uses, e.g. 0 for UGX and 2 for USD. */
export function currencyDigits(currency: string) {
  try {
    return new Intl.NumberFormat("en-US", { style: "currency", currency }).resolvedOptions().maximumFractionDigits ?? 2;
  } catch {
    return 2;
  }
}

export function money(amount: number, currency: string, opts: { compact?: boolean; cents?: boolean } = {}) {
  const digits = opts.cents === false ? 0 : currencyDigits(currency);
  try {
    return new Intl.NumberFormat("en-US", {
      style: "currency",
      currency,
      notation: opts.compact ? "compact" : "standard",
      maximumFractionDigits: opts.compact ? 1 : digits,
      minimumFractionDigits: opts.compact ? 0 : digits,
    }).format(amount);
  } catch {
    return `${currency} ${amount.toFixed(digits)}`;
  }
}

export function formatDay(d: string | null | undefined) {
  if (!d) return "—";
  return new Date(d.slice(0, 10) + "T00:00:00Z").toLocaleDateString("en-GB", { day: "numeric", month: "short", year: "numeric", timeZone: "UTC" });
}

/* ------------------------------------------------------------------------------------------------
 * Reporting periods
 * ---------------------------------------------------------------------------------------------- */

export const periods = [
  { key: "month", label: "This month" },
  { key: "last-month", label: "Last month" },
  { key: "quarter", label: "This quarter" },
  { key: "fy", label: "This financial year" },
  { key: "last-fy", label: "Last financial year" },
  { key: "12m", label: "Last 12 months" },
  { key: "all", label: "All time" },
] as const;
export type PeriodKey = (typeof periods)[number]["key"];

const ymd = (y: number, m: number, d = 1) => new Date(Date.UTC(y, m, d)).toISOString().slice(0, 10);

/** [from, to) as YYYY-MM-DD, plus the label to show. */
export function periodRange(key: string | undefined, fiscalYearStart = 1, now = new Date()) {
  const p = periods.find((x) => x.key === key) ?? periods[3];
  const y = now.getUTCFullYear();
  const m = now.getUTCMonth();
  const fyStartMonth = fiscalYearStart - 1;
  const fyYear = m >= fyStartMonth ? y : y - 1;
  let from: string;
  let to: string;
  switch (p.key) {
    case "month": from = ymd(y, m); to = ymd(y, m + 1); break;
    case "last-month": from = ymd(y, m - 1); to = ymd(y, m); break;
    case "quarter": { const q = Math.floor(m / 3) * 3; from = ymd(y, q); to = ymd(y, q + 3); break; }
    case "fy": from = ymd(fyYear, fyStartMonth); to = ymd(fyYear + 1, fyStartMonth); break;
    case "last-fy": from = ymd(fyYear - 1, fyStartMonth); to = ymd(fyYear, fyStartMonth); break;
    case "12m": from = ymd(y, m - 11); to = ymd(y, m + 1); break;
    default: from = "1900-01-01"; to = "9999-12-31";
  }
  let label: string = p.label;
  if (p.key === "fy" || p.key === "last-fy") {
    const start = Number(from.slice(0, 4));
    label = fiscalYearStart === 1 ? `${p.label} (${start})` : `${p.label} (${start}/${String(start + 1).slice(2)})`;
  }
  return { key: p.key as PeriodKey, from, to, label };
}

export const inRange = (d: string | null | undefined, r: { from: string; to: string }) => !!d && d >= r.from && d < r.to;

/** The last `n` months ending with the current one, as YYYY-MM keys. */
export function lastMonths(n = 12, now = new Date()) {
  const out: { key: string; label: string }[] = [];
  for (let i = n - 1; i >= 0; i--) {
    const d = new Date(Date.UTC(now.getUTCFullYear(), now.getUTCMonth() - i, 1));
    out.push({
      key: d.toISOString().slice(0, 7),
      label: d.toLocaleDateString("en-GB", { month: "short", timeZone: "UTC" }) + (d.getUTCMonth() === 0 || i === n - 1 ? ` ${String(d.getUTCFullYear()).slice(2)}` : ""),
    });
  }
  return out;
}

/* ------------------------------------------------------------------------------------------------
 * Lead sources
 * ---------------------------------------------------------------------------------------------- */

const knownSources: [RegExp, string][] = [
  [/(^|\.)google\./, "Google"],
  [/(^|\.)bing\.com$/, "Bing"],
  [/(^|\.)duckduckgo\.com$/, "DuckDuckGo"],
  [/(^|\.)linkedin\.com$|^lnkd\.in$/, "LinkedIn"],
  [/(^|\.)(x|twitter)\.com$|^t\.co$/, "X (Twitter)"],
  [/(^|\.)facebook\.com$|^fb\.me$/, "Facebook"],
  [/(^|\.)instagram\.com$/, "Instagram"],
  [/(^|\.)github\.com$/, "GitHub"],
  [/(^|\.)trustpilot\.com$/, "Trustpilot"],
  [/(^|\.)(whatsapp\.com|wa\.me)$/, "WhatsApp"],
  [/(^|\.)(chatgpt\.com|openai\.com|perplexity\.ai|claude\.ai)$/, "AI assistants"],
];

/** Turns a stored source ("linkedin", "www.google.com", "direct") into a readable label. */
export function sourceLabel(source: string | null | undefined) {
  const s = (source ?? "").trim().toLowerCase();
  if (!s) return "Unknown";
  if (s === "direct") return "Direct / typed in";
  for (const [re, label] of knownSources) if (re.test(s) || re.test(`${s}.com`)) return label;
  return s.replace(/^www\./, "");
}

/* ------------------------------------------------------------------------------------------------
 * Loading (server only: every caller has already passed requireAdmin)
 * ---------------------------------------------------------------------------------------------- */

type Sql = NonNullable<ReturnType<typeof getSql>>;

export type InvoiceWithPayments = Invoice & { payments: Payment[] };

export async function loadInvoices(sql: Sql, where?: { projectId?: string; id?: string }): Promise<InvoiceWithPayments[]> {
  const [invRows, payRows] = await Promise.all([
    where?.id
      ? sql`select * from invoices where id = ${where.id}`
      : where?.projectId
        ? sql`select * from invoices where client_project_id = ${where.projectId} order by issue_date desc, number desc`
        : sql`select * from invoices order by issue_date desc, number desc`,
    where?.id
      ? sql`select * from payments where invoice_id = ${where.id} order by paid_on, created_at`
      : where?.projectId
        ? sql`select p.* from payments p join invoices i on i.id = p.invoice_id where i.client_project_id = ${where.projectId} order by p.paid_on`
        : sql`select * from payments order by paid_on, created_at`,
  ]);
  const payments = payRows.map(toPayment);
  return invRows.map((r) => {
    const inv = toInvoice(r);
    return { ...inv, payments: payments.filter((p) => p.invoice_id === inv.id) };
  });
}

export async function loadProjectOptions(sql: Sql) {
  const rows = await sql`select id, title, client_name, client_email, company from client_projects order by created_at desc`;
  return rows.map((r) => ({
    id: String(r.id),
    title: String(r.title),
    client_name: String(r.client_name),
    client_email: String(r.client_email),
    company: (r.company as string) ?? null,
  }));
}

/** The period of the same length just before `r`, for "vs previous" comparisons. Null for all time. */
export function previousRange(r: { key: PeriodKey; from: string; to: string }) {
  if (r.key === "all") return null;
  const [fy, fm] = r.from.split("-").map(Number);
  const [ty, tm] = r.to.split("-").map(Number);
  const months = (ty - fy) * 12 + (tm - fm);
  return { from: ymd(fy, fm - 1 - months), to: r.from };
}

/** "+12%" / "−8%" change, or null when there's nothing to compare against. */
export function change(current: number, previous: number) {
  if (!previous) return null;
  const pct = Math.round(((current - previous) / Math.abs(previous)) * 100);
  return `${pct > 0 ? "+" : pct < 0 ? "−" : "±"}${Math.abs(pct)}%`;
}

/** Currencies offered as one-click picks on invoices and expenses: the base currency, USD, then any used before. */
export function currencyChoices(base: string, used: string[] = []) {
  return [...new Set([base, "USD", ...used])];
}

/**
 * The exchange rate last entered for each foreign currency (1 unit = ? base currency), so the next
 * invoice or expense in that currency starts from it.
 */
export async function recentRates(sql: Sql, base: string): Promise<Record<string, number>> {
  const rows = await sql`
    select distinct on (currency) currency, fx_rate from (
      select currency, fx_rate, created_at from invoices where currency <> ${base}
      union all
      select currency, fx_rate, created_at from expenses where currency <> ${base}
    ) r order by currency, created_at desc`;
  return Object.fromEntries(rows.map((r) => [String(r.currency), Number(r.fx_rate)]));
}
