"use client";

import { useState } from "react";
import { ChevronDown } from "lucide-react";

/** Hides `children` behind a "Show all" button. */
export default function ShowMore({ label, children }: { label: string; children: React.ReactNode }) {
  const [open, setOpen] = useState(false);
  if (open) return <>{children}</>;
  return (
    <div className="mt-2 flex justify-center">
      <button
        type="button"
        onClick={() => setOpen(true)}
        className="inline-flex items-center gap-2 rounded-full border border-black/10 bg-white px-5 py-2.5 text-sm font-medium text-ink shadow-sm transition hover:-translate-y-0.5 hover:border-black/25"
      >
        {label} <ChevronDown className="size-4" />
      </button>
    </div>
  );
}
