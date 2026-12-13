"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { requireAdmin } from "@/lib/admin";
import { isUuid } from "@/lib/clients";
import { SOURCE_KEYS, type ReviewSource } from "@/lib/reviews";

export type ReviewFormState = { error?: string } | undefined;

const text = (fd: FormData, key: string, max = 4000) => String(fd.get(key) ?? "").trim().slice(0, max);

export async function saveReview(_prev: ReviewFormState, fd: FormData): Promise<ReviewFormState> {
  const { sql } = await requireAdmin();
  const id = text(fd, "id");
  const source = text(fd, "source") as ReviewSource;
  const author = text(fd, "author", 120);
  const role = text(fd, "role", 160) || null;
  const rating = Number(fd.get("rating"));
  const body = text(fd, "body");
  const reviewUrl = text(fd, "review_url", 1000) || null;
  const reviewedOn = text(fd, "reviewed_on", 10) || null;
  const published = fd.get("published") === "on";
  const featured = fd.get("featured") === "on";

  if (!SOURCE_KEYS.includes(source)) return { error: "Choose where the review is from." };
  if (!author) return { error: "Add the reviewer's name." };
  if (!Number.isInteger(rating) || rating < 1 || rating > 5) return { error: "Pick a rating from 1 to 5 stars." };
  if (!body) return { error: "Paste the review text." };
  if (reviewUrl && !/^https:\/\//i.test(reviewUrl)) return { error: "The link to the original review must start with https://" };
  if (reviewedOn && !/^\d{4}-\d{2}-\d{2}$/.test(reviewedOn)) return { error: "That date doesn't look right." };

  if (id) {
    if (!isUuid(id)) return { error: "Invalid review." };
    await sql`
      update reviews set source = ${source}, author = ${author}, role = ${role}, rating = ${rating}, body = ${body},
        review_url = ${reviewUrl}, reviewed_on = ${reviewedOn}, published = ${published}, featured = ${featured}
      where id = ${id}`;
  } else {
    await sql`
      insert into reviews (source, author, role, rating, body, review_url, reviewed_on, published, featured)
      values (${source}, ${author}, ${role}, ${rating}, ${body}, ${reviewUrl}, ${reviewedOn}, ${published}, ${featured})`;
  }
  revalidatePath("/");
  revalidatePath("/dashboard/reviews");
  redirect("/dashboard/reviews?saved=1");
}

export async function deleteReview(fd: FormData) {
  const { sql } = await requireAdmin();
  const id = text(fd, "id");
  if (isUuid(id)) await sql`delete from reviews where id = ${id}`;
  revalidatePath("/");
  redirect("/dashboard/reviews?deleted=1");
}
