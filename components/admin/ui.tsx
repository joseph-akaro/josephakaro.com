"use client";

import { useState } from "react";
import { Loader2, Trash2 } from "lucide-react";
import { Markdown } from "@/lib/markdown";
import { cn } from "@/lib/utils";

export const inputClass =
  "w-full rounded-xl border border-black/10 bg-white px-3.5 py-2.5 text-sm text-ink outline-none transition placeholder:text-ink/35 focus:border-lime-500 focus:ring-4 focus:ring-lime/40";

export function Field({ label, hint, children, className }: { label: string; hint?: string; children: React.ReactNode; className?: string }) {
  return (
    <label className={cn("block", className)}>
      <span className="text-sm font-medium text-ink">{label}</span>
      {hint && <span className="ml-2 text-xs text-ink/45">{hint}</span>}
      <div className="mt-1.5">{children}</div>
    </label>
  );
}

export function Toggle({ name, label, defaultChecked, hint }: { name: string; label: string; defaultChecked?: boolean; hint?: string }) {
  return (
    <label className="flex cursor-pointer items-start gap-3 rounded-xl border border-black/10 bg-white p-3.5">
      <input type="checkbox" name={name} defaultChecked={defaultChecked} className="peer sr-only" />
      <span className="relative mt-0.5 h-5 w-9 shrink-0 rounded-full bg-neutral-200 transition peer-checked:bg-lime-500 after:absolute after:left-0.5 after:top-0.5 after:size-4 after:rounded-full after:bg-white after:shadow after:transition peer-checked:after:translate-x-4" />
      <span>
        <span className="block text-sm font-medium text-ink">{label}</span>
        {hint && <span className="block text-xs text-ink/50">{hint}</span>}
      </span>
    </label>
  );
}

export function SubmitButton({ children, pending }: { children: React.ReactNode; pending: boolean }) {
  return (
    <button
      type="submit"
      disabled={pending}
      className="inline-flex items-center gap-2 rounded-full bg-ink px-6 py-2.5 text-sm font-medium text-white transition hover:bg-black disabled:opacity-60"
    >
      {pending && <Loader2 className="size-4 animate-spin" />}
      {pending ? "Saving…" : children}
    </button>
  );
}

/** Markdown textarea with a Write / Preview switch. */
export function MarkdownEditor({ name, defaultValue, rows = 18, placeholder }: { name: string; defaultValue?: string; rows?: number; placeholder?: string }) {
  const [value, setValue] = useState(defaultValue ?? "");
  const [tab, setTab] = useState<"write" | "preview">("write");

  return (
    <div className="overflow-hidden rounded-xl border border-black/10 bg-white focus-within:border-lime-500 focus-within:ring-4 focus-within:ring-lime/40">
      <div className="flex items-center justify-between border-b border-black/10 bg-neutral-50 px-2 py-1.5">
        <div className="flex gap-1">
          {(["write", "preview"] as const).map((t) => (
            <button
              key={t}
              type="button"
              onClick={() => setTab(t)}
              className={cn("rounded-lg px-3 py-1 text-xs capitalize transition", tab === t ? "bg-white text-ink shadow-sm" : "text-ink/55 hover:text-ink")}
            >
              {t}
            </button>
          ))}
        </div>
        <span className="pr-2 text-[11px] text-ink/40">Markdown: ## heading, **bold**, - list, [link](https://…), ![image](https://…)</span>
      </div>
      <textarea
        name={name}
        value={value}
        onChange={(e) => setValue(e.target.value)}
        rows={rows}
        placeholder={placeholder}
        className={cn("block w-full resize-y px-4 py-3 font-mono text-sm leading-relaxed text-ink outline-none placeholder:text-ink/35", tab === "preview" && "hidden")}
      />
      {tab === "preview" && (
        <div className="min-h-64 px-6 py-5">
          {value.trim() ? <Markdown source={value} /> : <p className="text-sm text-ink/40">Nothing to preview yet.</p>}
        </div>
      )}
    </div>
  );
}

/** Title + slug pair: the slug follows the title until it's edited by hand. */
export function TitleAndSlug({ title, slug, prefix }: { title?: string; slug?: string; prefix: string }) {
  const [t, setT] = useState(title ?? "");
  const [s, setS] = useState(slug ?? "");
  const [touched, setTouched] = useState(Boolean(slug));
  const auto = t.toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-+|-+$/g, "");

  return (
    <div className="grid gap-4 sm:grid-cols-2">
      <Field label="Title">
        <input name="title" required value={t} onChange={(e) => setT(e.target.value)} className={inputClass} />
      </Field>
      <Field label="URL slug" hint={`${prefix}/${touched ? s : auto || "…"}`}>
        <input
          name="slug"
          value={touched ? s : auto}
          onChange={(e) => { setTouched(true); setS(e.target.value); }}
          className={inputClass}
        />
      </Field>
    </div>
  );
}

export function CoverInput({ current }: { current?: string | null }) {
  return (
    <div className="space-y-3">
      {current && (
        // eslint-disable-next-line @next/next/no-img-element -- preview of an uploaded/remote image
        <img src={current} alt="Current cover" className="aspect-[3/2] w-full rounded-xl border border-black/10 object-cover" />
      )}
      <input type="file" name="cover" accept="image/*" className="block w-full text-sm text-ink/70 file:mr-3 file:rounded-full file:border-0 file:bg-ink file:px-4 file:py-2 file:text-sm file:text-white" />
      <input name="cover_url" defaultValue={current ?? ""} placeholder="…or paste an image URL" className={inputClass} />
      {current && (
        <label className="flex items-center gap-2 text-xs text-ink/60">
          <input type="checkbox" name="remove_cover" /> Remove cover
        </label>
      )}
    </div>
  );
}

export function DeleteButton({ action, id, label }: { action: (fd: FormData) => Promise<void>; id: string; label: string }) {
  return (
    <form
      action={action}
      onSubmit={(e) => {
        if (!confirm(`Delete “${label}”? This can't be undone.`)) e.preventDefault();
      }}
    >
      <input type="hidden" name="id" value={id} />
      <button type="submit" className="inline-flex items-center gap-2 rounded-full px-4 py-2 text-sm text-red-600 transition hover:bg-red-50">
        <Trash2 className="size-4" /> Delete
      </button>
    </form>
  );
}

export function FormError({ message }: { message?: string }) {
  if (!message) return null;
  return <p role="alert" className="rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700">{message}</p>;
}
