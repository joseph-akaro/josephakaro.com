import { requireAdmin } from "@/lib/admin";
import { normalizeProfile } from "@/lib/profile";
import { PageHeader } from "@/components/admin/PageHeader";
import ProfileForm from "@/components/admin/ProfileForm";

export default async function AdminProfile() {
  const { sql } = await requireAdmin();
  const [row] = await sql`select data, updated_at from profile where id = 1`;
  const hasSaved = row && Object.keys(row.data ?? {}).length > 0;

  return (
    <>
      <PageHeader title="Developer profile" subtitle="Everything about you on the homepage: intro, photo, bio, roles and links." />
      <ProfileForm profile={normalizeProfile(row?.data ?? {})} updatedAt={hasSaved ? new Date(row.updated_at).toISOString() : null} />
    </>
  );
}
