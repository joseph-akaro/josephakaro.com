import { ArrowUpRight, PenLine } from "lucide-react";
import { getProfile } from "@/lib/profile";
import { formatReviewDate, getReviews, sources, summarize, type Review, type ReviewSource } from "@/lib/reviews";
import { cn } from "@/lib/utils";
import { SourceMark, Stars } from "./ReviewMarks";
import ShowMore from "./ShowMore";
import { Kicker, SectionTitle } from "./site/Shared";

const INITIAL = 6;

const initials = (name: string) =>
  name
    .split(/\s+/)
    .filter(Boolean)
    .slice(0, 2)
    .map((w) => w[0]!.toUpperCase())
    .join("");

function PlatformCard({ source, reviews, link }: { source: "google" | "trustpilot"; reviews: Review[]; link: string }) {
  const { count, average } = summarize(reviews, source);
  return (
    <div className="flex min-w-0 flex-1 items-center gap-4 rounded-3xl bg-white p-5 shadow-sm ring-1 ring-black/5 sm:min-w-72">
      <span className="grid size-12 shrink-0 place-items-center rounded-2xl bg-neutral-50 ring-1 ring-black/5">
        <SourceMark source={source} className="size-7" />
      </span>
      <div className="min-w-0 flex-1">
        {count > 0 ? (
          <>
            <p className="flex items-baseline gap-2">
              <span className="text-2xl font-medium tabular-nums">{average.toFixed(1)}</span>
              <Stars value={average} source={source} size={15} />
            </p>
            <p className="text-sm text-ink/55">
              {count} {sources[source].label} review{count === 1 ? "" : "s"}
            </p>
          </>
        ) : (
          <>
            <p className="font-medium">{sources[source].label}</p>
            <p className="text-sm text-ink/55">Be the first to review</p>
          </>
        )}
      </div>
      {link && (
        <a
          href={link}
          target="_blank"
          rel="noreferrer"
          className="inline-flex shrink-0 items-center gap-1.5 rounded-full bg-ink px-3.5 py-2 text-xs font-medium text-white transition hover:-translate-y-0.5 hover:bg-black"
        >
          <PenLine className="size-3.5" /> Review
        </a>
      )}
    </div>
  );
}

function ReviewCard({ r, dark }: { r: Review; dark: boolean }) {
  const date = formatReviewDate(r.reviewed_on);
  return (
    <figure
      className={cn(
        "mb-5 break-inside-avoid rounded-3xl p-6 transition hover:-translate-y-0.5",
        dark ? "bg-ink text-white shadow-[0_20px_50px_-25px_rgb(0_0_0/0.6)]" : "bg-white shadow-sm ring-1 ring-black/5 hover:shadow-md",
      )}
    >
      <div className="flex items-center justify-between gap-3">
        <Stars value={r.rating} source={r.source} size={17} />
        <SourceMark source={r.source} className="size-5" />
      </div>
      <blockquote className={cn("mt-4 whitespace-pre-line text-[15px] leading-relaxed", dark ? "text-white/85" : "text-ink/80")}>{r.body}</blockquote>
      <figcaption className="mt-5 flex items-center gap-3">
        <span className={cn("grid size-10 shrink-0 place-items-center rounded-full text-sm font-semibold", dark ? "bg-lime text-ink" : "bg-lime/50 text-ink")}>
          {initials(r.author)}
        </span>
        <span className="min-w-0 flex-1">
          <span className="block truncate font-medium">{r.author}</span>
          <span className={cn("block truncate text-xs", dark ? "text-white/50" : "text-ink/50")}>
            {[r.role, date].filter(Boolean).join(" · ")}
          </span>
        </span>
        {r.review_url && r.source !== "direct" && (
          <a
            href={r.review_url}
            target="_blank"
            rel="noreferrer"
            aria-label={`${sources[r.source].verb}: review by ${r.author}`}
            title={sources[r.source].verb}
            className={cn("grid size-8 shrink-0 place-items-center rounded-full transition", dark ? "text-white/50 hover:bg-white/10 hover:text-white" : "text-ink/40 hover:bg-neutral-100 hover:text-ink")}
          >
            <ArrowUpRight className="size-4" />
          </a>
        )}
      </figcaption>
    </figure>
  );
}

export default async function Reviews() {
  const [reviews, profile] = await Promise.all([getReviews(), getProfile()]);
  return <ReviewsView reviews={reviews} links={{ google: profile.googleReviewUrl, trustpilot: profile.trustpilotUrl }} />;
}

/** Hidden until there's a review or a review link to show. */
export function ReviewsView({ reviews, links }: { reviews: Review[]; links: Record<"google" | "trustpilot", string> }) {
  const platforms = (["google", "trustpilot"] as const).filter((s) => links[s] || reviews.some((r) => r.source === s));
  if (reviews.length === 0 && platforms.length === 0) return null;

  // Featured reviews lead and are drawn dark, to break up the wall of cards.
  const card = (r: Review) => <ReviewCard key={r.id} r={r} dark={r.featured} />;
  const askLinks = (Object.entries(links) as [ReviewSource, string][]).filter(([, href]) => href);

  return (
    <section id="reviews" className="relative isolate scroll-mt-24 overflow-hidden py-20">
      <div className="glow-center pointer-events-none absolute inset-x-0 top-0 -z-10 h-[520px] opacity-70" />
      <div className="mx-auto max-w-6xl px-6 sm:px-10">
        <div className="flex flex-col gap-8 lg:flex-row lg:items-end lg:justify-between">
          <div>
            <Kicker>Client Reviews</Kicker>
            <SectionTitle className="mt-3">
              Kind words from <span className="font-serif italic">clients</span>
            </SectionTitle>
          </div>
          {platforms.length > 0 && (
            <div className="flex flex-col gap-4 sm:flex-row">
              {platforms.map((s) => (
                <PlatformCard key={s} source={s} reviews={reviews} link={links[s]} />
              ))}
            </div>
          )}
        </div>

        {reviews.length > 0 ? (
          <div className="mt-12">
            <div className="columns-1 gap-5 md:columns-2 lg:columns-3">{reviews.slice(0, INITIAL).map(card)}</div>
            {reviews.length > INITIAL && (
              <ShowMore label={`Show all ${reviews.length} reviews`}>
                <div className="columns-1 gap-5 md:columns-2 lg:columns-3">{reviews.slice(INITIAL).map(card)}</div>
              </ShowMore>
            )}
          </div>
        ) : (
          <div className="mt-12 rounded-3xl border border-dashed border-black/15 bg-white/60 px-6 py-12 text-center">
            <p className="font-serif text-2xl italic">Worked with me?</p>
            <p className="mx-auto mt-2 max-w-md text-ink/60">A short review helps other clients decide. It takes a minute and means a lot.</p>
          </div>
        )}

        {reviews.length > 0 && askLinks.length > 0 && (
          <p className="mt-10 flex flex-wrap items-center justify-center gap-x-3 gap-y-2 text-sm text-ink/60">
            Worked with me? Leave a review on
            {askLinks.map(([s, href], i) => (
              <span key={s} className="inline-flex items-center gap-3">
                {i > 0 && <span>or</span>}
                <a href={href} target="_blank" rel="noreferrer" className="inline-flex items-center gap-1.5 font-medium text-ink underline decoration-black/20 underline-offset-4 hover:decoration-black">
                  <SourceMark source={s} className="size-4" /> {sources[s].label}
                </a>
              </span>
            ))}
          </p>
        )}
      </div>
    </section>
  );
}
