import Link from "next/link";
import { ExternalLink, Star } from "lucide-react";
import { requireAdmin } from "@/lib/admin";
import { serialize } from "@/lib/db";
import { formatDate, type Project } from "@/lib/content";
import { Notice, PageHeader, StatusPill } from "@/components/admin/PageHeader";

export default async function AdminProjects({ searchParams }: { searchParams: Promise<Record<string, string | string[] | undefined>> }) {
  const { sql } = await requireAdmin();
  const projects = serialize<Project>(await sql`select * from projects order by sort_order, created_at desc`);

  return (
    <>
      <PageHeader title="Projects" subtitle="Featured projects appear in Selected Works on the homepage." action={{ href: "/dashboard/projects/new", label: "New project" }} />
      <Notice params={await searchParams} />

      {projects.length === 0 ? (
        <p className="rounded-3xl bg-white p-10 text-center text-ink/55 ring-1 ring-black/5">No projects yet.</p>
      ) : (
        <ul className="divide-y divide-black/5 overflow-hidden rounded-3xl bg-white shadow-sm ring-1 ring-black/5">
          {projects.map((p) => (
            <li key={p.id} className="flex flex-wrap items-center gap-4 px-5 py-4 hover:bg-neutral-50">
              <Link href={`/dashboard/projects/${p.id}`} className="min-w-0 flex-1">
                <p className="flex items-center gap-2 font-medium">
                  {p.title}
                  {p.featured && <Star className="size-3.5 fill-lime-500 text-lime-500" aria-label="Featured" />}
                </p>
                <p className="truncate text-sm text-ink/50">{p.summary || "No summary"}</p>
              </Link>
              <span className="text-xs text-ink/45">Updated {formatDate(p.updated_at)}</span>
              <StatusPill published={p.published} />
              {p.published && (
                <Link href={`/projects/${p.slug}`} target="_blank" className="text-ink/40 hover:text-ink" aria-label={`View ${p.title}`}>
                  <ExternalLink className="size-4" />
                </Link>
              )}
            </li>
          ))}
        </ul>
      )}
    </>
  );
}
