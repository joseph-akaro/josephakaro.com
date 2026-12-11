import Link from "next/link";
import { ExternalLink } from "lucide-react";
import { requireAdmin } from "@/lib/admin";
import { serialize } from "@/lib/db";
import { formatDate, readingTime, type Post } from "@/lib/content";
import { Notice, PageHeader, StatusPill } from "@/components/admin/PageHeader";

export default async function AdminPosts({ searchParams }: { searchParams: Promise<Record<string, string | string[] | undefined>> }) {
  const { sql } = await requireAdmin();
  const posts = serialize<Post>(await sql`select * from posts order by updated_at desc`);

  return (
    <>
      <PageHeader title="Blog posts" subtitle="Drafts stay private until you switch on Published." action={{ href: "/dashboard/posts/new", label: "New post" }} />
      <Notice params={await searchParams} />

      {posts.length === 0 ? (
        <div className="rounded-3xl bg-white p-10 text-center ring-1 ring-black/5">
          <p className="font-serif text-2xl italic">No posts yet</p>
          <Link href="/dashboard/posts/new" className="mt-4 inline-block rounded-full bg-ink px-5 py-2.5 text-sm text-white">Write your first post</Link>
        </div>
      ) : (
        <ul className="divide-y divide-black/5 overflow-hidden rounded-3xl bg-white shadow-sm ring-1 ring-black/5">
          {posts.map((p) => (
            <li key={p.id} className="flex flex-wrap items-center gap-4 px-5 py-4 hover:bg-neutral-50">
              <Link href={`/dashboard/posts/${p.id}`} className="min-w-0 flex-1">
                <p className="font-medium">{p.title}</p>
                <p className="truncate text-sm text-ink/50">{p.excerpt || "No excerpt"}</p>
              </Link>
              <span className="text-xs text-ink/45">
                {p.published ? formatDate(p.published_at) : `Edited ${formatDate(p.updated_at)}`} · {readingTime(p.content)} min
              </span>
              <StatusPill published={p.published} />
              {p.published && (
                <Link href={`/blog/${p.slug}`} target="_blank" className="text-ink/40 hover:text-ink" aria-label={`View ${p.title}`}>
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
