"use server";

import { randomUUID } from "node:crypto";
import { revalidatePath } from "next/cache";
import { requireAdmin } from "@/lib/admin";
import { normalizeProfile } from "@/lib/profile";
import { isStorageConfigured, uploadImage } from "@/lib/storage";

export type ProfileState = { error?: string; saved?: number } | undefined;

const MAX_PHOTO = 5 * 1024 * 1024;

export async function saveProfile(_prev: ProfileState, fd: FormData): Promise<ProfileState> {
  const { sql } = await requireAdmin();

  let raw: unknown;
  try {
    raw = JSON.parse(String(fd.get("data") ?? "{}"));
  } catch {
    return { error: "Couldn't read the form. Reload the page and try again." };
  }
  const profile = normalizeProfile(raw);

  for (const [label, url] of [["LinkedIn", profile.linkedin], ["GitHub", profile.github], ["YouTube", profile.youtube], ["Google review", profile.googleReviewUrl], ["Trustpilot", profile.trustpilotUrl]] as const) {
    if (url && !/^https:\/\//i.test(url)) return { error: `${label} link must start with https://` };
  }
  if (profile.email && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(profile.email)) return { error: "That email doesn't look right." };
  if (!/^(https:\/\/|\/)/i.test(profile.photoUrl)) return { error: "Photo URL must start with https:// or /" };

  const photo = fd.get("photo");
  if (photo instanceof File && photo.size > 0) {
    if (!photo.type.startsWith("image/")) return { error: "The photo must be an image." };
    if (photo.size > MAX_PHOTO) return { error: "The photo must be 5 MB or smaller." };
    if (!isStorageConfigured()) return { error: "Image uploads aren't set up (Neon storage variables missing). Paste a photo URL instead." };
    const ext = (photo.name.split(".").pop() || "jpg").toLowerCase().replace(/[^a-z0-9]/g, "") || "jpg";
    try {
      profile.photoUrl = await uploadImage(photo, `profile/photo-${randomUUID().slice(0, 8)}.${ext}`);
    } catch (e) {
      return { error: `Photo upload failed: ${(e as Error).message}` };
    }
  }

  await sql`
    insert into profile (id, data, updated_at) values (1, ${JSON.stringify(profile)}::jsonb, now())
    on conflict (id) do update set
      -- Keep the Services page content, which is saved separately in the same row.
      data = excluded.data || case when profile.data ? 'services' then jsonb_build_object('services', profile.data->'services') else '{}'::jsonb end,
      updated_at = now()`;

  revalidatePath("/", "layout");
  return { saved: Date.now() };
}
