import { requireAdmin } from "@/lib/admin";
import PostForm from "@/components/admin/PostForm";
import { PageHeader } from "@/components/admin/PageHeader";

export default async function NewPost() {
  await requireAdmin();
  return (
    <>
      <PageHeader title="New post" />
      <PostForm />
    </>
  );
}
