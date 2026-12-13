import Link from "next/link";
import { ExternalLink, Pin } from "lucide-react";
import { requireAdmin } from "@/lib/admin";
import { serialize } from "@/lib/db";
import { getProfile } from "@/lib/profile";
import { formatReviewDate, sources, summarize, type Review } from "@/lib/reviews";
import { Notice, PageHeader, StatusPill } from "@/components/admin/PageHeader";
import { SourceMark, Stars } from "@/components/ReviewMarks";

export default async function AdminReviews({ searchParams }: { searchParams: Promise<Record<string, string | string[] | undefined>> }) {
  const { sql } = await requireAdmin();
  const [reviews, profile] = await Promise.all([
    sql`select * from reviews order by featured desc, sort_order, reviewed_on desc nulls last, created_at desc`.then((r) => serialize<Review>(r)),
    getProfile(),
  ]);
  const shown = reviews.filter((r) => r.published);

  return (
    <>
      <PageHeader title="Reviews" subtitle="Shown in the Reviews section on the homepage." action={{ href: "/dashboard/reviews/new", label: "Add review" }} />
      <Notice params={await searchParams} />

      <div className="mb-6 grid gap-4 sm:grid-cols-2">
        {(["google", "trustpilot"] as const).map((s) => {
          const { count, average } = summarize(shown, s);
          const link = s === "google" ? profile.googleReviewUrl : profile.trustpilotUrl;
          return (
            <div key={s} className="flex items-center gap-4 rounded-3xl bg-white p-5 shadow-sm ring-1 ring-black/5">
              <SourceMark source={s} className="size-9" />
              <div className="min-w-0 flex-1">
                <p className="font-medium">{sources[s].label}</p>
                {count ? (
                  <p className="flex items-center gap-2 text-sm text-ink/60">
                    <Stars value={average} source={s} size={14} /> {average.toFixed(1)} · {count} shown
                  </p>
                ) : (
                  <p className="text-sm text-ink/50">No reviews added yet</p>
                )}
              </div>
              {link ? (
                <a href={link} target="_blank" rel="noreferrer" className="text-ink/40 hover:text-ink" aria-label={`Open ${sources[s].label} review page`}>
                  <ExternalLink className="size-4" />
                </a>
              ) : (
                <Link href="/dashboard/profile" className="shrink-0 text-xs text-ink/55 underline underline-offset-2 hover:text-ink">
                  Add review link
                </Link>
              )}
            </div>
          );
        })}
      </div>

      {reviews.length === 0 ? (
        <div className="rounded-3xl bg-white p-10 text-center ring-1 ring-black/5">
          <p className="font-medium">No reviews yet</p>
          <p className="mx-auto mt-1 max-w-md text-sm text-ink/55">
            Copy a review from Google or Trustpilot and add it here with a link to the original. Until there&apos;s one,
            the homepage asks visitors who&apos;ve worked with you to leave one.
          </p>
        </div>
      ) : (
        <ul className="divide-y divide-black/5 overflow-hidden rounded-3xl bg-white shadow-sm ring-1 ring-black/5">
          {reviews.map((r) => (
            <li key={r.id} className="flex flex-wrap items-center gap-4 px-5 py-4 hover:bg-neutral-50">
              <SourceMark source={r.source} className="size-5 shrink-0" />
              <Link href={`/dashboard/reviews/${r.id}`} className="min-w-0 flex-1">
                <p className="flex items-center gap-2 font-medium">
                  {r.author}
                  {r.featured && <Pin className="size-3.5 text-lime-600" aria-label="Featured" />}
                  <Stars value={r.rating} source={r.source} size={13} />
                </p>
                <p className="truncate text-sm text-ink/50">{r.body}</p>
              </Link>
              {r.reviewed_on && <span className="text-xs text-ink/45">{formatReviewDate(r.reviewed_on)}</span>}
              <StatusPill published={r.published} />
            </li>
          ))}
        </ul>
      )}
    </>
  );
}
