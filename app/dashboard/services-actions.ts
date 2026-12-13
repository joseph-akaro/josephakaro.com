"use server";

import { revalidatePath } from "next/cache";
import { requireAdmin } from "@/lib/admin";
import { normalizeServices } from "@/lib/services";

export type ServicesFormState = { error?: string; saved?: number } | undefined;

export async function saveServices(_prev: ServicesFormState, fd: FormData): Promise<ServicesFormState> {
  const { sql } = await requireAdmin();
  let raw: unknown;
  try {
    raw = JSON.parse(String(fd.get("data") ?? "{}"));
  } catch {
    return { error: "Couldn't read the form. Reload the page and try again." };
  }
  const services = normalizeServices(raw);
  if (services.packages.length === 0) return { error: "Keep at least one package." };

  // Merge into the profile row without touching the rest of the profile.
  await sql`
    insert into profile (id, data) values (1, jsonb_build_object('services', ${JSON.stringify(services)}::jsonb))
    on conflict (id) do update set data = profile.data || jsonb_build_object('services', ${JSON.stringify(services)}::jsonb), updated_at = now()`;
  revalidatePath("/services");
  revalidatePath("/dashboard/services");
  return { saved: Date.now() };
}
