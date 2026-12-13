import Link from "next/link";
import { notFound } from "next/navigation";
import { ArrowDown, ArrowUp, ExternalLink, Mail, Star, Trash2 } from "lucide-react";
import { requireAdmin } from "@/lib/admin";
import { serialize } from "@/lib/db";
import { formatDay, isUuid, progressOf, stages, type ClientProject, type Milestone, type ProjectUpdate } from "@/lib/clients";
import {
  deleteClientProject, deleteMilestone, deleteUpdate, moveMilestone, requestReview, sendInvite, setMilestoneStatus, setStage,
} from "@/app/dashboard/client-actions";
import { PageHeader } from "@/components/admin/PageHeader";
import { DeleteButton } from "@/components/admin/ui";
import { AddMilestoneForm, ClientProjectForm, PostUpdateForm } from "@/components/admin/ClientForms";
import { MilestoneList, ProgressBar, StageStepper, StatusBadge, UpdatesFeed } from "@/components/portal/Progress";
import { cn } from "@/lib/utils";
import { formatDay as formatInvoiceDay, invoiceState, invoiceTotals, loadInvoices, money } from "@/lib/finance";
import { InvoiceStatePill } from "@/components/admin/FinanceBits";

const nextStatus = { upcoming: "in_progress", in_progress: "done", done: "upcoming" } as const;
const statusLabel = { upcoming: "Start", in_progress: "Mark done", done: "Reopen" } as const;

function Hidden({ values }: { values: Record<string, string> }) {
  return <>{Object.entries(values).map(([k, v]) => <input key={k} type="hidden" name={k} value={v} />)}</>;
}

const pill = "inline-flex items-center gap-1 rounded-full px-2.5 py-1 text-xs transition";

export default async function ClientProjectPage({
  params,
  searchParams,
}: {
  params: Promise<{ id: string }>;
  searchParams: Promise<Record<string, string | undefined>>;
}) {
  const { sql } = await requireAdmin();
  const { id } = await params;
  const query = await searchParams;
  if (!isUuid(id)) notFound();

  const [[project], milestones, updates] = await Promise.all([
    sql`select * from client_projects where id = ${id}`.then((r) => serialize<ClientProject>(r)),
    sql`select * from milestones where project_id = ${id} order by sort_order, created_at`.then((r) => serialize<Milestone>(r)),
    sql`select * from project_updates where project_id = ${id} order by created_at desc`.then((r) => serialize<ProjectUpdate>(r)),
  ]);
  const invoices = await loadInvoices(sql, { projectId: id });
  const paidByCurrency = new Map<string, number>();
  for (const i of invoices) paidByCurrency.set(i.currency, (paidByCurrency.get(i.currency) ?? 0) + invoiceTotals(i, i.payments).paid);
  const paidSoFar = [...paidByCurrency].filter(([, v]) => v > 0).map(([c, v]) => money(v, c));
  if (!project) notFound();
  const progress = progressOf(project.stage, milestones, project.status);

  const banner =
    query.invite === "sent" ? `Portal invite emailed to ${project.client_email}.`
    : query.review === "sent" ? `Review request emailed to ${project.client_email}.`
    : query.invite === "failed" ? null
    : query.saved ? "Saved — the client portal is updated."
    : null;

  return (
    <>
      <div className="flex flex-wrap items-start justify-between gap-4">
        <div>
          <Link href="/dashboard/clients" className="text-sm text-ink/50 hover:text-ink">← Clients</Link>
          <PageHeader title={project.title} subtitle={`${project.client_name} · ${project.client_email}`} />
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <Link href={`/portal/${project.id}`} target="_blank" className="inline-flex items-center gap-2 rounded-full px-4 py-2 text-sm text-ink/70 ring-1 ring-black/10 transition hover:bg-white hover:text-ink">
            <ExternalLink className="size-4" /> Client view
          </Link>
          <form action={sendInvite}>
            <Hidden values={{ id: project.id }} />
            <button type="submit" className="inline-flex items-center gap-2 rounded-full px-4 py-2 text-sm text-ink/70 ring-1 ring-black/10 transition hover:bg-white hover:text-ink">
              <Mail className="size-4" /> Resend invite
            </button>
          </form>
          <form action={requestReview}>
            <Hidden values={{ id: project.id }} />
            <button
              type="submit"
              title={project.review_requested_at ? `Last asked ${formatDay(project.review_requested_at)}` : "Email the client your Google and Trustpilot review links"}
              className={cn(
                "inline-flex items-center gap-2 rounded-full px-4 py-2 text-sm transition",
                project.status === "completed" && !project.review_requested_at ? "bg-ink text-white hover:bg-black" : "text-ink/70 ring-1 ring-black/10 hover:bg-white hover:text-ink",
              )}
            >
              <Star className="size-4" /> {project.review_requested_at ? "Ask again for a review" : "Ask for a review"}
            </button>
          </form>
          <DeleteButton action={deleteClientProject} id={project.id} label={project.title} />
        </div>
      </div>

      {banner && <p className="mb-6 rounded-xl border border-lime-300 bg-lime-50 px-4 py-3 text-sm text-lime-900">{banner}</p>}
      {query.review === "failed" && (
        <p className="mb-6 rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700">
          The review request didn&apos;t send. <span className="font-medium">{query.reason?.slice(0, 300) ?? "Check the server log for details."}</span>
        </p>
      )}
      {project.review_requested_at && !query.review && (
        <p className="mb-6 text-sm text-ink/50">Review requested {formatDay(project.review_requested_at)}.</p>
      )}
      {query.invite === "failed" && (
        <p className="mb-6 rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700">
          The invite email didn&apos;t send{query.saved ? ", but the project was saved" : ""}.{" "}
          {query.reason ? <span className="font-medium">{query.reason.slice(0, 300)}</span> : "Check the server log for details."}
        </p>
      )}

      {/* Overview: stage + progress, quick stage switch */}
      <section className="rounded-3xl bg-white p-6 shadow-sm ring-1 ring-black/5 sm:p-8">
        <div className="mb-6 flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-3">
            <StatusBadge status={project.status} />
            <span className="text-sm text-ink/55">{progress}% complete</span>
          </div>
          <div className="flex flex-wrap gap-1">
            {stages.map((s) => (
              <form key={s.key} action={setStage}>
                <Hidden values={{ id: project.id, stage: s.key }} />
                <button
                  type="submit"
                  className={cn(pill, s.key === project.stage ? "bg-ink text-white" : "bg-neutral-100 text-ink/60 hover:bg-lime/60 hover:text-ink")}
                >
                  {s.label}
                </button>
              </form>
            ))}
          </div>
        </div>
        <StageStepper stage={project.stage} status={project.status} />
        <ProgressBar value={progress} className="mt-8" />
      </section>

      <section className="mt-6 rounded-3xl bg-white p-6 shadow-sm ring-1 ring-black/5">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <h2 className="text-xl tracking-tight">Invoices</h2>
            {invoices.length > 0 && <p className="text-sm text-ink/55">{paidSoFar.length ? `Paid so far: ${paidSoFar.join(" + ")}` : "Nothing paid yet"}</p>}
          </div>
          <Link href={`/dashboard/invoices/new?project=${project.id}`} className="rounded-full bg-ink px-4 py-2 text-sm text-white transition hover:bg-black">New invoice</Link>
        </div>
        {invoices.length > 0 && (
          <ul className="mt-4 divide-y divide-black/5 border-t border-black/5">
            {invoices.map((i) => (
              <li key={i.id}>
                <Link href={`/dashboard/invoices/${i.id}`} className="flex items-center gap-3 py-3 text-sm hover:opacity-70">
                  <span className="min-w-0 flex-1"><span className="font-medium">{i.number}</span> <span className="text-ink/50">· {formatInvoiceDay(i.issue_date)}</span></span>
                  <span className="tabular-nums">{money(invoiceTotals(i).total, i.currency)}</span>
                  <InvoiceStatePill state={invoiceState(i, i.payments)} />
                </Link>
              </li>
            ))}
          </ul>
        )}
      </section>

      <div className="mt-6 grid gap-6 lg:grid-cols-2">
        <section className="space-y-4 rounded-3xl bg-white p-6 shadow-sm ring-1 ring-black/5">
          <h2 className="text-xl tracking-tight">Milestones</h2>
          <MilestoneList
            milestones={milestones}
            actions={(m) => (
              <div className="flex flex-wrap items-center gap-1">
                <form action={setMilestoneStatus}>
                  <Hidden values={{ id: m.id, status: nextStatus[m.status] }} />
                  <button type="submit" className={cn(pill, m.status === "in_progress" ? "bg-ink text-white hover:bg-black" : "bg-neutral-100 text-ink/70 hover:bg-lime/60")}>
                    {statusLabel[m.status]}
                  </button>
                </form>
                {(["up", "down"] as const).map((dir) => (
                  <form key={dir} action={moveMilestone}>
                    <Hidden values={{ id: m.id, dir }} />
                    <button type="submit" aria-label={`Move ${dir}`} className={cn(pill, "text-ink/40 hover:bg-neutral-100 hover:text-ink")}>
                      {dir === "up" ? <ArrowUp className="size-3.5" /> : <ArrowDown className="size-3.5" />}
                    </button>
                  </form>
                ))}
                <form action={deleteMilestone}>
                  <Hidden values={{ id: m.id }} />
                  <button type="submit" aria-label="Delete milestone" className={cn(pill, "text-ink/40 hover:bg-red-50 hover:text-red-600")}>
                    <Trash2 className="size-3.5" />
                  </button>
                </form>
              </div>
            )}
          />
          <AddMilestoneForm projectId={project.id} />
        </section>

        <section className="space-y-4 rounded-3xl bg-white p-6 shadow-sm ring-1 ring-black/5">
          <h2 className="text-xl tracking-tight">Progress updates</h2>
          <PostUpdateForm projectId={project.id} clientEmail={project.client_email} />
          <UpdatesFeed
            updates={updates}
            actions={(u) => (
              <form action={deleteUpdate}>
                <Hidden values={{ id: u.id }} />
                <button type="submit" aria-label="Delete update" className="text-ink/30 transition hover:text-red-600"><Trash2 className="size-3.5" /></button>
              </form>
            )}
          />
        </section>
      </div>

      <section className="mt-6 rounded-3xl bg-white p-6 shadow-sm ring-1 ring-black/5 sm:p-8">
        <h2 className="mb-6 text-xl tracking-tight">Project details</h2>
        <ClientProjectForm project={project} />
      </section>
    </>
  );
}
