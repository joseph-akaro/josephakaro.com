"use client";

import { useEffect, useRef, useState, type ReactNode } from "react";
import Link from "next/link";
import { AnimatePresence, motion, MotionConfig, useAnimationControls } from "motion/react";
import {
  ArrowLeft, ArrowRight, ArrowUpRight, Loader2, MessagesSquare, Rocket, Send, Sparkles, Wrench,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogDescription, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
import { submitInquiry, type InquiryInput } from "@/app/inquiry-actions";
import { readLeadSource } from "@/components/LeadSource";
import { form as options } from "@/lib/site";
import { cn } from "@/lib/utils";

/** "Get In Touch" dialog: a 4-step animated inquiry flow that saves to the backoffice. */
export default function Contact({ trigger }: { trigger?: ReactNode }) {
  const [open, setOpen] = useState(false);
  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogTrigger asChild>{trigger ?? <Button variant="outline">Contact</Button>}</DialogTrigger>
      <DialogContent className="gap-0 overflow-hidden rounded-[1.75rem] bg-white p-0 text-ink ring-black/5 sm:max-w-xl">
        {/* Remounts on every open, so a finished inquiry starts fresh next time. */}
        {open && <InquiryFlow onClose={() => setOpen(false)} />}
      </DialogContent>
    </Dialog>
  );
}

// ---------------------------------------------------------------------------

type Data = Omit<InquiryInput, "website" | "elapsed" | "source">;
type FieldError = { message: string; field?: keyof InquiryInput } | null;

const typeCards = [
  { value: "New Project", icon: Rocket, hint: "Build something from scratch" },
  { value: "Existing Project", icon: Wrench, hint: "Improve, fix or extend" },
  { value: "Consultation", icon: MessagesSquare, hint: "Advice on architecture or stack" },
  { value: "Other", icon: Sparkles, hint: "Research, speaking, anything else" },
];

const steps = [
  { title: "What can I help with?", sub: "Pick the one that fits best." },
  { title: "Tell me about it", sub: "A few sentences is perfect — goals, users, what success looks like." },
  { title: "Budget & timeline", sub: "A rough range is fine. It helps me suggest the right package." },
  { title: "Where can I reach you?", sub: "I reply personally within 24–48 hours." },
];

const nextSteps = [
  { title: "I review your brief", text: "I read every inquiry myself and reply within 24–48 hours." },
  { title: "Discovery call", text: "A short call to align on goals, scope, budget and timeline." },
  { title: "Proposal & kickoff", text: "A clear plan with cost and milestones — then we start building." },
];

const input =
  "w-full rounded-2xl border border-black/10 bg-white px-4 py-3 text-sm text-ink outline-none transition placeholder:text-ink/35 focus:border-lime-500 focus:ring-4 focus:ring-lime/40";

function validate(step: number, d: Data): FieldError {
  if (step === 0 && !d.type) return { message: "Pick what you need help with.", field: "type" };
  if (step === 1) {
    if (d.description.trim().length < 20) return { message: "Tell me a little more — at least a sentence or two.", field: "description" };
    if (d.referenceLink && !/^https?:\/\//i.test(d.referenceLink)) return { message: "Links should start with https://", field: "referenceLink" };
  }
  if (step === 3) {
    if (d.name.trim().length < 2) return { message: "What should I call you?", field: "name" };
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(d.email.trim())) return { message: "That email doesn't look right.", field: "email" };
  }
  return null;
}

function stepOf(field?: keyof InquiryInput) {
  if (field === "type") return 0;
  if (field === "description" || field === "referenceLink") return 1;
  if (field === "budget" || field === "timeline") return 2;
  return 3;
}

function InquiryFlow({ onClose }: { onClose: () => void }) {
  const [step, setStep] = useState(0);
  const [dir, setDir] = useState(1);
  const [data, setData] = useState<Data>({ name: "", email: "", phone: "", type: "", description: "", budget: "", timeline: "", referenceLink: "" });
  const [error, setError] = useState<FieldError>(null);
  const [sending, setSending] = useState(false);
  const [done, setDone] = useState<{ reference: string; name: string } | null>(null);
  const honeypot = useRef<HTMLInputElement>(null);
  const openedAt = useRef(0);
  useEffect(() => { openedAt.current = Date.now(); }, []);
  const shake = useAnimationControls();

  const set = <K extends keyof Data>(key: K, value: Data[K]) => {
    setData((d) => ({ ...d, [key]: value }));
    if (error?.field === key) setError(null);
  };

  const fail = (e: FieldError) => {
    setError(e);
    shake.start({ x: [0, -10, 10, -6, 6, 0], transition: { duration: 0.4 } });
  };

  const go = (to: number) => {
    setDir(to > step ? 1 : -1);
    setError(null);
    setStep(to);
  };

  const next = async () => {
    const invalid = validate(step, data);
    if (invalid) return fail(invalid);
    if (step < steps.length - 1) return go(step + 1);

    setSending(true);
    const result = await submitInquiry({ ...data, source: readLeadSource(), website: honeypot.current?.value ?? "", elapsed: Date.now() - openedAt.current });
    setSending(false);
    if (result.ok) {
      setDone({ reference: result.reference, name: result.name });
    } else {
      const target = result.field ? stepOf(result.field) : step;
      if (target !== step) go(target);
      fail({ message: result.error, field: result.field });
    }
  };

  const pickType = (value: string) => {
    set("type", value);
    setDir(1);
    // Brief pause so the selection animation is visible before sliding on.
    setTimeout(() => { setError(null); setStep(1); }, 280);
  };

  return (
    <MotionConfig reducedMotion="user">
      <AnimatePresence mode="wait" initial={false}>
        {done ? (
          <Success key="done" name={done.name} reference={done.reference} onClose={onClose} />
        ) : (
          <motion.form
            key="flow"
            exit={{ opacity: 0, scale: 0.97 }}
            transition={{ duration: 0.2 }}
            onSubmit={(e) => { e.preventDefault(); if (!sending) next(); }}
            className="relative"
            noValidate
          >
            <div className="glow-top pointer-events-none absolute inset-x-0 top-0 h-40" />

            {/* Header + progress */}
            <div className="relative px-6 pt-6 sm:px-8 sm:pt-8">
              <p className="font-serif text-base italic text-ink/55">/ Let&apos;s work together · Step {step + 1} of {steps.length}</p>
              <div className="mt-3 flex gap-1.5" aria-hidden>
                {steps.map((_, i) => (
                  <div key={i} className="h-1.5 flex-1 overflow-hidden rounded-full bg-black/[0.07]">
                    <motion.div
                      className="h-full rounded-full bg-lime-500"
                      initial={false}
                      animate={{ width: i <= step ? "100%" : "0%" }}
                      transition={{ duration: 0.45, ease: [0.22, 1, 0.36, 1] }}
                    />
                  </div>
                ))}
              </div>
              <AnimatePresence mode="wait" initial={false}>
                <motion.div
                  key={step}
                  initial={{ opacity: 0, y: 8 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={{ opacity: 0, y: -8 }}
                  transition={{ duration: 0.2 }}
                >
                  <DialogTitle className="mt-5 text-2xl font-normal tracking-tight text-ink sm:text-3xl">{steps[step].title}</DialogTitle>
                  <DialogDescription className="mt-1 text-sm text-ink/55">{steps[step].sub}</DialogDescription>
                </motion.div>
              </AnimatePresence>
            </div>

            {/* Step body */}
            <motion.div animate={shake} className="relative min-h-[17rem] overflow-hidden px-6 py-6 sm:px-8">
              <AnimatePresence mode="wait" custom={dir} initial={false}>
                <motion.div
                  key={step}
                  custom={dir}
                  variants={{
                    enter: (d: number) => ({ x: d * 48, opacity: 0 }),
                    center: { x: 0, opacity: 1 },
                    exit: (d: number) => ({ x: d * -48, opacity: 0 }),
                  }}
                  initial="enter"
                  animate="center"
                  exit="exit"
                  transition={{ duration: 0.28, ease: [0.22, 1, 0.36, 1] }}
                >
                  {step === 0 && (
                    <div className="grid gap-3 sm:grid-cols-2" role="radiogroup" aria-label="Inquiry type">
                      {typeCards.map(({ value, icon: Icon, hint }, i) => {
                        const active = data.type === value;
                        return (
                          <motion.button
                            key={value}
                            type="button"
                            role="radio"
                            aria-checked={active}
                            onClick={() => pickType(value)}
                            initial={{ opacity: 0, y: 12 }}
                            animate={{ opacity: 1, y: 0, transition: { delay: i * 0.05 } }}
                            whileHover={{ y: -3 }}
                            whileTap={{ scale: 0.97 }}
                            className={cn(
                              "flex items-start gap-3 rounded-2xl border p-4 text-left transition-colors",
                              active ? "border-ink bg-ink text-white" : "border-black/10 bg-white hover:border-black/25",
                            )}
                          >
                            <span className={cn("grid size-10 shrink-0 place-items-center rounded-xl", active ? "bg-lime text-ink" : "bg-neutral-100 text-ink")}>
                              <Icon className="size-5" />
                            </span>
                            <span>
                              <span className="block font-medium">{value}</span>
                              <span className={cn("block text-xs", active ? "text-white/60" : "text-ink/50")}>{hint}</span>
                            </span>
                          </motion.button>
                        );
                      })}
                    </div>
                  )}

                  {step === 1 && (
                    <div className="space-y-4">
                      <div>
                        <textarea
                          autoFocus
                          rows={6}
                          value={data.description}
                          onChange={(e) => set("description", e.target.value)}
                          placeholder={options.description}
                          aria-invalid={error?.field === "description"}
                          className={cn(input, "resize-none", error?.field === "description" && "border-red-300")}
                        />
                        <div className="mt-1.5 flex justify-between text-xs text-ink/45">
                          <span>{data.type}</span>
                          <span className={cn(data.description.trim().length >= 20 && "text-lime-700")}>
                            {data.description.trim().length >= 20 ? "✓ Looks good" : `${data.description.trim().length}/20 characters minimum`}
                          </span>
                        </div>
                      </div>
                      <label className="block text-sm">
                        <span className="text-ink/70">Link to something similar <span className="text-ink/40">(optional)</span></span>
                        <input
                          value={data.referenceLink}
                          onChange={(e) => set("referenceLink", e.target.value)}
                          placeholder="https://"
                          inputMode="url"
                          className={cn(input, "mt-1.5", error?.field === "referenceLink" && "border-red-300")}
                        />
                      </label>
                    </div>
                  )}

                  {step === 2 && (
                    <div className="space-y-6">
                      <ChipGroup label="Budget" value={data.budget} options={options.budget} onChange={(v) => set("budget", v)} />
                      <ChipGroup label="Timeline" value={data.timeline} options={options.timeline} onChange={(v) => set("timeline", v)} />
                    </div>
                  )}

                  {step === 3 && (
                    <div className="grid gap-4 sm:grid-cols-2">
                      <label className="block text-sm">
                        <span className="text-ink/70">Your name</span>
                        <input autoFocus autoComplete="name" value={data.name} onChange={(e) => set("name", e.target.value)} className={cn(input, "mt-1.5", error?.field === "name" && "border-red-300")} />
                      </label>
                      <label className="block text-sm">
                        <span className="text-ink/70">Email</span>
                        <input type="email" autoComplete="email" value={data.email} onChange={(e) => set("email", e.target.value)} placeholder="name@example.com" className={cn(input, "mt-1.5", error?.field === "email" && "border-red-300")} />
                      </label>
                      <label className="block text-sm sm:col-span-2">
                        <span className="text-ink/70">Phone / WhatsApp <span className="text-ink/40">(optional)</span></span>
                        <input type="tel" autoComplete="tel" value={data.phone} onChange={(e) => set("phone", e.target.value)} placeholder={options.phone} className={cn(input, "mt-1.5")} />
                      </label>
                      {/* Honeypot: hidden from people and assistive tech. */}
                      <input ref={honeypot} name="website" tabIndex={-1} autoComplete="off" aria-hidden className="absolute -left-[9999px] size-px opacity-0" />
                      <Summary data={data} onEdit={go} />
                    </div>
                  )}
                </motion.div>
              </AnimatePresence>

              <AnimatePresence>
                {error && (
                  <motion.p
                    role="alert"
                    initial={{ opacity: 0, y: -4 }}
                    animate={{ opacity: 1, y: 0 }}
                    exit={{ opacity: 0 }}
                    className="mt-4 rounded-xl bg-red-50 px-4 py-2.5 text-sm text-red-700"
                  >
                    {error.message}
                  </motion.p>
                )}
              </AnimatePresence>
            </motion.div>

            {/* Footer */}
            <div className="flex items-center justify-between gap-3 border-t border-black/5 bg-neutral-50/80 px-6 py-4 sm:px-8">
              {step > 0 ? (
                <button type="button" onClick={() => go(step - 1)} disabled={sending} className="inline-flex items-center gap-1.5 rounded-full px-3 py-2 text-sm text-ink/60 transition hover:bg-black/5 hover:text-ink">
                  <ArrowLeft className="size-4" /> Back
                </button>
              ) : <span className="text-xs text-ink/40">Takes about a minute</span>}

              {step > 0 && (
                <motion.button
                  type="submit"
                  disabled={sending}
                  whileTap={{ scale: 0.96 }}
                  layout
                  className="inline-flex items-center gap-2 rounded-full bg-ink px-6 py-2.5 text-sm font-medium text-white shadow-[0_6px_20px_-6px_rgb(0_0_0/0.5)] transition-colors hover:bg-black disabled:opacity-80"
                >
                  <motion.span
                    key={sending ? "s" : step === steps.length - 1 ? "f" : "n"}
                    className="inline-flex items-center gap-2"
                    initial={{ opacity: 0, y: 4 }}
                    animate={{ opacity: 1, y: 0 }}
                    transition={{ duration: 0.15 }}
                  >
                    {sending ? <><Loader2 className="size-4 animate-spin" /> Sending…</>
                      : step === steps.length - 1 ? <>Send inquiry <Send className="size-4" /></>
                      : <>Continue <ArrowRight className="size-4" /></>}
                  </motion.span>
                </motion.button>
              )}
            </div>
          </motion.form>
        )}
      </AnimatePresence>
    </MotionConfig>
  );
}

function ChipGroup({ label, value, options, onChange }: { label: string; value: string; options: string[]; onChange: (v: string) => void }) {
  return (
    <fieldset>
      <legend className="text-sm text-ink/70">{label} <span className="text-ink/40">(optional)</span></legend>
      <div className="mt-2 flex flex-wrap gap-2">
        {options.map((o) => {
          const active = value === o;
          return (
            <motion.button
              key={o}
              type="button"
              aria-pressed={active}
              whileTap={{ scale: 0.95 }}
              onClick={() => onChange(active ? "" : o)}
              className={cn(
                "relative rounded-full border px-4 py-2 text-sm transition-colors",
                active ? "border-ink text-white" : "border-black/10 bg-white text-ink/75 hover:border-black/25",
              )}
            >
              {active && <motion.span layoutId={`chip-${label}`} className="absolute inset-0 rounded-full bg-ink" transition={{ type: "spring", stiffness: 500, damping: 35 }} />}
              <span className="relative">{o}</span>
            </motion.button>
          );
        })}
      </div>
    </fieldset>
  );
}

/** Compact recap on the last step, each part tappable to jump back and edit. */
function Summary({ data, onEdit }: { data: Data; onEdit: (step: number) => void }) {
  const items = [
    { label: data.type, step: 0 },
    { label: data.description.trim().slice(0, 40) + (data.description.trim().length > 40 ? "…" : ""), step: 1 },
    { label: [data.budget, data.timeline].filter(Boolean).join(" · ") || "Budget & timeline open", step: 2 },
  ];
  return (
    <div className="sm:col-span-2">
      <p className="text-xs text-ink/45">Your inquiry</p>
      <div className="mt-1.5 flex flex-wrap gap-2">
        {items.map((it) => (
          <button key={it.step} type="button" onClick={() => onEdit(it.step)} className="max-w-full truncate rounded-full bg-neutral-100 px-3 py-1 text-xs text-ink/70 transition hover:bg-lime/60 hover:text-ink">
            {it.label}
          </button>
        ))}
      </div>
    </div>
  );
}

function Success({ name, reference, onClose }: { name: string; reference: string; onClose: () => void }) {
  const first = name.split(" ")[0];
  return (
    <motion.div
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      className="relative overflow-hidden px-6 pb-6 pt-10 text-center sm:px-8"
    >
      <div className="glow-top pointer-events-none absolute inset-x-0 top-0 h-56" />

      {/* Animated check with a burst of lime dots */}
      <div className="relative mx-auto grid size-20 place-items-center">
        {Array.from({ length: 10 }).map((_, i) => {
          const angle = (i / 10) * Math.PI * 2;
          return (
            <motion.span
              key={i}
              className="absolute size-2 rounded-full bg-lime-500"
              initial={{ x: 0, y: 0, scale: 0, opacity: 1 }}
              animate={{ x: Math.cos(angle) * 56, y: Math.sin(angle) * 56, scale: [0, 1.2, 0], opacity: [1, 1, 0] }}
              transition={{ duration: 0.8, delay: 0.25, ease: "easeOut" }}
            />
          );
        })}
        <motion.div
          className="grid size-20 place-items-center rounded-full bg-lime"
          initial={{ scale: 0 }}
          animate={{ scale: 1 }}
          transition={{ type: "spring", stiffness: 260, damping: 16 }}
        >
          <svg viewBox="0 0 24 24" className="size-9 text-ink" fill="none" stroke="currentColor" strokeWidth={2.5} strokeLinecap="round" strokeLinejoin="round" aria-hidden>
            <motion.path d="M5 12.5l4.5 4.5L19 7.5" initial={{ pathLength: 0 }} animate={{ pathLength: 1 }} transition={{ duration: 0.45, delay: 0.2, ease: "easeOut" }} />
          </svg>
        </motion.div>
      </div>

      <motion.div initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.35 }}>
        <DialogTitle className="mt-6 text-3xl font-normal tracking-tight text-ink">Thank you, {first}!</DialogTitle>
        <DialogDescription className="mt-2 text-sm text-ink/60">
          Your inquiry is in. Reference <span className="rounded-md bg-neutral-100 px-1.5 py-0.5 font-mono text-xs text-ink">{reference}</span>
        </DialogDescription>
      </motion.div>

      <div className="mt-8 text-left">
        <p className="font-serif text-base italic text-ink/55">/ What happens next</p>
        <ol className="relative mt-4 space-y-5 before:absolute before:bottom-3 before:left-[15px] before:top-3 before:w-px before:bg-black/10">
          {nextSteps.map((s, i) => (
            <motion.li
              key={s.title}
              className="relative flex gap-4"
              initial={{ opacity: 0, x: -12 }}
              animate={{ opacity: 1, x: 0 }}
              transition={{ delay: 0.55 + i * 0.15, ease: [0.22, 1, 0.36, 1] }}
            >
              <span className={cn("relative grid size-8 shrink-0 place-items-center rounded-full text-sm", i === 0 ? "bg-ink text-lime" : "bg-white text-ink ring-1 ring-black/10")}>
                {i + 1}
              </span>
              <div>
                <p className="font-medium text-ink">{s.title}</p>
                <p className="text-sm text-ink/55">{s.text}</p>
              </div>
            </motion.li>
          ))}
        </ol>
      </div>

      <motion.div
        className="mt-8 flex flex-col-reverse gap-3 sm:flex-row sm:justify-end"
        initial={{ opacity: 0 }}
        animate={{ opacity: 1 }}
        transition={{ delay: 1.05 }}
      >
        <button type="button" onClick={onClose} className="rounded-full px-5 py-2.5 text-sm text-ink/70 transition hover:bg-black/5 hover:text-ink">
          Done
        </button>
        <Link href="/projects" onClick={onClose} className="inline-flex items-center justify-center gap-2 rounded-full bg-ink px-5 py-2.5 text-sm text-white transition hover:bg-black">
          Explore my work <ArrowUpRight className="size-4" />
        </Link>
      </motion.div>
    </motion.div>
  );
}
