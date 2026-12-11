import { Check, Circle, CircleDot } from "lucide-react";
import { formatDay, stageIndex, stages, type Milestone, type ProjectStatus, type ProjectUpdate, type Stage } from "@/lib/clients";
import { Markdown } from "@/lib/markdown";
import { cn } from "@/lib/utils";

export function StatusBadge({ status }: { status: ProjectStatus }) {
  const map = {
    active: ["bg-lime-100 text-lime-900", "bg-lime-500", "Active"],
    paused: ["bg-amber-100 text-amber-900", "bg-amber-500", "Paused"],
    completed: ["bg-neutral-900 text-white", "bg-lime", "Completed"],
  } as const;
  const [box, dot, label] = map[status];
  return (
    <span className={cn("inline-flex items-center gap-1.5 rounded-full px-2.5 py-0.5 text-xs", box)}>
      <span className={cn("size-1.5 rounded-full", dot)} /> {label}
    </span>
  );
}

export function ProgressBar({ value, className }: { value: number; className?: string }) {
  return (
    <div className={cn("h-2 overflow-hidden rounded-full bg-black/[0.07]", className)} role="progressbar" aria-valuenow={value} aria-valuemin={0} aria-valuemax={100}>
      <div className="h-full rounded-full bg-lime-500 transition-[width] duration-700" style={{ width: `${value}%` }} />
    </div>
  );
}

/** Horizontal (desktop) / vertical (mobile) stepper of development stages. */
export function StageStepper({ stage, status }: { stage: Stage; status: ProjectStatus }) {
  const current = status === "completed" ? stages.length : stageIndex(stage);
  return (
    <ol className="grid gap-3 sm:grid-cols-6 sm:gap-0">
      {stages.map((s, i) => {
        const done = i < current;
        const active = i === current;
        return (
          <li key={s.key} className="relative flex items-start gap-3 sm:flex-col sm:items-center sm:gap-2 sm:text-center">
            {/* connector */}
            {i > 0 && (
              <span aria-hidden className={cn("absolute hidden h-0.5 sm:block sm:right-1/2 sm:top-4 sm:w-full", i <= current ? "bg-lime-500" : "bg-black/10")} />
            )}
            <span
              className={cn(
                "relative z-10 grid size-8 shrink-0 place-items-center rounded-full text-xs font-medium ring-4 ring-white",
                done && "bg-lime-500 text-ink",
                active && "bg-ink text-lime",
                !done && !active && "bg-neutral-100 text-ink/40",
              )}
            >
              {done ? <Check className="size-4" /> : i + 1}
            </span>
            <span className="sm:px-1">
              <span className={cn("block text-sm", active ? "font-medium text-ink" : done ? "text-ink/80" : "text-ink/45")}>{s.label}</span>
              <span className={cn("block text-xs", active ? "text-ink/60" : "text-ink/35")}>{s.text}</span>
            </span>
          </li>
        );
      })}
    </ol>
  );
}

export function MilestoneList({ milestones, actions }: { milestones: Milestone[]; actions?: (m: Milestone) => React.ReactNode }) {
  if (!milestones.length) return <p className="rounded-2xl bg-neutral-50 p-6 text-center text-sm text-ink/50">Milestones will appear here once the plan is set.</p>;
  return (
    <ol className="relative space-y-1 before:absolute before:bottom-5 before:left-[27px] before:top-5 before:w-px before:bg-black/10">
      {milestones.map((m) => {
        const Icon = m.status === "done" ? Check : m.status === "in_progress" ? CircleDot : Circle;
        return (
          <li key={m.id} className={cn("relative flex gap-4 rounded-2xl p-2", m.status === "in_progress" && "bg-lime-50")}>
            <span
              className={cn(
                "relative z-10 grid size-6 shrink-0 translate-x-2 translate-y-0.5 place-items-center rounded-full",
                m.status === "done" ? "bg-lime-500 text-ink" : m.status === "in_progress" ? "bg-ink text-lime" : "bg-white text-ink/30 ring-1 ring-black/10",
              )}
            >
              <Icon className="size-3.5" />
            </span>
            <div className="min-w-0 flex-1 pl-2">
              <div className="flex flex-wrap items-baseline justify-between gap-x-3">
                <p className={cn("font-medium", m.status === "done" ? "text-ink/60 line-through decoration-black/20" : "text-ink")}>{m.title}</p>
                <p className="text-xs text-ink/45">
                  {m.status === "done" && m.completed_at ? `Done ${formatDay(m.completed_at)}` : m.due_date ? `Due ${formatDay(m.due_date)}` : m.status === "in_progress" ? "In progress" : ""}
                </p>
              </div>
              {m.description && <p className="mt-0.5 text-sm text-ink/55">{m.description}</p>}
              {actions && <div className="mt-2">{actions(m)}</div>}
            </div>
          </li>
        );
      })}
    </ol>
  );
}

export function UpdatesFeed({ updates, actions }: { updates: ProjectUpdate[]; actions?: (u: ProjectUpdate) => React.ReactNode }) {
  if (!updates.length) return <p className="rounded-2xl bg-neutral-50 p-6 text-center text-sm text-ink/50">No updates yet.</p>;
  return (
    <ul className="space-y-4">
      {updates.map((u) => (
        <li key={u.id} className="rounded-2xl border border-black/5 bg-white p-5">
          <div className="flex items-center justify-between gap-3">
            <p className="text-xs text-ink/45">{new Intl.DateTimeFormat("en", { dateStyle: "medium", timeStyle: "short" }).format(new Date(u.created_at))}</p>
            {actions?.(u)}
          </div>
          <Markdown source={u.body} className="prose-site prose-compact mt-2" />
        </li>
      ))}
    </ul>
  );
}
