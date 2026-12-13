"use client";

import { startTransition, useActionState, useState } from "react";
import { Star } from "lucide-react";
import { saveReview } from "@/app/dashboard/review-actions";
import { SOURCE_KEYS, sources, type Review } from "@/lib/reviews";
import { cn } from "@/lib/utils";
import { SourceMark } from "@/components/ReviewMarks";
import { Field, FormError, SubmitButton, Toggle, inputClass } from "./ui";

export function ReviewForm({ review }: { review?: Review }) {
  const [state, action, pending] = useActionState(saveReview, undefined);
  const [rating, setRating] = useState(review?.rating ?? 5);
  const [hover, setHover] = useState(0);
  const [source, setSource] = useState(review?.source ?? "google");

  const onSubmit = (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    const data = new FormData(e.currentTarget);
    startTransition(() => action(data));
  };

  return (
    <form onSubmit={onSubmit} className="space-y-6 rounded-3xl bg-white p-6 shadow-sm ring-1 ring-black/5 sm:p-8">
      {review && <input type="hidden" name="id" value={review.id} />}
      <FormError message={state?.error} />

      <fieldset>
        <legend className="text-sm font-medium">Where is it from?</legend>
        <div className="mt-2 grid gap-3 sm:grid-cols-3">
          {SOURCE_KEYS.map((s) => (
            <label
              key={s}
              className={cn(
                "flex cursor-pointer items-center gap-3 rounded-xl border p-3.5 text-sm transition",
                source === s ? "border-lime-500 bg-lime-50 ring-4 ring-lime/30" : "border-black/10 hover:border-black/25",
              )}
            >
              <input type="radio" name="source" value={s} checked={source === s} onChange={() => setSource(s)} className="sr-only" />
              <SourceMark source={s} className="size-5" />
              {s === "direct" ? "Sent to me directly" : sources[s].label}
            </label>
          ))}
        </div>
      </fieldset>

      <div className="grid gap-4 sm:grid-cols-2">
        <Field label="Reviewer"><input name="author" required defaultValue={review?.author ?? ""} placeholder="Jane Doe" className={inputClass} /></Field>
        <Field label="Role or company" hint="optional"><input name="role" defaultValue={review?.role ?? ""} placeholder="Founder, Acme Ltd" className={inputClass} /></Field>
      </div>

      <div>
        <span className="text-sm font-medium">Rating</span>
        <input type="hidden" name="rating" value={rating} />
        <div className="mt-1.5 flex items-center gap-1" onMouseLeave={() => setHover(0)}>
          {[1, 2, 3, 4, 5].map((n) => (
            <button
              key={n}
              type="button"
              onClick={() => setRating(n)}
              onMouseEnter={() => setHover(n)}
              aria-label={`${n} star${n > 1 ? "s" : ""}`}
              aria-pressed={rating === n}
              className="rounded-md p-0.5 transition hover:scale-110"
            >
              <Star className={cn("size-7", n <= (hover || rating) ? "fill-amber-400 text-amber-400" : "fill-neutral-200 text-neutral-200")} />
            </button>
          ))}
          <span className="ml-2 text-sm text-ink/55">{hover || rating} / 5</span>
        </div>
      </div>

      <Field label="Review" hint="paste it exactly as written">
        <textarea name="body" required rows={6} defaultValue={review?.body ?? ""} className={inputClass} />
      </Field>

      <div className="grid gap-4 sm:grid-cols-[1fr_12rem]">
        <Field label="Link to the original" hint={source === "direct" ? "optional" : "lets visitors verify it"}>
          <input name="review_url" type="url" defaultValue={review?.review_url ?? ""} placeholder="https://…" className={inputClass} />
        </Field>
        <Field label="Date"><input name="reviewed_on" type="date" defaultValue={review?.reviewed_on?.slice(0, 10) ?? ""} className={inputClass} /></Field>
      </div>

      <div className="grid gap-3 sm:grid-cols-2">
        <Toggle name="published" label="Show on homepage" defaultChecked={review?.published ?? true} />
        <Toggle name="featured" label="Feature it" hint="Featured reviews are shown first." defaultChecked={review?.featured ?? false} />
      </div>

      <SubmitButton pending={pending}>{review ? "Save review" : "Add review"}</SubmitButton>
    </form>
  );
}
