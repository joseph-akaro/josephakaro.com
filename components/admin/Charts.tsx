import { cn } from "@/lib/utils";

/*
 * Small server-rendered charts for the backoffice. Colours come from a validated categorical palette
 * (slot 1 blue, slot 2 orange); text always uses the ink tokens, never the series colour.
 * Every chart has a hover/focus tooltip and a table view, so nothing relies on colour alone.
 */
export const seriesColor = { blue: "#257de0", orange: "#f47230" } as const;
/** Ordinal ramp (one hue, light → dark) for ordered stages such as the sales funnel. */
const ordinalRamp = ["#84b9f3", "#519ced", "#257de0", "#1b64be", "#0f4a96"];

type Format = (n: number) => string;

function niceMax(v: number) {
  if (v <= 0) return 1;
  const p = 10 ** Math.floor(Math.log10(v));
  const n = v / p;
  const step = n <= 1 ? 1 : n <= 2 ? 2 : n <= 2.5 ? 2.5 : n <= 5 ? 5 : 10;
  return step * p;
}

export function ChartCard({ title, subtitle, children, className, action }: { title: string; subtitle?: string; children: React.ReactNode; className?: string; action?: React.ReactNode }) {
  return (
    <section className={cn("min-w-0 rounded-3xl bg-white p-5 shadow-sm ring-1 ring-black/5 sm:p-6", className)}>
      <div className="mb-4 flex items-start justify-between gap-3">
        <div>
          <h2 className="text-base font-medium tracking-tight">{title}</h2>
          {subtitle && <p className="text-xs text-ink/50">{subtitle}</p>}
        </div>
        {action}
      </div>
      {children}
    </section>
  );
}

export function Kpi({ label, value, sub, tone, href }: { label: string; value: string; sub?: React.ReactNode; tone?: "dark" | "warn"; href?: string }) {
  const body = (
    <>
      <p className={cn("text-xs", tone === "dark" ? "text-white/60" : "text-ink/55")}>{label}</p>
      <p className={cn("mt-2 tracking-tight tabular-nums", value.length > 13 ? "text-xl sm:text-2xl" : "text-2xl sm:text-3xl")}>{value}</p>
      {sub && <p className={cn("mt-1 text-xs", tone === "dark" ? "text-white/60" : tone === "warn" ? "text-amber-700" : "text-ink/50")}>{sub}</p>}
    </>
  );
  const cls = cn(
    "block rounded-3xl p-5 shadow-sm ring-1 transition",
    tone === "dark" ? "bg-ink text-white ring-ink" : "bg-white ring-black/5",
    href && "hover:-translate-y-0.5",
  );
  return href ? <a href={href} className={cls}>{body}</a> : <div className={cls}>{body}</div>;
}

function TableView({ head, rows }: { head: string[]; rows: (string | number)[][] }) {
  return (
    <details className="mt-4 text-xs">
      <summary className="cursor-pointer text-ink/50 hover:text-ink">Show as table</summary>
      <div className="mt-2 overflow-x-auto">
        <table className="w-full text-left tabular-nums">
          <thead className="text-ink/50">
            <tr>{head.map((h, i) => <th key={h} className={cn("py-1.5 pr-3 font-normal", i > 0 && "text-right")}>{h}</th>)}</tr>
          </thead>
          <tbody className="divide-y divide-black/5">
            {rows.map((r, i) => (
              <tr key={i}>{r.map((c, j) => <td key={j} className={cn("py-1.5 pr-3", j > 0 && "text-right")}>{c}</td>)}</tr>
            ))}
          </tbody>
        </table>
      </div>
    </details>
  );
}

/** Columns per month, one bar per series side by side, on one shared axis. */
export function MonthlyBars({
  months,
  series,
  format,
  height = 180,
}: {
  months: { label: string; values: number[] }[];
  series: { name: string; color: string }[];
  format: Format;
  height?: number;
}) {
  const max = niceMax(Math.max(0, ...months.flatMap((m) => m.values)));
  const ticks = [max, max / 2, 0];
  const empty = months.every((m) => m.values.every((v) => v === 0));

  return (
    <div>
      {series.length > 1 && (
        <ul className="mb-3 flex flex-wrap gap-4 text-xs text-ink/70">
          {series.map((s) => (
            <li key={s.name} className="flex items-center gap-1.5">
              <span className="size-2.5 rounded-sm" style={{ background: s.color }} /> {s.name}
            </li>
          ))}
        </ul>
      )}
      <div className="flex gap-2">
        <div className="relative w-12 shrink-0 text-right text-[10px] text-ink/45 tabular-nums" style={{ height }}>
          {ticks.map((t, i) => (
            <span key={i} className="absolute right-0 -translate-y-1/2" style={{ top: `${(i / (ticks.length - 1)) * 100}%` }}>{format(t)}</span>
          ))}
        </div>
        <div className="min-w-0 flex-1">
          <div className="relative" style={{ height }}>
            {ticks.map((_, i) => (
              <div key={i} className="absolute inset-x-0 border-t border-black/[0.06]" style={{ top: `${(i / (ticks.length - 1)) * 100}%` }} />
            ))}
            {empty && <p className="absolute inset-0 grid place-items-center text-xs text-ink/40">Nothing recorded yet</p>}
            <div className="absolute inset-0 flex">
              {months.map((m, i) => {
                const align = i < 2 ? "left-0" : i > months.length - 3 ? "right-0" : "left-1/2 -translate-x-1/2";
                return (
                  <div key={m.label + i} tabIndex={0} className="group relative flex flex-1 items-end justify-center gap-0.5 rounded-md outline-none hover:bg-black/[0.03] focus-visible:bg-black/[0.05]">
                    {m.values.map((v, j) => (
                      <span
                        key={j}
                        className="w-full max-w-3.5 rounded-t-[4px]"
                        style={{ height: v > 0 ? `max(2px, ${(v / max) * 100}%)` : 0, background: series[j].color }}
                      />
                    ))}
                    <div className={cn("pointer-events-none absolute bottom-full z-10 mb-1 w-max min-w-32 rounded-xl bg-ink px-3 py-2 text-xs text-white opacity-0 shadow-lg transition group-hover:opacity-100 group-focus-visible:opacity-100", align)}>
                      <p className="mb-1 text-white/60">{m.label}</p>
                      {series.map((s, j) => (
                        <p key={s.name} className="flex items-center justify-between gap-4 tabular-nums">
                          <span className="flex items-center gap-1.5"><span className="size-2 rounded-sm" style={{ background: s.color }} />{s.name}</span>
                          {format(m.values[j])}
                        </p>
                      ))}
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
          <div className="mt-1.5 flex">
            {months.map((m, i) => (
              <span key={m.label + i} className={cn("flex-1 whitespace-nowrap text-center text-[10px] text-ink/45", i % 2 === 1 && "max-sm:invisible")}>{m.label}</span>
            ))}
          </div>
        </div>
      </div>
      <TableView head={["Month", ...series.map((s) => s.name)]} rows={months.map((m) => [m.label, ...m.values.map(format)])} />
    </div>
  );
}

/** Horizontal bars, largest first. One colour: the bar length carries the value. */
export function RankedBars({ rows, format, color = seriesColor.blue, empty = "Nothing recorded yet", limit = 6 }: {
  rows: { label: string; value: number; note?: string }[];
  format: Format;
  color?: string;
  empty?: string;
  limit?: number;
}) {
  const sorted = [...rows].filter((r) => r.value > 0).sort((a, b) => b.value - a.value);
  const shown = sorted.length > limit ? [...sorted.slice(0, limit - 1), { label: "Other", value: sorted.slice(limit - 1).reduce((s, r) => s + r.value, 0) }] : sorted;
  const max = Math.max(0, ...shown.map((r) => r.value));
  const total = sorted.reduce((s, r) => s + r.value, 0);
  if (!shown.length) return <p className="py-6 text-center text-xs text-ink/40">{empty}</p>;

  return (
    <ul className="space-y-3">
      {shown.map((r) => (
        <li key={r.label} className="group" title={`${r.label}: ${format(r.value)} (${Math.round((r.value / total) * 100)}%)`}>
          <div className="mb-1 flex items-baseline justify-between gap-3 text-sm">
            <span className="truncate">{r.label}</span>
            <span className="shrink-0 tabular-nums text-ink/70">
              {format(r.value)} <span className="text-xs text-ink/40">{Math.round((r.value / total) * 100)}%</span>
            </span>
          </div>
          <div className="h-2 rounded-full bg-black/[0.04]">
            <div className="h-full rounded-full transition group-hover:opacity-80" style={{ width: `${Math.max(1.5, (r.value / max) * 100)}%`, background: color }} />
          </div>
        </li>
      ))}
    </ul>
  );
}

/** Ordered stages, each a share of the first. */
export function Funnel({ steps }: { steps: { label: string; value: number; hint?: string }[] }) {
  const first = steps[0]?.value ?? 0;
  return (
    <ol className="space-y-3">
      {steps.map((s, i) => {
        const pct = first > 0 ? (s.value / first) * 100 : 0;
        const prev = i > 0 ? steps[i - 1].value : 0;
        return (
          <li key={s.label} title={s.hint}>
            <div className="mb-1 flex items-baseline justify-between gap-3 text-sm">
              <span>{s.label}</span>
              <span className="tabular-nums text-ink/70">
                {s.value}
                {i > 0 && prev > 0 && <span className="ml-1.5 text-xs text-ink/40">{Math.round((s.value / prev) * 100)}% of previous</span>}
              </span>
            </div>
            <div className="h-6 rounded-lg bg-black/[0.04]">
              <div className="h-full rounded-lg" style={{ width: `${s.value > 0 ? Math.max(2, pct) : 0}%`, background: ordinalRamp[Math.min(i, ordinalRamp.length - 1)] }} />
            </div>
          </li>
        );
      })}
    </ol>
  );
}
