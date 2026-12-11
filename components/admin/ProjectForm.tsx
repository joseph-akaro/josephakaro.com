"use client";

import { startTransition, useActionState } from "react";
import Link from "next/link";
import { saveProject } from "@/app/dashboard/actions";
import type { Project } from "@/lib/content";
import { CoverInput, Field, FormError, MarkdownEditor, SubmitButton, TitleAndSlug, Toggle, inputClass } from "./ui";

export default function ProjectForm({ project }: { project?: Project }) {
  const [state, action, pending] = useActionState(saveProject, undefined);

  // Submit manually so React doesn't reset the fields when validation fails.
  const onSubmit = (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    const data = new FormData(e.currentTarget);
    startTransition(() => action(data));
  };

  return (
    <form onSubmit={onSubmit} className="grid gap-8 lg:grid-cols-[1fr_20rem]">
      {project && <input type="hidden" name="id" value={project.id} />}

      <div className="space-y-6">
        <FormError message={state?.error} />
        <TitleAndSlug title={project?.title} slug={project?.slug} prefix="/projects" />
        <Field label="Summary" hint="One line, shown on cards">
          <input name="summary" defaultValue={project?.summary} className={inputClass} />
        </Field>
        <Field label="Write-up" hint="The story: problem, what you built, results">
          <MarkdownEditor
            name="content"
            defaultValue={project?.content}
            placeholder={"## The challenge\n\nWhat problem did this solve?\n\n## What I built\n\n- Feature one\n- Feature two\n\n## Results"}
          />
        </Field>
        <div className="grid gap-4 sm:grid-cols-3">
          <Field label="Your role"><input name="role" defaultValue={project?.role ?? ""} placeholder="Backend Developer" className={inputClass} /></Field>
          <Field label="Organisation"><input name="organization" defaultValue={project?.organization ?? ""} className={inputClass} /></Field>
          <Field label="Timeline"><input name="period" defaultValue={project?.period ?? ""} placeholder="2023 → Now" className={inputClass} /></Field>
        </div>
        <div className="grid gap-4 sm:grid-cols-2">
          <Field label="Tech stack" hint="comma-separated">
            <input name="stack" defaultValue={project?.stack.join(", ")} placeholder="Node.js, PostgreSQL, AWS" className={inputClass} />
          </Field>
          <Field label="Tags" hint="comma-separated">
            <input name="tags" defaultValue={project?.tags.join(", ")} placeholder="Web App, Backend" className={inputClass} />
          </Field>
          <Field label="Live URL"><input name="live_url" type="url" defaultValue={project?.live_url ?? ""} placeholder="https://" className={inputClass} /></Field>
          <Field label="Repository URL"><input name="repo_url" type="url" defaultValue={project?.repo_url ?? ""} placeholder="https://github.com/…" className={inputClass} /></Field>
        </div>
      </div>

      <aside className="space-y-4 lg:sticky lg:top-6 lg:h-fit">
        <div className="space-y-3 rounded-2xl bg-white p-4 shadow-sm ring-1 ring-black/5">
          <Toggle name="published" label="Published" hint="Visible on the public site" defaultChecked={project?.published ?? true} />
          <Toggle name="featured" label="Featured" hint="Shown in Selected Works on the homepage" defaultChecked={project?.featured ?? true} />
          <Field label="Order" hint="lower shows first">
            <input name="sort_order" type="number" defaultValue={project?.sort_order ?? 0} className={inputClass} />
          </Field>
        </div>
        <div className="rounded-2xl bg-white p-4 shadow-sm ring-1 ring-black/5">
          <Field label="Cover image" hint="16:9 or 3:2 screenshot">
            <CoverInput current={project?.cover_url} />
          </Field>
        </div>
        <div className="flex items-center justify-between">
          <Link href="/dashboard/projects" className="text-sm text-ink/60 hover:text-ink">Cancel</Link>
          <SubmitButton pending={pending}>{project ? "Save changes" : "Create project"}</SubmitButton>
        </div>
      </aside>
    </form>
  );
}
