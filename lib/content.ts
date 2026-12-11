import { getSql, isDatabaseConfigured, serialize } from "@/lib/db";

export type Project = {
  id: string;
  slug: string;
  title: string;
  summary: string;
  content: string;
  role: string | null;
  organization: string | null;
  period: string | null;
  tags: string[];
  stack: string[];
  cover_url: string | null;
  live_url: string | null;
  repo_url: string | null;
  featured: boolean;
  published: boolean;
  sort_order: number;
  created_at: string;
  updated_at: string;
};

export type Post = {
  id: string;
  slug: string;
  title: string;
  excerpt: string;
  content: string;
  cover_url: string | null;
  tags: string[];
  published: boolean;
  published_at: string | null;
  created_at: string;
  updated_at: string;
};

const now = "2026-01-01T00:00:00.000Z";
const seed = (p: Partial<Project> & Pick<Project, "slug" | "title" | "summary">, i: number): Project => ({
  id: p.slug,
  content: p.summary,
  role: null,
  organization: null,
  period: null,
  tags: [],
  stack: [],
  cover_url: null,
  live_url: null,
  repo_url: null,
  featured: true,
  published: true,
  sort_order: i + 1,
  created_at: now,
  updated_at: now,
  ...p,
});

/** Shown until the database is configured — mirrors the starter rows in the SQL migration. */
const fallbackProjects: Project[] = [
  {
    slug: "baobab",
    title: "Baobab",
    summary: "Internal tool for the Digital Ministry Task Force — backend contributor",
    content: "Baobab is an internal tool built by the Digital Ministry Task Force.\n\n## My role\n\nI contributed to the backend: services, APIs and the data layer.",
    role: "Backend Developer",
    organization: "Digital Ministry Task Force",
    tags: ["Internal Tool", "Backend"],
  },
  {
    slug: "focu-app",
    title: "FOCU App",
    summary: "Community web & mobile app for university students — backend contributor",
    content: "FOCU App is a community platform for university students, available on the web and on mobile.\n\n## My role\n\nI contributed to the backend: services, APIs and the data layer.",
    role: "Backend Developer",
    organization: "Digital Ministry Task Force",
    tags: ["Web & Mobile", "Community"],
  },
  {
    slug: "bright-future-academy",
    title: "Bright Future Academy",
    summary: "School website with an admissions & student management dashboard",
    content: "A school website paired with a dashboard for admissions and student management.",
    tags: ["Web App", "Dashboard"],
    cover_url: "/school.png",
  },
  {
    slug: "akaropay",
    title: "AkaroPay",
    summary: "A unified payment system for the East African market",
    tags: ["Fintech", "Next.js"],
    cover_url: "/meta.png",
  },
].map(seed);

export { isDatabaseConfigured };

export async function getProjects({ featuredOnly = false } = {}): Promise<Project[]> {
  const sql = getSql();
  if (!sql) return featuredOnly ? fallbackProjects.filter((p) => p.featured) : fallbackProjects;
  try {
    const rows = featuredOnly
      ? await sql`select * from projects where published and featured order by sort_order, created_at desc`
      : await sql`select * from projects where published order by sort_order, created_at desc`;
    return serialize<Project>(rows);
  } catch (e) {
    console.error("getProjects failed:", (e as Error).message);
    return [];
  }
}

export async function getProject(slug: string): Promise<Project | null> {
  const sql = getSql();
  if (!sql) return fallbackProjects.find((p) => p.slug === slug) ?? null;
  try {
    const rows = await sql`select * from projects where slug = ${slug} and published limit 1`;
    return serialize<Project>(rows)[0] ?? null;
  } catch (e) {
    console.error("getProject failed:", (e as Error).message);
    return null;
  }
}

export async function getPosts(): Promise<Post[]> {
  const sql = getSql();
  if (!sql) return [];
  try {
    const rows = await sql`select * from posts where published order by published_at desc nulls last`;
    return serialize<Post>(rows);
  } catch (e) {
    console.error("getPosts failed:", (e as Error).message);
    return [];
  }
}

export async function getPost(slug: string): Promise<Post | null> {
  const sql = getSql();
  if (!sql) return null;
  try {
    const rows = await sql`select * from posts where slug = ${slug} and published limit 1`;
    return serialize<Post>(rows)[0] ?? null;
  } catch (e) {
    console.error("getPost failed:", (e as Error).message);
    return null;
  }
}

/** Rough reading time for blog posts. */
export function readingTime(markdown: string) {
  const words = markdown.trim().split(/\s+/).filter(Boolean).length;
  return Math.max(1, Math.round(words / 220));
}

export function formatDate(iso: string | null) {
  if (!iso) return "";
  return new Date(iso).toLocaleDateString("en-GB", { day: "numeric", month: "long", year: "numeric" });
}
