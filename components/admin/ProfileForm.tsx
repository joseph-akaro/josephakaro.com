"use client";

import { startTransition, useActionState, useEffect, useRef, useState } from "react";
import { ArrowDown, ArrowUp, Check, ExternalLink, Plus, X } from "lucide-react";
import { saveProfile } from "@/app/dashboard/profile-actions";
import type { FocusArea, Profile, Role } from "@/lib/profile";
import { cn } from "@/lib/utils";
import { Field, FormError, SubmitButton, inputClass } from "./ui";

const textarea = `${inputClass} resize-y leading-relaxed`;

function Section({ title, hint, children }: { title: string; hint?: string; children: React.ReactNode }) {
  return (
    <section className="rounded-3xl bg-white p-6 shadow-sm ring-1 ring-black/5 sm:p-8">
      <h2 className="text-xl tracking-tight">{title}</h2>
      {hint && <p className="mt-1 text-sm text-ink/50">{hint}</p>}
      <div className="mt-6 space-y-4">{children}</div>
    </section>
  );
}

/** Small up/down/remove controls for list items. */
function ItemControls({ index, length, onMove, onRemove, label }: { index: number; length: number; onMove: (to: number) => void; onRemove: () => void; label: string }) {
  const btn = "grid size-8 place-items-center rounded-full text-ink/40 transition hover:bg-neutral-100 hover:text-ink disabled:opacity-30 disabled:hover:bg-transparent";
  return (
    <div className="flex shrink-0 items-center">
      <button type="button" aria-label={`Move ${label} up`} disabled={index === 0} onClick={() => onMove(index - 1)} className={btn}><ArrowUp className="size-4" /></button>
      <button type="button" aria-label={`Move ${label} down`} disabled={index === length - 1} onClick={() => onMove(index + 1)} className={btn}><ArrowDown className="size-4" /></button>
      <button type="button" aria-label={`Remove ${label}`} onClick={onRemove} className={cn(btn, "hover:bg-red-50 hover:text-red-600")}><X className="size-4" /></button>
    </div>
  );
}

function move<T>(list: T[], from: number, to: number) {
  const next = [...list];
  const [item] = next.splice(from, 1);
  next.splice(to, 0, item);
  return next;
}

const emptyRole: Role = { role: "", org: "", since: "", text: "", tags: [], built: [] };

export default function ProfileForm({ profile, updatedAt }: { profile: Profile; updatedAt: string | null }) {
  const [state, action, pending] = useActionState(saveProfile, undefined);
  const [p, setP] = useState(profile);
  const [preview, setPreview] = useState<string | null>(null);
  const fileRef = useRef<HTMLInputElement>(null);
  // After a save, clear the chosen file so it isn't uploaded again.
  useEffect(() => {
    if (state?.saved && fileRef.current) fileRef.current.value = "";
  }, [state?.saved]);

  const set = <K extends keyof Profile>(key: K, value: Profile[K]) => setP((x) => ({ ...x, [key]: value }));
  const setRole = (i: number, patch: Partial<Role>) => set("roles", p.roles.map((r, j) => (j === i ? { ...r, ...patch } : r)));
  const setFocus = (i: number, patch: Partial<FocusArea>) => set("focus", p.focus.map((f, j) => (j === i ? { ...f, ...patch } : f)));

  const onSubmit = (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    const data = new FormData();
    data.set("data", JSON.stringify(p));
    const file = fileRef.current?.files?.[0];
    if (file) data.set("photo", file);
    startTransition(() => action(data));
  };

  const text = (key: keyof Profile, label: string, opts: { hint?: string; placeholder?: string } = {}) => (
    <Field label={label} hint={opts.hint}>
      <input value={p[key] as string} onChange={(e) => set(key, e.target.value as never)} placeholder={opts.placeholder} className={inputClass} />
    </Field>
  );

  return (
    <form onSubmit={onSubmit} className="space-y-6 pb-24">
      <FormError message={state?.error} />

      <Section title="Basics" hint="Your name and how you introduce yourself at the top of the homepage.">
        <div className="grid gap-4 sm:grid-cols-3">
          {text("name", "Full name")}
          {text("greeting", "Greeting", { hint: "big headline" })}
          {text("title", "Title", { hint: "italic line below" })}
        </div>
        {text("badge", "Badge", { hint: "small pill above your name, optional" })}
        <Field label="Pitch" hint="short paragraph beside the Get In Touch button">
          <textarea rows={3} value={p.tagline} onChange={(e) => set("tagline", e.target.value)} className={textarea} />
        </Field>
      </Section>

      <Section title="Photo">
        <div className="flex flex-col gap-5 sm:flex-row sm:items-center">
          {/* eslint-disable-next-line @next/next/no-img-element -- local preview of an upload or remote URL */}
          <img src={preview ?? p.photoUrl} alt="Profile photo" className="size-28 shrink-0 rounded-2xl bg-neutral-100 object-cover object-top grayscale" />
          <div className="flex-1 space-y-3">
            <input
              ref={fileRef}
              type="file"
              accept="image/*"
              onChange={(e) => {
                const f = e.target.files?.[0];
                setPreview(f ? URL.createObjectURL(f) : null);
              }}
              className="block w-full text-sm text-ink/70 file:mr-3 file:rounded-full file:border-0 file:bg-ink file:px-4 file:py-2 file:text-sm file:text-white"
            />
            <input value={p.photoUrl} onChange={(e) => { setPreview(null); set("photoUrl", e.target.value); }} placeholder="…or paste an image URL" className={inputClass} />
            <p className="text-xs text-ink/45">A portrait with a plain background works best; it&apos;s shown in black &amp; white and fades into the page.</p>
          </div>
        </div>
      </Section>

      <Section title="Availability">
        <label className="flex cursor-pointer items-center gap-3">
          <input type="checkbox" checked={p.available} onChange={(e) => set("available", e.target.checked)} className="peer sr-only" />
          <span className="relative h-5 w-9 shrink-0 rounded-full bg-neutral-200 transition peer-checked:bg-lime-500 after:absolute after:left-0.5 after:top-0.5 after:size-4 after:rounded-full after:bg-white after:shadow after:transition peer-checked:after:translate-x-4" />
          <span className="text-sm">Show the availability badge on the homepage</span>
        </label>
        {p.available && text("availabilityText", "Badge text", { placeholder: "Available for new projects" })}
      </Section>

      <Section title="About" hint="The “Who Am I” section.">
        <Field label="Bio">
          <textarea rows={7} value={p.bio} onChange={(e) => set("bio", e.target.value)} className={textarea} />
        </Field>
        <div className="grid gap-4 sm:grid-cols-2">
          {text("caption", "Caption under your photo", { placeholder: "Software Engineer · Research Coordinator" })}
          {text("location", "Location", { hint: "optional", placeholder: "City, Country" })}
        </div>
      </Section>

      <Section title="Current roles" hint="Shown as cards in “Currently” and as rows in “Who Am I”. The first card is light, the next dark, and so on.">
        <Field label="Section intro" hint="optional">
          <textarea rows={2} value={p.currentlyIntro} onChange={(e) => set("currentlyIntro", e.target.value)} className={textarea} />
        </Field>
        {p.roles.map((r, i) => (
          <div key={i} className="space-y-3 rounded-2xl border border-black/10 p-4">
            <div className="flex items-start gap-3">
              <div className="grid flex-1 gap-3 sm:grid-cols-[1fr_1fr_9rem]">
                <input value={r.role} onChange={(e) => setRole(i, { role: e.target.value })} placeholder="Role, e.g. Backend Developer" className={inputClass} />
                <input value={r.org} onChange={(e) => setRole(i, { org: e.target.value })} placeholder="Organisation" className={inputClass} />
                <input value={r.since} onChange={(e) => setRole(i, { since: e.target.value })} placeholder="2021 → Now" className={inputClass} />
              </div>
              <ItemControls index={i} length={p.roles.length} label={r.role || "role"} onMove={(to) => set("roles", move(p.roles, i, to))} onRemove={() => set("roles", p.roles.filter((_, j) => j !== i))} />
            </div>
            <textarea rows={2} value={r.text} onChange={(e) => setRole(i, { text: e.target.value })} placeholder="What you do in this role" className={textarea} />
            <input
              defaultValue={r.tags.join(", ")}
              onBlur={(e) => setRole(i, { tags: e.target.value.split(",").map((s) => s.trim()).filter(Boolean) })}
              placeholder="Tags, comma-separated: Research, Data"
              className={inputClass}
            />
            <div className="space-y-2 rounded-xl bg-neutral-50 p-3">
              <p className="text-xs text-ink/50">Projects you built in this role (optional)</p>
              {r.built.map((b, k) => (
                <div key={k} className="flex gap-2">
                  <input value={b.name} onChange={(e) => setRole(i, { built: r.built.map((x, m) => (m === k ? { ...x, name: e.target.value } : x)) })} placeholder="Name" className={cn(inputClass, "sm:w-48")} />
                  <input value={b.detail} onChange={(e) => setRole(i, { built: r.built.map((x, m) => (m === k ? { ...x, detail: e.target.value } : x)) })} placeholder="Short description" className={inputClass} />
                  <button type="button" aria-label="Remove project" onClick={() => setRole(i, { built: r.built.filter((_, m) => m !== k) })} className="grid size-10 shrink-0 place-items-center rounded-full text-ink/40 hover:bg-red-50 hover:text-red-600"><X className="size-4" /></button>
                </div>
              ))}
              <button type="button" onClick={() => setRole(i, { built: [...r.built, { name: "", detail: "" }] })} className="inline-flex items-center gap-1.5 text-xs text-ink/60 hover:text-ink">
                <Plus className="size-3.5" /> Add project
              </button>
            </div>
          </div>
        ))}
        <button type="button" onClick={() => set("roles", [...p.roles, { ...emptyRole }])} className="inline-flex items-center gap-2 rounded-full border border-dashed border-black/20 px-4 py-2 text-sm text-ink/70 hover:border-black/40 hover:text-ink">
          <Plus className="size-4" /> Add role
        </button>
      </Section>

      <Section title="Focus areas" hint="Listed under your roles in “Who Am I”.">
        {p.focus.map((f, i) => (
          <div key={i} className="flex items-center gap-3">
            <div className="grid flex-1 gap-3 sm:grid-cols-[14rem_1fr]">
              <input value={f.role} onChange={(e) => setFocus(i, { role: e.target.value })} placeholder="e.g. API Integrations" className={inputClass} />
              <input value={f.detail} onChange={(e) => setFocus(i, { detail: e.target.value })} placeholder="Short description" className={inputClass} />
            </div>
            <ItemControls index={i} length={p.focus.length} label={f.role || "focus area"} onMove={(to) => set("focus", move(p.focus, i, to))} onRemove={() => set("focus", p.focus.filter((_, j) => j !== i))} />
          </div>
        ))}
        <button type="button" onClick={() => set("focus", [...p.focus, { role: "", detail: "" }])} className="inline-flex items-center gap-2 rounded-full border border-dashed border-black/20 px-4 py-2 text-sm text-ink/70 hover:border-black/40 hover:text-ink">
          <Plus className="size-4" /> Add focus area
        </button>
      </Section>

      <Section title="Contact & links" hint="Leave a link empty to hide its icon.">
        <div className="grid gap-4 sm:grid-cols-2">
          {text("email", "Public email")}
          {text("linkedin", "LinkedIn", { placeholder: "https://www.linkedin.com/in/…" })}
          {text("github", "GitHub", { placeholder: "https://github.com/…" })}
          {text("youtube", "YouTube", { placeholder: "https://www.youtube.com/@…" })}
        </div>
      </Section>

      <Section title="Review links" hint="Where clients leave a review. Used by the homepage Reviews section and the “Ask for a review” email.">
        <div className="grid gap-4 sm:grid-cols-2">
          {text("googleReviewUrl", "Google review link", { placeholder: "https://g.page/r/…/review" })}
          {text("trustpilotUrl", "Trustpilot page", { placeholder: "https://www.trustpilot.com/review/josephakaro.com" })}
        </div>
      </Section>

      {/* Sticky save bar */}
      <div className="fixed inset-x-0 bottom-0 z-20 border-t border-black/5 bg-white/90 backdrop-blur md:left-60">
        <div className="mx-auto flex max-w-5xl items-center justify-between gap-4 px-5 py-3 sm:px-8">
          <p className="text-xs text-ink/50">
            {state?.saved ? (
              // Re-keyed on each save so the fade restarts.
              <span key={state.saved} className="saved-flash inline-flex items-center gap-1.5 text-lime-700"><Check className="size-4" /> Saved — the homepage is updated.</span>
            ) : updatedAt ? (
              `Last saved ${new Intl.DateTimeFormat("en", { dateStyle: "medium", timeStyle: "short" }).format(new Date(updatedAt))}`
            ) : (
              "Showing your current homepage content."
            )}
          </p>
          <div className="flex items-center gap-2">
            <a href="/" target="_blank" className="hidden items-center gap-1.5 rounded-full px-4 py-2 text-sm text-ink/60 hover:text-ink sm:inline-flex">
              <ExternalLink className="size-4" /> View homepage
            </a>
            <SubmitButton pending={pending}>Save profile</SubmitButton>
          </div>
        </div>
      </div>
    </form>
  );
}
