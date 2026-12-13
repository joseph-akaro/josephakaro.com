import Link from "next/link";
import { LogoutButton } from "@/components/logout-button";
import { AdminNav } from "@/components/admin/AdminNav";
import { requireAdmin } from "@/lib/admin";

// Always render per request: every page checks the signed-in admin.
export const dynamic = "force-dynamic";

export const metadata = { title: "Backoffice · Joseph Akaro", robots: { index: false } };

export default async function AdminLayout({ children }: { children: React.ReactNode }) {
  const { email, sql } = await requireAdmin();
  const [{ n: unread }] = await sql`select count(*)::int as n from inquiries where status = 'new'`;

  return (
    <div className="min-h-dvh bg-neutral-50 text-ink md:grid md:grid-cols-[15rem_1fr]">
      <aside className="flex flex-col gap-6 border-b border-black/5 bg-white p-5 md:sticky md:top-0 md:h-dvh md:overflow-y-auto md:border-b-0 md:border-r">
        <div>
          <Link href="/dashboard" className="font-serif text-2xl italic">Joseph Akaro</Link>
          <p className="mt-0.5 text-xs text-ink/45">Backoffice</p>
        </div>
        <AdminNav unread={unread} />
        <div className="mt-auto hidden space-y-3 border-t border-black/5 pt-4 md:block">
          <p className="truncate text-xs text-ink/50">{email}</p>
          <LogoutButton />
        </div>
      </aside>
      <main className="min-w-0 p-5 sm:p-8 lg:p-10">{children}</main>
    </div>
  );
}
