"use client";

import { useEffect, useRef } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import {
  Briefcase, ChartColumn, ExternalLink, FolderKanban, Images, Inbox, LayoutDashboard, Package, PenLine, ReceiptText, Star, UserRound, Wallet,
} from "lucide-react";
import { cn } from "@/lib/utils";

const groups = [
  { label: null, items: [{ href: "/dashboard", label: "Overview", icon: LayoutDashboard }] },
  {
    label: "Sales",
    items: [
      { href: "/dashboard/inquiries", label: "Inquiries", icon: Inbox },
      { href: "/dashboard/clients", label: "Clients", icon: Briefcase },
    ],
  },
  {
    label: "Finance",
    items: [
      { href: "/dashboard/analytics", label: "Analytics", icon: ChartColumn },
      { href: "/dashboard/invoices", label: "Invoices", icon: ReceiptText },
      { href: "/dashboard/expenses", label: "Expenses", icon: Wallet },
    ],
  },
  {
    label: "Website",
    items: [
      { href: "/dashboard/profile", label: "Profile", icon: UserRound },
      { href: "/dashboard/services", label: "Services", icon: Package },
      { href: "/dashboard/projects", label: "Projects", icon: FolderKanban },
      { href: "/dashboard/posts", label: "Blog posts", icon: PenLine },
      { href: "/dashboard/reviews", label: "Reviews", icon: Star },
    ],
  },
  { label: "Marketing", items: [{ href: "/dashboard/social", label: "Social assets", icon: Images }] },
];

const linkClass = "flex shrink-0 items-center gap-2.5 rounded-xl px-3 py-2 text-sm transition";

/**
 * Backoffice menu, grouped by job. On phones it's one scrolling row (group labels hidden);
 * from md up it's a column with a heading per group.
 */
export function AdminNav({ unread }: { unread: number }) {
  const pathname = usePathname();
  const isActive = (href: string) => (href === "/dashboard" ? pathname === href : pathname === href || pathname.startsWith(href + "/"));
  const navRef = useRef<HTMLElement>(null);

  // In the phone layout the menu is a sideways-scrolling row: keep the current page visible in it.
  useEffect(() => {
    const nav = navRef.current;
    const link = nav?.querySelector<HTMLElement>('[aria-current="page"]');
    if (!nav || !link || nav.scrollWidth <= nav.clientWidth) return;
    nav.scrollTo({ left: link.offsetLeft - (nav.clientWidth - link.offsetWidth) / 2 });
  }, [pathname]);

  return (
    <nav ref={navRef} aria-label="Backoffice" className="-mx-1 flex gap-1 overflow-x-auto px-1 md:mx-0 md:flex-col md:gap-5 md:overflow-visible md:px-0">
      {groups.map((g) => (
        <div key={g.label ?? "main"} className="contents md:block md:space-y-0.5">
          {g.label && <p className="hidden px-3 pb-1 text-[11px] font-medium uppercase tracking-wider text-ink/40 md:block">{g.label}</p>}
          {g.items.map(({ href, label, icon: Icon }) => {
            const active = isActive(href);
            return (
              <Link
                key={href}
                href={href}
                aria-current={active ? "page" : undefined}
                className={cn(linkClass, active ? "bg-ink text-white" : "text-ink/70 hover:bg-neutral-100 hover:text-ink")}
              >
                <Icon className="size-4" /> {label}
                {href === "/dashboard/inquiries" && unread > 0 && (
                  <span className={cn("ml-auto rounded-full px-2 py-0.5 text-xs font-medium", active ? "bg-lime text-ink" : "bg-lime text-ink")}>{unread}</span>
                )}
              </Link>
            );
          })}
        </div>
      ))}
      <div className="contents md:block md:border-t md:border-black/5 md:pt-4">
        <Link href="/" target="_blank" className={cn(linkClass, "text-ink/70 hover:bg-neutral-100 hover:text-ink")}>
          <ExternalLink className="size-4" /> View site
        </Link>
      </div>
    </nav>
  );
}
