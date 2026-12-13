"use client";

import { Printer } from "lucide-react";

export function PrintButton() {
  return (
    <button type="button" onClick={() => window.print()} className="inline-flex items-center gap-2 rounded-full bg-ink px-5 py-2.5 text-sm text-white transition hover:bg-black">
      <Printer className="size-4" /> Print or save as PDF
    </button>
  );
}
