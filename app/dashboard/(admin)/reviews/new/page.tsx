import { requireAdmin } from "@/lib/admin";
import { PageHeader } from "@/components/admin/PageHeader";
import { ReviewForm } from "@/components/admin/ReviewForm";

export default async function NewReview() {
  await requireAdmin();
  return (
    <div className="mx-auto max-w-3xl">
      <PageHeader title="Add review" subtitle="Copy it from Google or Trustpilot word for word, and link to the original." />
      <ReviewForm />
    </div>
  );
}
