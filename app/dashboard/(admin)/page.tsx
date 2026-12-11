import Link from "next/link";
import { ArrowRight, FolderKanban, PenLine } from "lucide-react";
import { requireAdmin } from "@/lib/admin";
import { formatDate, type Post } from "@/lib/content";
import { serialize } from "@/lib/db";
import { PageHeader, StatusPill } from "@/components/admin/PageHeader";

export default async function DashboardOverview() {
  const { sql, name } = await requireAdmin();

  const [projectRows, postData] = await Promise.all([
    sql`select id, published from projects`,
    sql`select id, title, published, published_at, updated_at from posts order by updated_at desc`,
  ]);
  const postRows = serialize<Pick<Post, "id" | "title" | "published" | "published_at" | "updated_at">>(postData);

  const stats = [
    { label: "Projects", value: projectRows.length, sub: `${projectRows.filter((p) => !p.published).length} hidden`, href: "/dashboard/projects", icon: FolderKanban },
    { label: "Blog posts", value: postRows.filter((p) => p.published).length, sub: `${postRows.filter((p) => !p.published).length} drafts`, href: "/dashboard/posts", icon: PenLine },
  ];

  return (
    <>
      <PageHeader title={`Welcome back${name ? `, ${name.split(" ")[0]}` : ""}`} subtitle="Manage the projects and articles on your portfolio." />

      <div className="grid gap-4 sm:grid-cols-2">
        {stats.map(({ label, value, sub, href, icon: Icon }) => (
          <Link key={label} href={href} className="group rounded-3xl bg-white p-6 shadow-sm ring-1 ring-black/5 transition hover:-translate-y-0.5">
            <div className="flex items-center justify-between">
              <span className="grid size-10 place-items-center rounded-2xl bg-lime text-ink"><Icon className="size-5" /></span>
              <ArrowRight className="size-4 text-ink/30 transition group-hover:translate-x-0.5 group-hover:text-ink" />
            </div>
            <p className="mt-6 text-4xl tracking-tight">{value}</p>
            <p className="text-sm text-ink/55">{label} · {sub}</p>
          </Link>
        ))}
      </div>

      <div className="mt-6 grid gap-4 sm:grid-cols-2">
        <Link href="/dashboard/posts/new" className="rounded-3xl bg-ink p-6 text-white transition hover:-translate-y-0.5">
          <p className="font-serif text-3xl italic">Write a new post</p>
          <p className="mt-2 text-sm text-white/60">Share what you&apos;re learning in engineering and research.</p>
        </Link>
        <Link href="/dashboard/projects/new" className="rounded-3xl bg-white p-6 shadow-sm ring-1 ring-black/5 transition hover:-translate-y-0.5">
          <p className="font-serif text-3xl italic">Add a project</p>
          <p className="mt-2 text-sm text-ink/55">Add a case study with screenshots, your role and the tech stack.</p>
        </Link>
      </div>

      {postRows.length > 0 && (
        <section className="mt-10">
          <h2 className="mb-3 text-lg">Recent posts</h2>
          <ul className="divide-y divide-black/5 rounded-3xl bg-white shadow-sm ring-1 ring-black/5">
            {postRows.slice(0, 5).map((p) => (
              <li key={p.id}>
                <Link href={`/dashboard/posts/${p.id}`} className="flex items-center justify-between gap-4 px-5 py-4 hover:bg-neutral-50">
                  <span className="truncate">{p.title}</span>
                  <span className="flex shrink-0 items-center gap-3 text-xs text-ink/50">
                    {formatDate(p.published_at ?? p.updated_at)} <StatusPill published={p.published} />
                  </span>
                </Link>
              </li>
            ))}
          </ul>
        </section>
      )}
    </>
  );
}
