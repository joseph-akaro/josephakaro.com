"use client";

import { usePathname } from "next/navigation";

/** The URL the visitor asked for, shown inside the 404 page's mock API response. */
export function MissingPath({ quoted }: { quoted?: boolean }) {
  const path = usePathname() || "/";
  const shown = path.length > 48 ? path.slice(0, 45) + "…" : path;
  return <>{quoted ? `"${shown}"` : shown}</>;
}
