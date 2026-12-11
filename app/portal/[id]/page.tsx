import Link from "next/link";
import { notFound } from "next/navigation";
import { ArrowUpRight, CalendarCheck, CalendarClock, Flag, Mail } from "lucide-react";
import { serialize } from "@/lib/db";
import {
  formatDay, isUuid, progressOf, requireClient, stageIndex, stageLabel, stages,
  type ClientProject, type Milestone, type ProjectUpdate,
} from "@/lib/clients";
import { MilestoneList, ProgressBar, StageStepper, StatusBadge, UpdatesFeed } from "@/components/portal/Progress";

export default async function PortalProject({ params }: { params: Promise<{ id: string }> }) {
  const { sql, email, isAdmin } = await requireClient();
  const { id } = await params;
  if (!isUuid(id)) notFound();

  // Clients only ever see their own projects; a wrong id looks the same as a missing one.
  const [project] = serialize<ClientProject>(
    isAdmin
      ? await sql`select * from client_projects where id = ${id}`
      : await sql`select * from client_projects where id = ${id} and lower(client_email) = lower(${email})`,
  );
  if (!project) notFound();

  const [milestones, updates, [{ n: others }]] = await Promise.all([
    sql`select * from milestones where project_id = ${id} order by sort_order, created_at`.then((r) => serialize<Milestone>(r)),
    sql`select * from project_updates where project_id = ${id} order by created_at desc limit 50`.then((r) => serialize<ProjectUpdate>(r)),
    sql`select count(*)::int as n from client_projects where lower(client_email) = lower(${project.client_email}) and id <> ${id}`,
  ]);

  const progress = progressOf(project.stage, milestones, project.status);
  const current = milestones.find((m) => m.status === "in_progress");
  const next = milestones.find((m) => m.status === "upcoming");
  const done = milestones.filter((m) => m.status === "done").length;
  const stage = stages[stageIndex(project.stage)];

  const facts = [
    { icon: CalendarCheck, label: "Started", value: formatDay(project.start_date) },
    { icon: CalendarClock, label: "Target launch", value: formatDay(project.target_date) },
    { icon: Flag, label: "Milestones", value: milestones.length ? `${done} of ${milestones.length} done` : null },
  ].filter((f) => f.value);

  return (
    <div className="pt-4">
      {others > 0 && <Link href="/portal" className="text-sm text-ink/50 hover:text-ink">← All projects</Link>}

      {/* Hero */}
      <section className="mt-3">
        <div className="flex flex-wrap items-center gap-2">
          <StatusBadge status={project.status} />
          <span className="text-xs text-ink/50">Updated {formatDay(project.updated_at)}</span>
        </div>
        <h1 className="mt-3 text-4xl tracking-tight sm:text-5xl">{project.title}</h1>
        {project.summary && <p className="mt-3 max-w-2xl whitespace-pre-line leading-relaxed text-ink/65">{project.summary}</p>}
        {(project.staging_url || project.live_url) && (
          <div className="mt-5 flex flex-wrap gap-2">
            {project.live_url && (
              <a href={project.live_url} target="_blank" rel="noopener noreferrer" className="inline-flex items-center gap-1.5 rounded-full bg-ink px-4 py-2 text-sm text-white transition hover:bg-black">
                Open live site <ArrowUpRight className="size-4" />
              </a>
            )}
            {project.staging_url && (
              <a href={project.staging_url} target="_blank" rel="noopener noreferrer" className="inline-flex items-center gap-1.5 rounded-full bg-white px-4 py-2 text-sm text-ink ring-1 ring-black/10 transition hover:ring-black/25">
                Preview build <ArrowUpRight className="size-4" />
              </a>
            )}
          </div>
        )}
      </section>

      {/* Progress overview */}
      <section className="mt-8 grid gap-4 md:grid-cols-[1fr_18rem]">
        <div className="rounded-3xl bg-white p-6 shadow-sm ring-1 ring-black/5 sm:p-8">
          <div className="flex items-end justify-between gap-4">
            <div>
              <p className="text-sm text-ink/50">Overall progress</p>
              <p className="mt-1 text-5xl tracking-tight">{progress}<span className="text-2xl text-ink/40">%</span></p>
            </div>
            <div className="text-right">
              <p className="text-sm text-ink/50">Current stage</p>
              <p className="mt-1 text-lg font-medium">{project.status === "completed" ? "Completed" : stageLabel(project.stage)}</p>
              {project.status !== "completed" && <p className="text-xs text-ink/45">{stage?.text}</p>}
            </div>
          </div>
          <ProgressBar value={progress} className="mt-5 h-3" />
          <div className="mt-8">
            <StageStepper stage={project.stage} status={project.status} />
          </div>
        </div>

        <aside className="space-y-4">
          <div className="rounded-3xl bg-ink p-6 text-white">
            <p className="font-serif text-base italic text-white/60">/ Now working on</p>
            <p className="mt-2 text-lg leading-snug">{current?.title ?? (project.status === "completed" ? "All done — thank you!" : stage?.label ?? "Planning")}</p>
            {next && <p className="mt-4 text-sm text-white/55">Up next: <span className="text-white/85">{next.title}</span></p>}
          </div>
          {facts.length > 0 && (
            <dl className="space-y-3 rounded-3xl bg-white p-6 shadow-sm ring-1 ring-black/5">
              {facts.map(({ icon: Icon, label, value }) => (
                <div key={label} className="flex items-center justify-between gap-3 text-sm">
                  <dt className="inline-flex items-center gap-2 text-ink/50"><Icon className="size-4" />{label}</dt>
                  <dd className="font-medium">{value}</dd>
                </div>
              ))}
            </dl>
          )}
        </aside>
      </section>

      {/* Milestones + updates */}
      <section className="mt-4 grid gap-4 lg:grid-cols-2">
        <div className="rounded-3xl bg-white p-6 shadow-sm ring-1 ring-black/5 sm:p-8">
          <h2 className="mb-5 text-2xl tracking-tight">Milestones</h2>
          <MilestoneList milestones={milestones} />
        </div>
        <div className="rounded-3xl bg-white p-6 shadow-sm ring-1 ring-black/5 sm:p-8">
          <h2 className="mb-5 text-2xl tracking-tight">Updates</h2>
          <UpdatesFeed updates={updates} />
        </div>
      </section>

      <section className="mt-4 flex flex-col items-start justify-between gap-4 rounded-3xl bg-white p-6 shadow-sm ring-1 ring-black/5 sm:flex-row sm:items-center sm:p-8">
        <div>
          <p className="text-lg">Questions or feedback?</p>
          <p className="text-sm text-ink/55">Reply to any update email, or write to me directly.</p>
        </div>
        <a href={`mailto:info@josephakaro.com?subject=${encodeURIComponent(`Re: ${project.title}`)}`} className="inline-flex items-center gap-2 rounded-full bg-ink px-5 py-2.5 text-sm text-white transition hover:bg-black">
          <Mail className="size-4" /> Message Joseph
        </a>
      </section>
    </div>
  );
}
