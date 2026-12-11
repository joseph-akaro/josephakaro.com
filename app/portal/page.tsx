import Link from "next/link";
import { redirect } from "next/navigation";
import { ArrowUpRight, CalendarClock } from "lucide-react";
import { serialize } from "@/lib/db";
import { formatDay, progressOf, requireClient, stageLabel, type ClientProject, type Milestone } from "@/lib/clients";
import { ProgressBar, StatusBadge } from "@/components/portal/Progress";
import { GetInTouch } from "@/components/site/Shared";

export default async function Portal() {
  const { sql, email, name } = await requireClient();
  const projects = serialize<ClientProject>(
    await sql`select * from client_projects where lower(client_email) = lower(${email}) order by (status = 'completed'), updated_at desc`,
  );
  // Most clients have one project: take them straight to it.
  if (projects.length === 1) redirect(`/portal/${projects[0].id}`);

  const ids = projects.map((p) => p.id);
  const milestones = ids.length
    ? ((await sql`select project_id, status from milestones where project_id = any(${ids})`) as Pick<Milestone, "project_id" | "status">[])
    : [];

  return (
    <div className="pt-6">
      <p className="font-serif text-lg italic text-ink/55">/ Welcome{name ? `, ${name.split(" ")[0]}` : ""}</p>
      <h1 className="mt-1 text-4xl tracking-tight sm:text-5xl">Your projects</h1>

      {projects.length === 0 ? (
        <div className="mt-10 rounded-3xl bg-white p-10 text-center shadow-sm ring-1 ring-black/5">
          <p className="font-serif text-2xl italic">Nothing here yet</p>
          <p className="mx-auto mt-3 max-w-md text-sm leading-relaxed text-ink/60">
            No projects are linked to <b className="text-ink">{email}</b>. Once we start working together I&apos;ll add your project and
            you&apos;ll follow its progress here. Signed up with a different email? Sign out and use the one you shared with me.
          </p>
          <div className="mt-6 flex justify-center"><GetInTouch label="Start a project" /></div>
        </div>
      ) : (
        <ul className="mt-8 grid gap-4 md:grid-cols-2">
          {projects.map((p) => {
            const progress = progressOf(p.stage, milestones.filter((m) => m.project_id === p.id), p.status);
            return (
              <li key={p.id}>
                <Link href={`/portal/${p.id}`} className="group block rounded-3xl bg-white p-6 shadow-sm ring-1 ring-black/5 transition hover:-translate-y-0.5">
                  <div className="flex items-start justify-between gap-3">
                    <p className="text-xl tracking-tight">{p.title}</p>
                    <ArrowUpRight className="size-5 text-ink/30 transition group-hover:text-ink" />
                  </div>
                  <div className="mt-2 flex items-center gap-2"><StatusBadge status={p.status} /><span className="text-xs text-ink/50">{stageLabel(p.stage)}</span></div>
                  <ProgressBar value={progress} className="mt-5" />
                  <div className="mt-2 flex justify-between text-xs text-ink/50">
                    <span>{progress}% complete</span>
                    {p.target_date && <span className="inline-flex items-center gap-1"><CalendarClock className="size-3.5" />{formatDay(p.target_date)}</span>}
                  </div>
                </Link>
              </li>
            );
          })}
        </ul>
      )}
    </div>
  );
}
