import Link from "next/link";
import { Plus } from "lucide-react";

export function PageHeader({ title, subtitle, action }: { title: string; subtitle?: string; action?: { href: string; label: string } }) {
  return (
    <div className="mb-8 flex flex-wrap items-end justify-between gap-4">
      <div>
        <h1 className="text-3xl tracking-tight sm:text-4xl">{title}</h1>
        {subtitle && <p className="mt-1 text-sm text-ink/55">{subtitle}</p>}
      </div>
      {action && (
        <Link href={action.href} className="inline-flex items-center gap-2 rounded-full bg-ink px-5 py-2.5 text-sm text-white transition hover:bg-black">
          <Plus className="size-4" /> {action.label}
        </Link>
      )}
    </div>
  );
}

export function Notice({ params }: { params: Record<string, string | string[] | undefined> }) {
  const text = params.saved ? "Saved — the public site is updated." : params.deleted ? "Deleted." : null;
  if (!text) return null;
  return <p className="mb-6 rounded-xl border border-lime-300 bg-lime-50 px-4 py-3 text-sm text-lime-900">{text}</p>;
}

export function StatusPill({ published }: { published: boolean }) {
  return published ? (
    <span className="inline-flex items-center gap-1.5 rounded-full bg-lime-100 px-2.5 py-0.5 text-xs text-lime-900">
      <span className="size-1.5 rounded-full bg-lime-500" /> Published
    </span>
  ) : (
    <span className="inline-flex items-center gap-1.5 rounded-full bg-neutral-100 px-2.5 py-0.5 text-xs text-ink/60">
      <span className="size-1.5 rounded-full bg-neutral-400" /> Draft
    </span>
  );
}
