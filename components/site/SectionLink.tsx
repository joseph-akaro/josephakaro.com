"use client";

import { useEffect, type ComponentProps } from "react";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";

const SECTION_KEY = "scroll-to-section";

function scrollToSection(id: string, behavior: ScrollBehavior = "smooth") {
  const el = document.getElementById(id);
  if (!el) return false;
  el.scrollIntoView({ behavior, block: "start" });
  return true;
}

/**
 * Link to a homepage section (href "/#about") that never leaves "#about" in the address bar.
 * On the homepage it smooth-scrolls; elsewhere it goes home, then scrolls once the page renders.
 * Ordinary hrefs behave like a normal Link.
 */
export function SectionLink({ href, onClick, ...props }: ComponentProps<typeof Link> & { href: string }) {
  const pathname = usePathname();
  const router = useRouter();
  const id = href.startsWith("/#") ? href.slice(2) : null;

  return (
    <Link
      href={id ? "/" : href}
      onClick={(e) => {
        onClick?.(e);
        if (!id || e.defaultPrevented || e.metaKey || e.ctrlKey || e.shiftKey || e.button !== 0) return;
        e.preventDefault();
        if (pathname === "/") {
          scrollToSection(id);
        } else {
          sessionStorage.setItem(SECTION_KEY, id);
          router.push("/");
        }
      }}
      {...props}
    />
  );
}

/** Mounted on the homepage: finishes a section jump started from another page, and tidies old "#section" URLs. */
export function SectionScroller() {
  const router = useRouter();
  useEffect(() => {
    const pending = sessionStorage.getItem(SECTION_KEY);
    const hash = window.location.hash.slice(1);
    const id = pending || hash;
    if (!id) return;
    // Wait a frame so the sections have laid out, and until Next.js has settled the URL, before tidying it.
    const timer = setTimeout(() => {
      sessionStorage.removeItem(SECTION_KEY);
      scrollToSection(id, pending ? "smooth" : "auto");
      // Through the router, so Next.js doesn't restore the old URL afterwards.
      if (window.location.hash) router.replace(window.location.pathname + window.location.search, { scroll: false });
    }, 50);
    return () => clearTimeout(timer);
  }, [router]);
  return null;
}
