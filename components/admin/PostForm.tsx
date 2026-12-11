"use client";

import { startTransition, useActionState } from "react";
import Link from "next/link";
import { savePost } from "@/app/dashboard/actions";
import type { Post } from "@/lib/content";
import { CoverInput, Field, FormError, MarkdownEditor, SubmitButton, TitleAndSlug, Toggle, inputClass } from "./ui";

export default function PostForm({ post }: { post?: Post }) {
  const [state, action, pending] = useActionState(savePost, undefined);

  // Submit manually so React doesn't reset the fields when validation fails.
  const onSubmit = (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    const data = new FormData(e.currentTarget);
    startTransition(() => action(data));
  };

  return (
    <form onSubmit={onSubmit} className="grid gap-8 lg:grid-cols-[1fr_20rem]">
      {post && <input type="hidden" name="id" value={post.id} />}

      <div className="space-y-6">
        <FormError message={state?.error} />
        <TitleAndSlug title={post?.title} slug={post?.slug} prefix="/blog" />
        <Field label="Excerpt" hint="A sentence or two, shown in the blog list">
          <textarea name="excerpt" rows={2} defaultValue={post?.excerpt} className={inputClass} />
        </Field>
        <Field label="Article">
          <MarkdownEditor
            name="content"
            rows={24}
            defaultValue={post?.content}
            placeholder={"Start with a hook…\n\n## A section heading\n\nYour thoughts here. Use **bold**, *italic*, `code` and [links](https://…).\n\n> A memorable quote\n\n```\ncode block\n```"}
          />
        </Field>
      </div>

      <aside className="space-y-4 lg:sticky lg:top-6 lg:h-fit">
        <div className="space-y-3 rounded-2xl bg-white p-4 shadow-sm ring-1 ring-black/5">
          <Toggle name="published" label="Published" hint="Off = saved as a draft" defaultChecked={post?.published ?? false} />
          <Field label="Publish date" hint="optional">
            <input name="published_at" type="date" defaultValue={post?.published_at?.slice(0, 10) ?? ""} className={inputClass} />
          </Field>
          <Field label="Tags" hint="comma-separated">
            <input name="tags" defaultValue={post?.tags.join(", ")} placeholder="Backend, Research" className={inputClass} />
          </Field>
        </div>
        <div className="rounded-2xl bg-white p-4 shadow-sm ring-1 ring-black/5">
          <Field label="Cover image" hint="optional">
            <CoverInput current={post?.cover_url} />
          </Field>
        </div>
        <div className="flex items-center justify-between">
          <Link href="/dashboard/posts" className="text-sm text-ink/60 hover:text-ink">Cancel</Link>
          <SubmitButton pending={pending}>{post ? "Save changes" : "Save post"}</SubmitButton>
        </div>
      </aside>
    </form>
  );
}
