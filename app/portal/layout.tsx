import Link from "next/link";
import { LogoutButton } from "@/components/logout-button";
import { requireUser } from "@/lib/clients";

// Per-request: every page is scoped to the signed-in client.
export const dynamic = "force-dynamic";

export const metadata = { title: "Client portal · Joseph Akaro", robots: { index: false } };

export default async function PortalLayout({ children }: { children: React.ReactNode }) {
  const { email, isAdmin } = await requireUser();
  return (
    <div className="relative min-h-dvh bg-neutral-50 text-ink">
      <div className="glow-top pointer-events-none absolute inset-x-0 top-0 h-72" />
      <header className="relative mx-auto flex max-w-5xl items-center justify-between gap-4 px-5 py-5 sm:px-8">
        <Link href="/portal" className="flex items-baseline gap-2">
          <span className="font-serif text-2xl italic">Joseph Akaro</span>
          <span className="hidden text-xs text-ink/45 sm:inline">Client portal</span>
        </Link>
        <div className="flex items-center gap-3">
          {isAdmin && <Link href="/dashboard/clients" className="rounded-full bg-white px-3 py-1.5 text-xs text-ink/70 ring-1 ring-black/10 hover:text-ink">Backoffice</Link>}
          <span className="hidden max-w-48 truncate text-xs text-ink/50 sm:inline">{email}</span>
          <LogoutButton />
        </div>
      </header>
      <main className="relative mx-auto max-w-5xl px-5 pb-20 sm:px-8">{children}</main>
    </div>
  );
}
