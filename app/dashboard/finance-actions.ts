"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { requireAdmin } from "@/lib/admin";
import { isUuid } from "@/lib/clients";
import { getFinanceSettings, normalizeFinanceSettings, type InvoiceItem } from "@/lib/finance";

export type FinanceFormState = { error?: string; saved?: boolean } | undefined;

const text = (fd: FormData, key: string, max = 2000) => String(fd.get(key) ?? "").trim().slice(0, max);
const DATE = /^\d{4}-\d{2}-\d{2}$/;
const CURRENCY = /^[A-Z]{3}$/;
const EMAIL = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

function number(fd: FormData, key: string, fallback = 0) {
  const raw = text(fd, key, 40).replace(/,/g, "");
  if (!raw) return fallback;
  const n = Number(raw);
  return Number.isFinite(n) ? n : NaN;
}

function refresh() {
  revalidatePath("/dashboard/analytics");
  revalidatePath("/dashboard/invoices");
  revalidatePath("/dashboard/expenses");
}

/* ---------------------------------------------------------------- invoices */

export async function saveInvoice(_prev: FinanceFormState, fd: FormData): Promise<FinanceFormState> {
  const { sql } = await requireAdmin();
  const id = text(fd, "id");
  const numberStr = text(fd, "number", 40);
  const projectId = text(fd, "client_project_id") || null;
  const clientName = text(fd, "client_name", 160);
  const clientEmail = text(fd, "client_email", 200).toLowerCase() || null;
  const clientAddress = text(fd, "client_address", 600) || null;
  const category = text(fd, "category", 80) || null;
  const currency = text(fd, "currency", 3).toUpperCase();
  const fxRate = number(fd, "fx_rate", 1);
  const taxRate = number(fd, "tax_rate");
  const whtRate = number(fd, "withholding_rate");
  const status = text(fd, "status");
  const issueDate = text(fd, "issue_date", 10);
  const dueDate = text(fd, "due_date", 10) || null;
  const notes = text(fd, "notes", 4000) || null;

  let items: InvoiceItem[] = [];
  try {
    const parsed = JSON.parse(String(fd.get("items") ?? "[]"));
    items = (Array.isArray(parsed) ? parsed : [])
      .map((i) => ({
        description: String(i.description ?? "").trim().slice(0, 500),
        quantity: Number(i.quantity),
        unit_price: Number(i.unit_price),
      }))
      .filter((i) => i.description || i.unit_price);
  } catch {
    return { error: "The line items couldn't be read. Reload the page and try again." };
  }

  if (!numberStr) return { error: "Give the invoice a number." };
  if (projectId && !isUuid(projectId)) return { error: "Pick a client project from the list." };
  if (!clientName) return { error: "Who is the invoice for?" };
  if (clientEmail && !EMAIL.test(clientEmail)) return { error: "The client email doesn't look right." };
  if (!items.length) return { error: "Add at least one line item." };
  if (items.some((i) => !i.description)) return { error: "Every line item needs a description." };
  if (items.some((i) => !Number.isFinite(i.quantity) || i.quantity <= 0)) return { error: "Quantities must be more than zero." };
  if (items.some((i) => !Number.isFinite(i.unit_price) || i.unit_price < 0)) return { error: "Prices can't be negative." };
  if (!CURRENCY.test(currency)) return { error: "Currency must be a 3-letter code such as USD, UGX or KES." };
  if (!(fxRate > 0)) return { error: "The exchange rate must be more than zero." };
  if (!(taxRate >= 0 && taxRate <= 100) || !(whtRate >= 0 && whtRate <= 100)) return { error: "Tax rates must be between 0 and 100%." };
  if (!["draft", "sent", "void"].includes(status)) return { error: "Pick a status." };
  if (!DATE.test(issueDate)) return { error: "Add the issue date." };
  if (dueDate && (!DATE.test(dueDate) || dueDate < issueDate)) return { error: "The due date can't be before the issue date." };

  const itemsJson = JSON.stringify(items);
  try {
    if (id) {
      if (!isUuid(id)) return { error: "Invalid invoice." };
      await sql`
        update invoices set number = ${numberStr}, client_project_id = ${projectId}, client_name = ${clientName},
          client_email = ${clientEmail}, client_address = ${clientAddress}, category = ${category},
          items = ${itemsJson}::jsonb, currency = ${currency}, fx_rate = ${fxRate}, tax_rate = ${taxRate},
          withholding_rate = ${whtRate}, status = ${status}, issue_date = ${issueDate}, due_date = ${dueDate}, notes = ${notes}
        where id = ${id}`;
    } else {
      const [row] = await sql`
        insert into invoices (number, client_project_id, client_name, client_email, client_address, category, items,
          currency, fx_rate, tax_rate, withholding_rate, status, issue_date, due_date, notes)
        values (${numberStr}, ${projectId}, ${clientName}, ${clientEmail}, ${clientAddress}, ${category}, ${itemsJson}::jsonb,
          ${currency}, ${fxRate}, ${taxRate}, ${whtRate}, ${status}, ${issueDate}, ${dueDate}, ${notes})
        returning id`;
      refresh();
      redirect(`/dashboard/invoices/${row.id}?saved=1`);
    }
  } catch (e) {
    if ((e as { code?: string }).code === "23505") return { error: `Invoice number ${numberStr} is already used.` };
    throw e;
  }
  refresh();
  if (projectId) revalidatePath(`/dashboard/clients/${projectId}`);
  return { saved: true };
}

export async function setInvoiceStatus(fd: FormData) {
  const { sql } = await requireAdmin();
  const id = text(fd, "id");
  const status = text(fd, "status");
  if (!isUuid(id) || !["draft", "sent", "void"].includes(status)) return;
  await sql`update invoices set status = ${status} where id = ${id}`;
  refresh();
  revalidatePath(`/dashboard/invoices/${id}`);
}

export async function deleteInvoice(fd: FormData) {
  const { sql } = await requireAdmin();
  const id = text(fd, "id");
  if (isUuid(id)) await sql`delete from invoices where id = ${id}`;
  refresh();
  redirect("/dashboard/invoices?deleted=1");
}

/* ---------------------------------------------------------------- payments */

export async function addPayment(_prev: FinanceFormState, fd: FormData): Promise<FinanceFormState> {
  const { sql } = await requireAdmin();
  const invoiceId = text(fd, "invoice_id");
  const paidOn = text(fd, "paid_on", 10);
  const amount = number(fd, "amount", NaN);
  const method = text(fd, "method", 60) || null;
  const reference = text(fd, "reference", 160) || null;

  if (!isUuid(invoiceId)) return { error: "Invalid invoice." };
  if (!DATE.test(paidOn)) return { error: "When was it paid?" };
  if (!(amount > 0)) return { error: "Enter the amount received." };

  const [inv] = await sql`select status from invoices where id = ${invoiceId}`;
  if (!inv) return { error: "That invoice no longer exists." };
  if (inv.status === "void") return { error: "This invoice is void. Reopen it before recording a payment." };

  await sql`insert into payments (invoice_id, paid_on, amount, method, reference) values (${invoiceId}, ${paidOn}, ${amount}, ${method}, ${reference})`;
  // A paid draft was clearly sent.
  await sql`update invoices set status = 'sent' where id = ${invoiceId} and status = 'draft'`;
  refresh();
  revalidatePath(`/dashboard/invoices/${invoiceId}`);
  return { saved: true };
}

export async function deletePayment(fd: FormData) {
  const { sql } = await requireAdmin();
  const id = text(fd, "id");
  const invoiceId = text(fd, "invoice_id");
  if (isUuid(id)) await sql`delete from payments where id = ${id}`;
  refresh();
  if (isUuid(invoiceId)) revalidatePath(`/dashboard/invoices/${invoiceId}`);
}

/* ---------------------------------------------------------------- expenses */

export async function saveExpense(_prev: FinanceFormState, fd: FormData): Promise<FinanceFormState> {
  const { sql } = await requireAdmin();
  const id = text(fd, "id");
  const spentOn = text(fd, "spent_on", 10);
  const vendor = text(fd, "vendor", 160);
  const category = text(fd, "category", 80);
  const description = text(fd, "description", 1000) || null;
  const amount = number(fd, "amount", NaN);
  const taxAmount = number(fd, "tax_amount");
  const currency = text(fd, "currency", 3).toUpperCase();
  const fxRate = number(fd, "fx_rate", 1);
  const deductible = fd.get("deductible") === "on";
  const projectId = text(fd, "client_project_id") || null;
  const receiptUrl = text(fd, "receipt_url", 1000) || null;
  const again = fd.get("again") === "1";

  if (!DATE.test(spentOn)) return { error: "When did you pay it?" };
  if (!vendor) return { error: "Who did you pay?" };
  if (!category) return { error: "Pick a category." };
  if (!(amount >= 0)) return { error: "Enter the amount paid." };
  if (!(taxAmount >= 0) || taxAmount > amount) return { error: "The VAT included can't be more than the amount paid." };
  if (!CURRENCY.test(currency)) return { error: "Currency must be a 3-letter code such as USD, UGX or KES." };
  if (!(fxRate > 0)) return { error: "The exchange rate must be more than zero." };
  if (projectId && !isUuid(projectId)) return { error: "Pick a client project from the list." };
  if (receiptUrl && !/^https:\/\//i.test(receiptUrl)) return { error: "The receipt link must start with https://" };

  if (id) {
    if (!isUuid(id)) return { error: "Invalid expense." };
    await sql`
      update expenses set spent_on = ${spentOn}, vendor = ${vendor}, category = ${category}, description = ${description},
        amount = ${amount}, tax_amount = ${taxAmount}, currency = ${currency}, fx_rate = ${fxRate}, deductible = ${deductible},
        client_project_id = ${projectId}, receipt_url = ${receiptUrl}
      where id = ${id}`;
  } else {
    await sql`
      insert into expenses (spent_on, vendor, category, description, amount, tax_amount, currency, fx_rate, deductible, client_project_id, receipt_url)
      values (${spentOn}, ${vendor}, ${category}, ${description}, ${amount}, ${taxAmount}, ${currency}, ${fxRate}, ${deductible}, ${projectId}, ${receiptUrl})`;
  }
  refresh();
  redirect(again ? "/dashboard/expenses/new?saved=1" : "/dashboard/expenses?saved=1");
}

export async function deleteExpense(fd: FormData) {
  const { sql } = await requireAdmin();
  const id = text(fd, "id");
  if (isUuid(id)) await sql`delete from expenses where id = ${id}`;
  refresh();
  redirect("/dashboard/expenses?deleted=1");
}

/* ---------------------------------------------------------------- settings */

export async function saveFinanceSettings(_prev: FinanceFormState, fd: FormData): Promise<FinanceFormState> {
  const { sql } = await requireAdmin();
  const baseCurrency = text(fd, "baseCurrency", 3).toUpperCase();
  const businessEmail = text(fd, "businessEmail", 200);
  if (!CURRENCY.test(baseCurrency)) return { error: "Base currency must be a 3-letter code such as USD, UGX or KES." };
  if (businessEmail && !EMAIL.test(businessEmail)) return { error: "The business email doesn't look right." };
  for (const key of ["vatRate", "withholdingRate", "incomeTaxRate"]) {
    const n = number(fd, key);
    if (!(n >= 0 && n <= 100)) return { error: "Tax rates must be between 0 and 100%." };
  }

  const settings = normalizeFinanceSettings({
    businessName: text(fd, "businessName", 160),
    businessAddress: text(fd, "businessAddress", 600),
    businessEmail,
    taxId: text(fd, "taxId", 60),
    paymentDetails: text(fd, "paymentDetails", 2000),
    baseCurrency,
    invoicePrefix: text(fd, "invoicePrefix", 12).replace(/[^A-Za-z0-9]/g, "").toUpperCase(),
    paymentTermsDays: number(fd, "paymentTermsDays", 14),
    vatRegistered: fd.get("vatRegistered") === "on",
    vatRate: number(fd, "vatRate"),
    withholdingRate: number(fd, "withholdingRate"),
    incomeTaxRate: number(fd, "incomeTaxRate"),
    fiscalYearStart: number(fd, "fiscalYearStart", 1),
    expenseCategories: text(fd, "expenseCategories", 4000).split("\n"),
  });

  const json = JSON.stringify(settings);
  await sql`
    insert into finance_settings (id, data) values (1, ${json}::jsonb)
    on conflict (id) do update set data = excluded.data, updated_at = now()`;
  refresh();
  revalidatePath("/dashboard/analytics/settings");
  return { saved: true };
}

/* ---------------------------------------------------------------- exchange rates */

export type RateResult = { rate: number; asOf: string } | { error: string };

/**
 * Today's mid-market rate from Open Exchange Rates: how much of the base currency 1 unit of `currency`
 * is worth. The free plan only quotes against USD, so other pairs are worked out through USD.
 * Responses are cached for an hour to stay well inside the free plan's monthly request limit.
 */
export async function fetchExchangeRate(currency: string): Promise<RateResult> {
  await requireAdmin();
  const code = String(currency ?? "").trim().toUpperCase();
  if (!CURRENCY.test(code)) return { error: "Enter a 3-letter currency code first." };
  const { baseCurrency } = await getFinanceSettings();
  if (code === baseCurrency) return { rate: 1, asOf: new Date().toISOString() };

  const appId = process.env.OPEN_EXCHANGE_RATES_APP_ID;
  if (!appId) return { error: "OPEN_EXCHANGE_RATES_APP_ID isn't set, so today's rate can't be looked up. Enter the rate by hand." };

  try {
    const url = `https://openexchangerates.org/api/latest.json?app_id=${encodeURIComponent(appId)}&symbols=${code},${baseCurrency}`;
    const res = await fetch(url, { next: { revalidate: 3600 } });
    const body = (await res.json().catch(() => null)) as
      | { timestamp?: number; rates?: Record<string, number>; error?: boolean; message?: string; description?: string }
      | null;
    if (!res.ok || !body || body.error) {
      const reason = body?.message === "invalid_app_id" ? "the App ID was rejected" : res.status === 429 ? "this month's free requests are used up" : body?.description || `status ${res.status}`;
      return { error: `Open Exchange Rates couldn't give a rate: ${reason}. Enter it by hand.` };
    }
    const from = body.rates?.[code];
    const to = body.rates?.[baseCurrency];
    if (!from || !to) return { error: `Open Exchange Rates has no rate for ${code}.` };
    const rate = to / from;
    return { rate: Number(rate.toPrecision(rate >= 1 ? 8 : 6)), asOf: new Date((body.timestamp ?? Date.now() / 1000) * 1000).toISOString() };
  } catch {
    return { error: "Couldn't reach Open Exchange Rates. Enter the rate by hand." };
  }
}
