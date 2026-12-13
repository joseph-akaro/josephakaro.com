import Link from "next/link";
import { Briefcase, ChartColumn, ExternalLink, FolderKanban, Inbox, Images, LayoutDashboard, Package, PenLine, ReceiptText, Star, UserRound, Wallet } from "lucide-react";
import { LogoutButton } from "@/components/logout-button";
import { requireAdmin } from "@/lib/admin";

// Always render per request: every page checks the signed-in admin.
export const dynamic = "force-dynamic";

export const metadata = { title: "Backoffice · Joseph Akaro", robots: { index: false } };

const nav = [
  { href: "/dashboard", label: "Overview", icon: LayoutDashboard },
  { href: "/dashboard/profile", label: "Profile", icon: UserRound },
  { href: "/dashboard/services", label: "Services", icon: Package },
  { href: "/dashboard/projects", label: "Projects", icon: FolderKanban },
  { href: "/dashboard/posts", label: "Blog posts", icon: PenLine },
  { href: "/dashboard/inquiries", label: "Inquiries", icon: Inbox },
  { href: "/dashboard/clients", label: "Clients", icon: Briefcase },
  { href: "/dashboard/analytics", label: "Business", icon: ChartColumn },
  { href: "/dashboard/invoices", label: "Invoices", icon: ReceiptText },
  { href: "/dashboard/expenses", label: "Expenses", icon: Wallet },
  { href: "/dashboard/reviews", label: "Reviews", icon: Star },
  { href: "/dashboard/social", label: "Social assets", icon: Images },
];

export default async function AdminLayout({ children }: { children: React.ReactNode }) {
  const { email, sql } = await requireAdmin();
  const [{ n: unread }] = await sql`select count(*)::int as n from inquiries where status = 'new'`;

  return (
    <div className="min-h-dvh bg-neutral-50 text-ink md:grid md:grid-cols-[15rem_1fr]">
      <aside className="flex flex-col gap-6 border-b border-black/5 bg-white p-5 md:sticky md:top-0 md:h-dvh md:border-b-0 md:border-r">
        <div>
          <Link href="/dashboard" className="font-serif text-2xl italic">Joseph Akaro</Link>
          <p className="mt-0.5 text-xs text-ink/45">Backoffice</p>
        </div>
        <nav className="flex gap-1 overflow-x-auto md:flex-col">
          {nav.map(({ href, label, icon: Icon }) => (
            <Link key={href} href={href} className="flex shrink-0 items-center gap-2.5 rounded-xl px-3 py-2 text-sm text-ink/70 transition hover:bg-neutral-100 hover:text-ink">
              <Icon className="size-4" /> {label}
              {href === "/dashboard/inquiries" && unread > 0 && (
                <span className="ml-auto rounded-full bg-lime px-2 py-0.5 text-xs font-medium text-ink">{unread}</span>
              )}
            </Link>
          ))}
          <Link href="/" target="_blank" className="flex shrink-0 items-center gap-2.5 rounded-xl px-3 py-2 text-sm text-ink/70 transition hover:bg-neutral-100 hover:text-ink">
            <ExternalLink className="size-4" /> View site
          </Link>
        </nav>
        <div className="mt-auto hidden space-y-3 border-t border-black/5 pt-4 md:block">
          <p className="truncate text-xs text-ink/50">{email}</p>
          <LogoutButton />
        </div>
      </aside>
      <main className="min-w-0 p-5 sm:p-8 lg:p-10">{children}</main>
    </div>
  );
}
