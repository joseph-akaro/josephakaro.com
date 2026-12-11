"use client";

import { startTransition, useActionState, useRef } from "react";
import Link from "next/link";
import { Loader2, Plus, Send } from "lucide-react";
import { addMilestone, postUpdate, saveClientProject, type ClientFormState } from "@/app/dashboard/client-actions";
import { stages, type ClientProject } from "@/lib/clients";
import { Field, FormError, SubmitButton, Toggle, inputClass } from "./ui";

const dateValue = (v: string | null | undefined) => (v ? v.slice(0, 10) : "");

function Notice({ state }: { state: ClientFormState }) {
  if (!state?.notice) return null;
  return <p className="rounded-xl border border-lime-300 bg-lime-50 px-4 py-2.5 text-sm text-lime-900">{state.notice}</p>;
}

export type ProjectDefaults = Partial<Pick<ClientProject, "client_name" | "client_email" | "title" | "summary" | "inquiry_id">>;

export function ClientProjectForm({ project, defaults }: { project?: ClientProject; defaults?: ProjectDefaults }) {
  const [state, action, pending] = useActionState(saveClientProject, undefined);
  const v = { ...defaults, ...project };

  const onSubmit = (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    const data = new FormData(e.currentTarget);
    startTransition(() => action(data));
  };

  return (
    <form onSubmit={onSubmit} className="space-y-6">
      {project && <input type="hidden" name="id" value={project.id} />}
      {!project && v.inquiry_id && <input type="hidden" name="inquiry_id" value={v.inquiry_id} />}
      <FormError message={state?.error} />

      <div className="grid gap-4 sm:grid-cols-3">
        <Field label="Client name"><input name="client_name" required defaultValue={v.client_name ?? ""} className={inputClass} /></Field>
        <Field label="Client email" hint="they sign in with this">
          <input name="client_email" type="email" required defaultValue={v.client_email ?? ""} className={inputClass} />
        </Field>
        <Field label="Company" hint="optional"><input name="company" defaultValue={project?.company ?? ""} className={inputClass} /></Field>
      </div>

      <Field label="Project title"><input name="title" required defaultValue={v.title ?? ""} placeholder="Clinic booking app" className={inputClass} /></Field>
      <Field label="Summary" hint="what you're building, shown at the top of their page">
        <textarea name="summary" rows={3} defaultValue={v.summary ?? ""} className={`${inputClass} resize-y`} />
      </Field>

      <div className="grid gap-4 sm:grid-cols-4">
        <Field label="Stage">
          <select name="stage" defaultValue={project?.stage ?? "discovery"} className={inputClass}>
            {stages.map((s) => <option key={s.key} value={s.key}>{s.label}</option>)}
          </select>
        </Field>
        <Field label="Status">
          <select name="status" defaultValue={project?.status ?? "active"} className={inputClass}>
            <option value="active">Active</option>
            <option value="paused">Paused</option>
            <option value="completed">Completed</option>
          </select>
        </Field>
        <Field label="Start date"><input name="start_date" type="date" defaultValue={dateValue(project?.start_date)} className={inputClass} /></Field>
        <Field label="Target launch"><input name="target_date" type="date" defaultValue={dateValue(project?.target_date)} className={inputClass} /></Field>
      </div>

      <div className="grid gap-4 sm:grid-cols-2">
        <Field label="Staging / preview URL" hint="optional"><input name="staging_url" type="url" defaultValue={project?.staging_url ?? ""} placeholder="https://" className={inputClass} /></Field>
        <Field label="Live URL" hint="optional"><input name="live_url" type="url" defaultValue={project?.live_url ?? ""} placeholder="https://" className={inputClass} /></Field>
      </div>

      <div className="grid gap-3 sm:grid-cols-2">
        {!project && <Toggle name="starter_milestones" label="Add starter milestones" hint="Kickoff → Designs → Build → Testing → Launch (editable)" defaultChecked />}
        <Toggle
          name="send_invite"
          label={project ? "Email the client a portal link" : "Send the client a welcome email"}
          hint="Invites them to create an account with this email"
          defaultChecked={!project}
        />
      </div>

      <div className="flex items-center gap-3">
        <SubmitButton pending={pending}>{project ? "Save changes" : "Onboard client"}</SubmitButton>
        <Link href="/dashboard/clients" className="text-sm text-ink/60 hover:text-ink">Cancel</Link>
      </div>
    </form>
  );
}

export function AddMilestoneForm({ projectId }: { projectId: string }) {
  const [state, action, pending] = useActionState(addMilestone, undefined);
  const ref = useRef<HTMLFormElement>(null);

  const onSubmit = (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    const data = new FormData(e.currentTarget);
    startTransition(async () => {
      await action(data);
      ref.current?.reset();
    });
  };

  return (
    <form ref={ref} onSubmit={onSubmit} className="space-y-3 rounded-2xl border border-dashed border-black/15 p-4">
      <input type="hidden" name="project_id" value={projectId} />
      <FormError message={state?.error} />
      <div className="grid gap-3 sm:grid-cols-[1fr_10rem]">
        <input name="title" placeholder="New milestone, e.g. Payments integrated" className={inputClass} />
        <input name="due_date" type="date" aria-label="Due date" className={inputClass} />
      </div>
      <input name="description" placeholder="Short description (optional)" className={inputClass} />
      <button type="submit" disabled={pending} className="inline-flex items-center gap-2 rounded-full bg-ink px-4 py-2 text-sm text-white transition hover:bg-black disabled:opacity-60">
        {pending ? <Loader2 className="size-4 animate-spin" /> : <Plus className="size-4" />} Add milestone
      </button>
    </form>
  );
}

export function PostUpdateForm({ projectId, clientEmail }: { projectId: string; clientEmail: string }) {
  const [state, action, pending] = useActionState(postUpdate, undefined);
  const ref = useRef<HTMLFormElement>(null);

  const onSubmit = (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    const data = new FormData(e.currentTarget);
    startTransition(async () => {
      await action(data);
      ref.current?.reset();
    });
  };

  return (
    <form ref={ref} onSubmit={onSubmit} className="space-y-3">
      <input type="hidden" name="project_id" value={projectId} />
      <FormError message={state?.error} />
      <Notice state={state} />
      <textarea
        name="body"
        rows={4}
        placeholder={"What's new? e.g. **Login and booking flow are done.** Next up: SMS reminders.\nMarkdown works: **bold**, - lists, [links](https://…)"}
        className={`${inputClass} resize-y`}
      />
      <div className="flex flex-wrap items-center justify-between gap-3">
        <label className="flex items-center gap-2 text-sm text-ink/70">
          <input type="checkbox" name="notify" defaultChecked className="size-4 accent-lime-600" /> Email this to {clientEmail}
        </label>
        <button type="submit" disabled={pending} className="inline-flex items-center gap-2 rounded-full bg-ink px-5 py-2 text-sm text-white transition hover:bg-black disabled:opacity-60">
          {pending ? <Loader2 className="size-4 animate-spin" /> : <Send className="size-4" />} Post update
        </button>
      </div>
    </form>
  );
}
