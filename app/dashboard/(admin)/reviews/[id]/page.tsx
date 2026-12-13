import { notFound } from "next/navigation";
import { requireAdmin } from "@/lib/admin";
import { serialize } from "@/lib/db";
import { isUuid } from "@/lib/clients";
import type { Review } from "@/lib/reviews";
import { deleteReview } from "@/app/dashboard/review-actions";
import { PageHeader } from "@/components/admin/PageHeader";
import { ReviewForm } from "@/components/admin/ReviewForm";
import { DeleteButton } from "@/components/admin/ui";

export default async function EditReview({ params }: { params: Promise<{ id: string }> }) {
  const { sql } = await requireAdmin();
  const { id } = await params;
  if (!isUuid(id)) notFound();
  const [review] = serialize<Review>(await sql`select * from reviews where id = ${id}`);
  if (!review) notFound();

  return (
    <div className="mx-auto max-w-3xl">
      <PageHeader title={`Review by ${review.author}`} />
      <ReviewForm review={review} />
      <div className="mt-6 flex justify-end">
        <DeleteButton action={deleteReview} id={review.id} label={`review by ${review.author}`} />
      </div>
    </div>
  );
}
