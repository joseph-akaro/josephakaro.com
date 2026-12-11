import Link from "next/link";
import { CalendarClock } from "lucide-react";
import { requireAdmin } from "@/lib/admin";
import { serialize } from "@/lib/db";
import { formatDay, progressOf, stageLabel, type ClientProject, type Milestone } from "@/lib/clients";
import { Notice, PageHeader } from "@/components/admin/PageHeader";
import { ProgressBar, StatusBadge } from "@/components/portal/Progress";

export default async function AdminClients({ searchParams }: { searchParams: Promise<Record<string, string | string[] | undefined>> }) {
  const { sql } = await requireAdmin();
  const [projects, milestones] = await Promise.all([
    sql`select * from client_projects order by (status = 'completed'), updated_at desc`.then((r) => serialize<ClientProject>(r)),
    sql`select project_id, status from milestones`.then((r) => r as Pick<Milestone, "project_id" | "status">[]),
  ]);

  return (
    <>
      <PageHeader
        title="Clients"
        subtitle="Onboarded projects. Clients sign in at /portal with their email to follow along."
        action={{ href: "/dashboard/clients/new", label: "Onboard client" }}
      />
      <Notice params={await searchParams} />

      {projects.length === 0 ? (
        <div className="rounded-3xl bg-white p-10 text-center ring-1 ring-black/5">
          <p className="font-serif text-2xl italic">No clients yet</p>
          <p className="mx-auto mt-2 max-w-sm text-sm text-ink/55">Onboard a client from an inquiry, or start one from scratch.</p>
          <Link href="/dashboard/clients/new" className="mt-4 inline-block rounded-full bg-ink px-5 py-2.5 text-sm text-white">Onboard a client</Link>
        </div>
      ) : (
        <ul className="grid gap-4 md:grid-cols-2">
          {projects.map((p) => {
            const ms = milestones.filter((m) => m.project_id === p.id);
            const progress = progressOf(p.stage, ms, p.status);
            const done = ms.filter((m) => m.status === "done").length;
            return (
              <li key={p.id}>
                <Link href={`/dashboard/clients/${p.id}`} className="block rounded-3xl bg-white p-6 shadow-sm ring-1 ring-black/5 transition hover:-translate-y-0.5">
                  <div className="flex items-start justify-between gap-3">
                    <div className="min-w-0">
                      <p className="truncate text-lg font-medium">{p.title}</p>
                      <p className="truncate text-sm text-ink/55">{p.client_name}{p.company ? ` · ${p.company}` : ""}</p>
                    </div>
                    <StatusBadge status={p.status} />
                  </div>
                  <div className="mt-5 flex items-center justify-between text-sm">
                    <span className="rounded-full bg-neutral-100 px-2.5 py-0.5 text-xs text-ink/70">{stageLabel(p.stage)}</span>
                    <span className="font-medium">{progress}%</span>
                  </div>
                  <ProgressBar value={progress} className="mt-2" />
                  <div className="mt-3 flex justify-between text-xs text-ink/45">
                    <span>{ms.length ? `${done}/${ms.length} milestones` : "No milestones yet"}</span>
                    {p.target_date && <span className="inline-flex items-center gap-1"><CalendarClock className="size-3.5" />{formatDay(p.target_date)}</span>}
                  </div>
                </Link>
              </li>
            );
          })}
        </ul>
      )}
    </>
  );
}
