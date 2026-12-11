"use server";

import { randomUUID } from "node:crypto";
import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { requireAdmin, slugify } from "@/lib/admin";
import { isStorageConfigured, uploadImage } from "@/lib/storage";

export type FormState = { error?: string } | undefined;

const MAX_UPLOAD = 8 * 1024 * 1024;

const text = (fd: FormData, key: string) => String(fd.get(key) ?? "").trim();
const optional = (fd: FormData, key: string) => text(fd, key) || null;
const isUuid = (v: string) => /^[0-9a-f-]{36}$/i.test(v);
const list = (fd: FormData, key: string) =>
  text(fd, key).split(",").map((s) => s.trim()).filter(Boolean);

function checkUrl(value: string | null, label: string, allowRelative = false) {
  if (!value) return null;
  const ok = /^https?:\/\//i.test(value) || (allowRelative && value.startsWith("/"));
  return ok ? null : `${label} must start with https:// ${allowRelative ? "or /" : ""}`.trim();
}

/** Uploads an optional cover image to Neon Object Storage and returns its URL, or the existing/pasted URL. */
async function resolveCover(fd: FormData, folder: string, slug: string): Promise<{ url: string | null } | { error: string }> {
  if (fd.get("remove_cover") === "on") return { url: null };

  const file = fd.get("cover");
  if (file instanceof File && file.size > 0) {
    if (!file.type.startsWith("image/")) return { error: "Cover must be an image file." };
    if (file.size > MAX_UPLOAD) return { error: "Cover image must be 8 MB or smaller." };
    if (!isStorageConfigured()) return { error: "Image uploads aren't set up yet (Neon storage variables missing). Paste an image URL instead." };

    const ext = (file.name.split(".").pop() || "jpg").toLowerCase().replace(/[^a-z0-9]/g, "") || "jpg";
    try {
      return { url: await uploadImage(file, `${folder}/${slug}-${randomUUID().slice(0, 8)}.${ext}`) };
    } catch (e) {
      return { error: `Upload failed: ${(e as Error).message}` };
    }
  }

  const url = optional(fd, "cover_url");
  const bad = checkUrl(url, "Cover URL", true);
  return bad ? { error: bad } : { url };
}

function friendly(e: unknown) {
  const err = e as { code?: string; message?: string };
  if (err.code === "23505") return "That slug is already used — pick a different one.";
  return err.message || "Something went wrong while saving.";
}

// ---------------------------------------------------------------------------
// Projects
// ---------------------------------------------------------------------------

export async function saveProject(_prev: FormState, fd: FormData): Promise<FormState> {
  const { sql } = await requireAdmin();

  const id = optional(fd, "id");
  if (id && !isUuid(id)) return { error: "Invalid record id." };
  const title = text(fd, "title");
  if (!title) return { error: "Title is required." };
  const slug = slugify(text(fd, "slug") || title);
  if (!slug) return { error: "Slug can only contain letters, numbers and dashes." };

  const live_url = optional(fd, "live_url");
  const repo_url = optional(fd, "repo_url");
  const urlError = checkUrl(live_url, "Live URL") ?? checkUrl(repo_url, "Repository URL");
  if (urlError) return { error: urlError };

  const cover = await resolveCover(fd, "projects", slug);
  if ("error" in cover) return { error: cover.error };

  const p = {
    slug,
    title,
    summary: text(fd, "summary"),
    content: text(fd, "content"),
    role: optional(fd, "role"),
    organization: optional(fd, "organization"),
    period: optional(fd, "period"),
    tags: list(fd, "tags"),
    stack: list(fd, "stack"),
    cover_url: cover.url,
    live_url,
    repo_url,
    featured: fd.get("featured") === "on",
    published: fd.get("published") === "on",
    sort_order: Number.parseInt(text(fd, "sort_order") || "0", 10) || 0,
  };

  try {
    if (id) {
      await sql`
        update projects set
          slug = ${p.slug}, title = ${p.title}, summary = ${p.summary}, content = ${p.content},
          role = ${p.role}, organization = ${p.organization}, period = ${p.period},
          tags = ${p.tags}, stack = ${p.stack}, cover_url = ${p.cover_url},
          live_url = ${p.live_url}, repo_url = ${p.repo_url},
          featured = ${p.featured}, published = ${p.published}, sort_order = ${p.sort_order}
        where id = ${id}`;
    } else {
      await sql`
        insert into projects (slug, title, summary, content, role, organization, period, tags, stack,
                              cover_url, live_url, repo_url, featured, published, sort_order)
        values (${p.slug}, ${p.title}, ${p.summary}, ${p.content}, ${p.role}, ${p.organization}, ${p.period},
                ${p.tags}, ${p.stack}, ${p.cover_url}, ${p.live_url}, ${p.repo_url},
                ${p.featured}, ${p.published}, ${p.sort_order})`;
    }
  } catch (e) {
    return { error: friendly(e) };
  }

  revalidatePath("/", "layout");
  redirect("/dashboard/projects?saved=1");
}

export async function deleteProject(fd: FormData) {
  const { sql } = await requireAdmin();
  const id = text(fd, "id");
  if (isUuid(id)) await sql`delete from projects where id = ${id}`;
  revalidatePath("/", "layout");
  redirect("/dashboard/projects?deleted=1");
}

// ---------------------------------------------------------------------------
// Blog posts
// ---------------------------------------------------------------------------

export async function savePost(_prev: FormState, fd: FormData): Promise<FormState> {
  const { sql } = await requireAdmin();

  const id = optional(fd, "id");
  if (id && !isUuid(id)) return { error: "Invalid record id." };
  const title = text(fd, "title");
  if (!title) return { error: "Title is required." };
  const slug = slugify(text(fd, "slug") || title);
  if (!slug) return { error: "Slug can only contain letters, numbers and dashes." };
  const content = text(fd, "content");
  const published = fd.get("published") === "on";
  if (published && !content) return { error: "Write something before publishing." };

  const cover = await resolveCover(fd, "posts", slug);
  if ("error" in cover) return { error: cover.error };

  // Keep the chosen date; stamp "now" the first time a post goes live without one.
  const dateInput = optional(fd, "published_at");
  const published_at = dateInput
    ? new Date(`${dateInput}T09:00:00Z`).toISOString()
    : published ? new Date().toISOString() : null;
  const excerpt = text(fd, "excerpt");
  const tags = list(fd, "tags");

  try {
    if (id) {
      await sql`
        update posts set
          slug = ${slug}, title = ${title}, excerpt = ${excerpt}, content = ${content},
          cover_url = ${cover.url}, tags = ${tags}, published = ${published}, published_at = ${published_at}
        where id = ${id}`;
    } else {
      await sql`
        insert into posts (slug, title, excerpt, content, cover_url, tags, published, published_at)
        values (${slug}, ${title}, ${excerpt}, ${content}, ${cover.url}, ${tags}, ${published}, ${published_at})`;
    }
  } catch (e) {
    return { error: friendly(e) };
  }

  revalidatePath("/", "layout");
  redirect("/dashboard/posts?saved=1");
}

export async function deletePost(fd: FormData) {
  const { sql } = await requireAdmin();
  const id = text(fd, "id");
  if (isUuid(id)) await sql`delete from posts where id = ${id}`;
  revalidatePath("/", "layout");
  redirect("/dashboard/posts?deleted=1");
}

// ---------------------------------------------------------------------------
// Inquiries
// ---------------------------------------------------------------------------

export async function setInquiryStatus(fd: FormData) {
  const { sql } = await requireAdmin();
  const id = text(fd, "id");
  const status = text(fd, "status");
  if (isUuid(id) && ["new", "replied", "archived"].includes(status)) {
    await sql`update inquiries set status = ${status} where id = ${id}`;
  }
  revalidatePath("/dashboard", "layout");
}

export async function deleteInquiry(fd: FormData) {
  const { sql } = await requireAdmin();
  const id = text(fd, "id");
  if (isUuid(id)) await sql`delete from inquiries where id = ${id}`;
  revalidatePath("/dashboard", "layout");
  redirect("/dashboard/inquiries?deleted=1");
}
