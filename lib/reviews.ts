import { getSql, serialize } from "@/lib/db";

export type ReviewSource = "google" | "trustpilot" | "direct";

export type Review = {
  id: string;
  source: ReviewSource;
  author: string;
  role: string | null;
  rating: number;
  body: string;
  review_url: string | null;
  reviewed_on: string | null;
  published: boolean;
  featured: boolean;
  sort_order: number;
  created_at: string;
  updated_at: string;
};

export const sources: Record<ReviewSource, { label: string; verb: string }> = {
  google: { label: "Google", verb: "View on Google" },
  trustpilot: { label: "Trustpilot", verb: "View on Trustpilot" },
  direct: { label: "Client", verb: "" },
};

export const SOURCE_KEYS = Object.keys(sources) as ReviewSource[];

/** Published reviews, featured first. Empty when the database isn't set up or the query fails. */
export async function getReviews(): Promise<Review[]> {
  const sql = getSql();
  if (!sql) return [];
  try {
    return serialize<Review>(
      await sql`select * from reviews where published order by featured desc, sort_order, reviewed_on desc nulls last, created_at desc`,
    );
  } catch (e) {
    console.error("getReviews failed:", (e as Error).message);
    return [];
  }
}

/** Average rating (one decimal) and count for the reviews from one source. */
export function summarize(reviews: Review[], source: ReviewSource) {
  const list = reviews.filter((r) => r.source === source);
  const average = list.length ? Math.round((list.reduce((s, r) => s + r.rating, 0) / list.length) * 10) / 10 : 0;
  return { count: list.length, average };
}

export function formatReviewDate(day: string | null) {
  if (!day) return "";
  return new Date(`${day.slice(0, 10)}T12:00:00Z`).toLocaleDateString("en-GB", { month: "short", year: "numeric", timeZone: "UTC" });
}
