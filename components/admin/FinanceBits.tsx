import Link from "next/link";
import { Download } from "lucide-react";
import { periods, stateLabel, type InvoiceState } from "@/lib/finance";
import { cn } from "@/lib/utils";

const stateStyle: Record<InvoiceState, { pill: string; dot: string }> = {
  draft: { pill: "bg-neutral-100 text-ink/60", dot: "bg-neutral-400" },
  sent: { pill: "bg-sky-50 text-sky-800", dot: "bg-sky-500" },
  partial: { pill: "bg-amber-50 text-amber-800", dot: "bg-amber-500" },
  paid: { pill: "bg-lime-100 text-lime-900", dot: "bg-lime-500" },
  overdue: { pill: "bg-red-50 text-red-700", dot: "bg-red-500" },
  void: { pill: "bg-neutral-100 text-ink/40 line-through", dot: "bg-neutral-300" },
};

export function InvoiceStatePill({ state }: { state: InvoiceState }) {
  const s = stateStyle[state];
  return (
    <span className={cn("inline-flex shrink-0 items-center gap-1.5 rounded-full px-2.5 py-0.5 text-xs", s.pill)}>
      <span className={cn("size-1.5 rounded-full", s.dot)} /> {stateLabel[state]}
    </span>
  );
}

/** Period switcher as links, so every view is a shareable URL and works without JavaScript. */
export function PeriodTabs({ current, basePath, extra = {} }: { current: string; basePath: string; extra?: Record<string, string | undefined> }) {
  return (
    <nav aria-label="Reporting period" className="-mx-1 flex gap-1 overflow-x-auto px-1 pb-1">
      {periods.map((p) => {
        const params = new URLSearchParams({ ...Object.fromEntries(Object.entries(extra).filter(([, v]) => v)), period: p.key } as Record<string, string>);
        return (
          <Link
            key={p.key}
            href={`${basePath}?${params}`}
            aria-current={p.key === current ? "page" : undefined}
            className={cn(
              "shrink-0 rounded-full px-3.5 py-1.5 text-sm transition",
              p.key === current ? "bg-ink text-white" : "text-ink/60 ring-1 ring-black/10 hover:bg-white hover:text-ink",
            )}
          >
            {p.label}
          </Link>
        );
      })}
    </nav>
  );
}

export function ExportLink({ type, period, label }: { type: string; period: string; label: string }) {
  return (
    <a
      href={`/dashboard/export?type=${type}&period=${period}`}
      className="inline-flex items-center gap-1.5 rounded-full px-3.5 py-1.5 text-sm text-ink/70 ring-1 ring-black/10 transition hover:bg-white hover:text-ink"
    >
      <Download className="size-3.5" /> {label}
    </a>
  );
}
