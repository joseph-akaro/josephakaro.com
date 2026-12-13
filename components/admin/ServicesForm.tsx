"use client";

import { startTransition, useActionState, useState } from "react";
import { ArrowDown, ArrowUp, Check, ExternalLink, Plus, X } from "lucide-react";
import { saveServices } from "@/app/dashboard/services-actions";
import type { Audience, Faq, Package, Services } from "@/lib/services";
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

function Controls({ i, n, label, onMove, onRemove }: { i: number; n: number; label: string; onMove: (to: number) => void; onRemove: () => void }) {
  const btn = "grid size-8 place-items-center rounded-full text-ink/40 transition hover:bg-neutral-100 hover:text-ink disabled:opacity-30 disabled:hover:bg-transparent";
  return (
    <div className="flex shrink-0 items-center">
      <button type="button" aria-label={`Move ${label} up`} disabled={i === 0} onClick={() => onMove(i - 1)} className={btn}><ArrowUp className="size-4" /></button>
      <button type="button" aria-label={`Move ${label} down`} disabled={i === n - 1} onClick={() => onMove(i + 1)} className={btn}><ArrowDown className="size-4" /></button>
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

const addBtn = "inline-flex items-center gap-2 rounded-full border border-dashed border-black/20 px-4 py-2 text-sm text-ink/70 hover:border-black/40 hover:text-ink";

export default function ServicesForm({ services }: { services: Services }) {
  const [state, action, pending] = useActionState(saveServices, undefined);
  const [s, setS] = useState(services);

  const set = <K extends keyof Services>(key: K, value: Services[K]) => setS((x) => ({ ...x, [key]: value }));
  const setPkg = (i: number, patch: Partial<Package>) => set("packages", s.packages.map((p, j) => (j === i ? { ...p, ...patch } : p)));
  const setAud = (i: number, patch: Partial<Audience>) => set("audiences", s.audiences.map((a, j) => (j === i ? { ...a, ...patch } : a)));
  const setFaq = (i: number, patch: Partial<Faq>) => set("faqs", s.faqs.map((f, j) => (j === i ? { ...f, ...patch } : f)));

  const onSubmit = (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    const data = new FormData();
    data.set("data", JSON.stringify(s));
    startTransition(() => action(data));
  };

  return (
    <form onSubmit={onSubmit} className="space-y-6 pb-24">
      <FormError message={state?.error} />

      <Section title="Page intro">
        <Field label="Headline"><input value={s.headline} onChange={(e) => set("headline", e.target.value)} className={inputClass} /></Field>
        <Field label="Intro"><textarea rows={3} value={s.intro} onChange={(e) => set("intro", e.target.value)} className={textarea} /></Field>
      </Section>

      <Section title="Who you work with" hint="Shown as cards under the intro.">
        {s.audiences.map((a, i) => (
          <div key={i} className="flex items-start gap-3">
            <div className="grid flex-1 gap-3 sm:grid-cols-[14rem_1fr]">
              <input value={a.title} onChange={(e) => setAud(i, { title: e.target.value })} placeholder="e.g. NGOs & research programmes" className={inputClass} />
              <textarea rows={2} value={a.detail} onChange={(e) => setAud(i, { detail: e.target.value })} placeholder="What you do for them" className={textarea} />
            </div>
            <Controls i={i} n={s.audiences.length} label={a.title || "audience"} onMove={(to) => set("audiences", move(s.audiences, i, to))} onRemove={() => set("audiences", s.audiences.filter((_, j) => j !== i))} />
          </div>
        ))}
        {s.audiences.length < 6 && (
          <button type="button" onClick={() => set("audiences", [...s.audiences, { title: "", detail: "" }])} className={addBtn}><Plus className="size-4" /> Add audience</button>
        )}
      </Section>

      <Section title="Packages" hint="Up to four. Leave the price empty to show “Fixed price, quoted after a free call”.">
        {s.packages.map((p, i) => (
          <div key={i} className={cn("space-y-3 rounded-2xl border p-4", p.highlight ? "border-lime-400 bg-lime-50/40" : "border-black/10")}>
            <div className="flex items-start gap-3">
              <div className="grid flex-1 gap-3 sm:grid-cols-3">
                <input value={p.name} onChange={(e) => setPkg(i, { name: e.target.value })} placeholder="Package name" className={inputClass} />
                <input value={p.price} onChange={(e) => setPkg(i, { price: e.target.value })} placeholder="Price, e.g. From $1,500" className={inputClass} />
                <input value={p.duration} onChange={(e) => setPkg(i, { duration: e.target.value })} placeholder="Duration, e.g. 1–2 weeks" className={inputClass} />
              </div>
              <Controls i={i} n={s.packages.length} label={p.name || "package"} onMove={(to) => set("packages", move(s.packages, i, to))} onRemove={() => set("packages", s.packages.filter((_, j) => j !== i))} />
            </div>
            <input value={p.tagline} onChange={(e) => setPkg(i, { tagline: e.target.value })} placeholder="One-line promise" className={inputClass} />
            <Field label="What's included" hint="one per line">
              <textarea
                rows={5}
                defaultValue={p.includes.join("\n")}
                onBlur={(e) => setPkg(i, { includes: e.target.value.split("\n").map((x) => x.trim()).filter(Boolean) })}
                className={textarea}
              />
            </Field>
            <div className="flex flex-wrap items-center gap-4">
              <input value={p.cta} onChange={(e) => setPkg(i, { cta: e.target.value })} placeholder="Button text" className={cn(inputClass, "sm:w-56")} />
              <label className="flex cursor-pointer items-center gap-2 text-sm">
                <input type="checkbox" checked={p.highlight} onChange={(e) => setPkg(i, { highlight: e.target.checked })} className="size-4 accent-lime-600" />
                Highlight this package
              </label>
            </div>
          </div>
        ))}
        <div className="flex flex-wrap items-center justify-between gap-3">
          {s.packages.length < 4 ? (
            <button
              type="button"
              onClick={() => set("packages", [...s.packages, { name: "", tagline: "", price: "", duration: "", includes: [], highlight: false, cta: "Get in touch" }])}
              className={addBtn}
            >
              <Plus className="size-4" /> Add package
            </button>
          ) : <span />}
          <label className="flex items-center gap-2 text-sm text-ink/60">
            Highlight label
            <input value={s.highlightLabel} onChange={(e) => set("highlightLabel", e.target.value)} placeholder="Core service" className={cn(inputClass, "w-40")} />
          </label>
        </div>
      </Section>

      <Section title="Questions" hint="Answer what stops buyers from getting in touch.">
        {s.faqs.map((f, i) => (
          <div key={i} className="flex items-start gap-3">
            <div className="grid flex-1 gap-2">
              <input value={f.q} onChange={(e) => setFaq(i, { q: e.target.value })} placeholder="Question" className={inputClass} />
              <textarea rows={2} value={f.a} onChange={(e) => setFaq(i, { a: e.target.value })} placeholder="Answer" className={textarea} />
            </div>
            <Controls i={i} n={s.faqs.length} label={f.q || "question"} onMove={(to) => set("faqs", move(s.faqs, i, to))} onRemove={() => set("faqs", s.faqs.filter((_, j) => j !== i))} />
          </div>
        ))}
        <button type="button" onClick={() => set("faqs", [...s.faqs, { q: "", a: "" }])} className={addBtn}><Plus className="size-4" /> Add question</button>
      </Section>

      <div className="fixed inset-x-0 bottom-0 z-20 border-t border-black/5 bg-white/90 backdrop-blur md:left-60">
        <div className="mx-auto flex max-w-5xl items-center justify-between gap-4 px-5 py-3 sm:px-8">
          <p className="flex items-center gap-3 text-xs text-ink/50">
            {state?.saved && (
              <span key={state.saved} className="saved-flash inline-flex items-center gap-1.5 text-lime-700"><Check className="size-4" /> Saved — the Services page is updated.</span>
            )}
            <a href="/services" target="_blank" className="inline-flex items-center gap-1 hover:text-ink"><ExternalLink className="size-3.5" /> View page</a>
          </p>
          <SubmitButton pending={pending}>Save services</SubmitButton>
        </div>
      </div>
    </form>
  );
}
