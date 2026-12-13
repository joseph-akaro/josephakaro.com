import {
  allocatePayment, change, expenseCost, inRange, invoiceState, invoiceTotals, lastMonths, periodRange, previousRange, sourceLabel,
  type Expense, type FinanceSettings, type InvoiceState, type InvoiceWithPayments,
} from "@/lib/finance";

export type Lead = { id: string; created_at: string; inquiry_type: string; budget: string | null; status: string; source: string | null };
export type ClientRow = { id: string; inquiry_id: string | null; created_at: string; client_name: string; company: string | null; title: string };

export type ReportInput = {
  invoices: InvoiceWithPayments[];
  expenses: Expense[];
  leads: Lead[];
  clients: ClientRow[];
};

type Range = { from: string; to: string };
type Breakdown = { label: string; value: number }[];

const tally = (pairs: [string, number][]): Breakdown => {
  const m = new Map<string, number>();
  for (const [k, v] of pairs) m.set(k, (m.get(k) ?? 0) + v);
  return [...m].map(([label, value]) => ({ label, value }));
};

function money(input: ReportInput, settings: FinanceSettings, r: Range) {
  let revenue = 0, cash = 0, vat = 0, withheld = 0;
  const byClient: [string, number][] = [];
  const byService: [string, number][] = [];
  for (const inv of input.invoices) {
    for (const p of inv.payments) {
      if (!inRange(p.paid_on, r)) continue;
      const a = allocatePayment(inv, p.amount);
      revenue += a.income; cash += a.cash; vat += a.vat; withheld += a.withheld;
      byClient.push([inv.client_name, a.income]);
      byService.push([inv.category || "Uncategorised", a.income]);
    }
  }
  let costs = 0, deductible = 0, inputVat = 0;
  const byCategory: [string, number][] = [];
  for (const e of input.expenses) {
    if (!inRange(e.spent_on, r)) continue;
    const c = expenseCost(e, settings);
    costs += c;
    if (e.deductible) deductible += c;
    if (settings.vatRegistered) inputVat += e.tax_amount * e.fx_rate;
    byCategory.push([e.category, c]);
  }
  const invoiced = input.invoices
    .filter((i) => i.status === "sent" && inRange(i.issue_date, r))
    .reduce((s, i) => s + invoiceTotals(i).subtotal * i.fx_rate, 0);
  return { revenue, cash, vat, withheld, costs, deductible, inputVat, invoiced, byClient, byService, byCategory };
}

export function buildReport(input: ReportInput, settings: FinanceSettings, periodKey: string | undefined, now = new Date()) {
  const range = periodRange(periodKey, settings.fiscalYearStart, now);
  const prev = previousRange(range);
  const today = now.toISOString().slice(0, 10);

  const cur = money(input, settings, range);
  const before = prev ? money(input, settings, prev) : null;
  const profit = cur.revenue - cur.costs;

  // Tax (estimates; cash basis).
  const taxableProfit = cur.revenue - cur.deductible;
  const incomeTax = Math.max(0, taxableProfit) * (settings.incomeTaxRate / 100);
  const tax = {
    vatCollected: cur.vat,
    vatOnExpenses: cur.inputVat,
    vatPayable: Math.max(0, cur.vat - cur.inputVat),
    withheld: cur.withheld,
    taxableProfit,
    incomeTax,
    setAside: Math.max(0, incomeTax - cur.withheld) + Math.max(0, cur.vat - cur.inputVat),
  };

  // Receivables, as of today.
  const open = input.invoices
    .map((inv) => ({ inv, state: invoiceState(inv, inv.payments, today) as InvoiceState, totals: invoiceTotals(inv, inv.payments) }))
    .filter((r) => r.state === "sent" || r.state === "partial" || r.state === "overdue")
    .sort((a, b) => (a.inv.due_date ?? "9999").localeCompare(b.inv.due_date ?? "9999"));
  const outstanding = open.reduce((s, r) => s + r.totals.balance * r.inv.fx_rate, 0);
  const overdue = open.filter((r) => r.state === "overdue");
  const overdueSum = overdue.reduce((s, r) => s + r.totals.balance * r.inv.fx_rate, 0);

  // Leads & sales.
  const day = (iso: string) => iso.slice(0, 10);
  const leads = input.leads.filter((l) => inRange(day(l.created_at), range));
  const prevLeads = prev ? input.leads.filter((l) => inRange(day(l.created_at), prev)).length : null;
  const clientByInquiry = new Map(input.clients.filter((c) => c.inquiry_id).map((c) => [c.inquiry_id as string, c]));
  const paidProjects = new Set(input.invoices.filter((i) => i.payments.length && i.client_project_id).map((i) => i.client_project_id as string));
  const won = leads.filter((l) => clientByInquiry.has(l.id));
  const newClients = input.clients.filter((c) => inRange(day(c.created_at), range)).length;

  const projectValues = new Map<string, number>();
  for (const i of input.invoices) {
    if (i.status === "sent" && i.client_project_id) {
      projectValues.set(i.client_project_id, (projectValues.get(i.client_project_id) ?? 0) + invoiceTotals(i).subtotal * i.fx_rate);
    }
  }
  const avgProjectValue = projectValues.size ? [...projectValues.values()].reduce((a, b) => a + b, 0) / projectValues.size : 0;

  // Last 12 months.
  const months = lastMonths(12, now);
  const monthly = months.map((m) => {
    const r = { from: `${m.key}-01`, to: nextMonth(m.key) };
    const x = money(input, settings, r);
    return { label: m.label, revenue: x.revenue, costs: x.costs, leads: input.leads.filter((l) => inRange(day(l.created_at), r)).length };
  });

  return {
    range,
    hasPrevious: Boolean(prev),
    kpis: {
      revenue: cur.revenue,
      revenueChange: before ? change(cur.revenue, before.revenue) : null,
      cash: cur.cash,
      costs: cur.costs,
      costsChange: before ? change(cur.costs, before.costs) : null,
      profit,
      profitChange: before ? change(profit, before.revenue - before.costs) : null,
      margin: cur.revenue > 0 ? profit / cur.revenue : null,
      invoiced: cur.invoiced,
      outstanding,
      openCount: open.length,
      overdueSum,
      overdueCount: overdue.length,
      leads: leads.length,
      leadsChange: prevLeads !== null ? change(leads.length, prevLeads) : null,
      conversion: leads.length ? won.length / leads.length : null,
      newClients,
      avgProjectValue,
    },
    tax,
    funnel: [
      { label: "Inquiries", value: leads.length, hint: "Messages from the contact form" },
      { label: "Replied", value: leads.filter((l) => l.status !== "new").length, hint: "Marked replied or archived" },
      { label: "Became clients", value: won.length, hint: "A client project was created from the inquiry" },
      { label: "Paid you", value: won.filter((l) => paidProjects.has(clientByInquiry.get(l.id)!.id)).length, hint: "At least one payment recorded" },
    ],
    monthly,
    breakdowns: {
      sources: tally(leads.map((l) => [sourceLabel(l.source), 1])),
      budgets: tally(leads.map((l) => [l.budget || "Not given", 1])),
      types: tally(leads.map((l) => [l.inquiry_type, 1])),
      revenueByClient: tally(cur.byClient),
      revenueByService: tally(cur.byService),
      costsByCategory: tally(cur.byCategory),
    },
    unpaid: open.slice(0, 6).map((r) => ({
      id: r.inv.id, number: r.inv.number, client: r.inv.client_name, due: r.inv.due_date, state: r.state,
      balance: r.totals.balance, currency: r.inv.currency,
    })),
  };
}

function nextMonth(key: string) {
  const [y, m] = key.split("-").map(Number);
  return new Date(Date.UTC(y, m, 1)).toISOString().slice(0, 10);
}

export type Report = ReturnType<typeof buildReport>;
