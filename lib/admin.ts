import { redirect } from "next/navigation";
import { getAuth, isAuthConfigured } from "@/lib/auth/server";
import { getSql } from "@/lib/db";

/**
 * Guard for every backoffice page and server action.
 * Signed out → login; signed in but not listed in the `admins` table → /dashboard/denied.
 * The server talks to Postgres with full rights, so this check is the access control.
 */
export async function requireAdmin() {
  const sql = getSql();
  if (!sql || !isAuthConfigured()) redirect("/dashboard/denied?reason=setup");

  const { data: session } = await getAuth().getSession();
  const email = session?.user?.email;
  if (!email) redirect("/auth/login");

  let allowed = false;
  try {
    const rows = await sql`select 1 from admins where lower(email) = lower(${email}) limit 1`;
    allowed = rows.length > 0;
  } catch (e) {
    console.error("admin check failed:", (e as Error).message);
    redirect("/dashboard/denied?reason=setup");
  }
  if (!allowed) redirect("/dashboard/denied");

  return { sql, email, name: session.user.name as string | undefined };
}

export function slugify(input: string) {
  return input
    .toLowerCase()
    .normalize("NFKD")
    .replace(/[̀-ͯ]/g, "")
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "")
    .slice(0, 80);
}
