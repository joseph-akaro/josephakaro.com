import { NextResponse, type NextRequest } from "next/server";
import { requireAdmin } from "@/lib/admin";
import { allocatePayment, expenseCost, getFinanceSettings, inRange, invoiceState, invoiceTotals, loadInvoices, periodRange, sourceLabel, toExpense } from "@/lib/finance";

/** CSV downloads for the backoffice: ?type=invoices|payments|expenses|leads&period=fy */

const cell = (v: unknown) => {
  const s = v === null || v === undefined ? "" : typeof v === "number" ? (Number.isInteger(v) ? String(v) : v.toFixed(2)) : String(v);
  // Quote everything; stop spreadsheet apps treating text as a formula.
  return `"${(/^[=+\-@\t\r]/.test(s) && typeof v !== "number" ? `'${s}` : s).replace(/"/g, '""')}"`;
};
const csv = (rows: unknown[][]) => "﻿" + rows.map((r) => r.map(cell).join(",")).join("\r\n") + "\r\n";

export async function GET(request: NextRequest) {
  const { sql } = await requireAdmin();
  const params = request.nextUrl.searchParams;
  const type = params.get("type");
  const settings = await getFinanceSettings();
  const range = periodRange(params.get("period") ?? "all", settings.fiscalYearStart);
  const base = settings.baseCurrency;
  let rows: unknown[][];

  if (type === "invoices") {
    const invoices = (await loadInvoices(sql)).filter((i) => inRange(i.issue_date, range));
    rows = [["Number", "Client", "Client email", "Service", "Issued", "Due", "Status", "Currency", "Subtotal", "VAT", "Total", "Withholding", "Paid", "Balance", `Rate to ${base}`, `Subtotal (${base})`]];
    for (const i of invoices) {
      const t = invoiceTotals(i, i.payments);
      rows.push([i.number, i.client_name, i.client_email, i.category, i.issue_date, i.due_date, invoiceState(i, i.payments), i.currency, t.subtotal, t.tax, t.total, t.withholding, t.paid, t.balance, i.fx_rate, t.subtotal * i.fx_rate]);
    }
  } else if (type === "payments") {
    const invoices = await loadInvoices(sql);
    rows = [["Date", "Invoice", "Client", "Method", "Reference", "Currency", "Amount", `Amount (${base})`, `Income excl. VAT (${base})`, `VAT (${base})`, `Withheld by client (${base})`]];
    for (const i of invoices) {
      for (const p of i.payments.filter((p) => inRange(p.paid_on, range))) {
        const a = allocatePayment(i, p.amount);
        rows.push([p.paid_on, i.number, i.client_name, p.method, p.reference, i.currency, p.amount, a.cash, a.income, a.vat, a.withheld]);
      }
    }
    rows = [rows[0], ...rows.slice(1).sort((a, b) => String(a[0]).localeCompare(String(b[0])))];
  } else if (type === "expenses") {
    const expenses = (await sql`select * from expenses order by spent_on`).map(toExpense).filter((e) => inRange(e.spent_on, range));
    rows = [["Date", "Paid to", "Category", "Description", "Currency", "Amount", "VAT included", `Rate to ${base}`, `Cost (${base})`, "Deductible", "Receipt"]];
    for (const e of expenses) {
      rows.push([e.spent_on, e.vendor, e.category, e.description, e.currency, e.amount, e.tax_amount, e.fx_rate, expenseCost(e, settings), e.deductible ? "Yes" : "No", e.receipt_url]);
    }
  } else if (type === "leads") {
    const leads = await sql`select created_at, name, email, phone, inquiry_type, budget, timeline, status, source from inquiries order by created_at`;
    rows = [["Date", "Name", "Email", "Phone", "Type", "Budget", "Timeline", "Status", "Source"]];
    for (const l of leads) {
      const date = (l.created_at instanceof Date ? l.created_at.toISOString() : String(l.created_at)).slice(0, 10);
      if (inRange(date, range)) rows.push([date, l.name, l.email, l.phone, l.inquiry_type, l.budget, l.timeline, l.status, sourceLabel(l.source)]);
    }
  } else {
    return NextResponse.json({ error: "Unknown export" }, { status: 400 });
  }

  const lastDay = new Date(Date.parse(range.to) - 86_400_000).toISOString().slice(0, 10);
  const name = `${type}-${range.key === "all" ? "all-time" : `${range.from}-to-${lastDay}`}.csv`;
  return new NextResponse(csv(rows), {
    headers: {
      "content-type": "text/csv; charset=utf-8",
      "content-disposition": `attachment; filename="${name}"`,
      "cache-control": "no-store",
    },
  });
}
