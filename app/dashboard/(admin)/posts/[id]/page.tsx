import { notFound } from "next/navigation";
import { requireAdmin } from "@/lib/admin";
import type { Post } from "@/lib/content";
import { serialize } from "@/lib/db";
import { deletePost } from "@/app/dashboard/actions";
import PostForm from "@/components/admin/PostForm";
import { PageHeader } from "@/components/admin/PageHeader";
import { DeleteButton } from "@/components/admin/ui";

export default async function EditPost({ params }: { params: Promise<{ id: string }> }) {
  const { sql } = await requireAdmin();
  const { id } = await params;
  // Ignore malformed ids instead of letting Postgres throw on the uuid cast.
  if (!/^[0-9a-f-]{36}$/i.test(id)) notFound();
  const [post] = serialize<Post>(await sql`select * from posts where id = ${id} limit 1`);
  if (!post) notFound();

  return (
    <>
      <div className="flex flex-wrap items-start justify-between gap-4">
        <PageHeader title={`Edit “${post.title}”`} />
        <DeleteButton action={deletePost} id={post.id} label={post.title} />
      </div>
      <PostForm post={post} />
    </>
  );
}
