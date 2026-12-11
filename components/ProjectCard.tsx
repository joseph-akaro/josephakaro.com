import Image from "next/image";
import Link from "next/link";
import { ArrowUpRight } from "lucide-react";
import type { Project } from "@/lib/content";

/** Lime-on-ink name tile used when a project or post has no cover image yet. */
export function CoverFallback({ title, className = "" }: { title: string; className?: string }) {
  return (
    <div className={`flex size-full items-center justify-center bg-ink bg-[radial-gradient(60%_60%_at_50%_0%,oklch(0.89_0.21_128/0.3),transparent_70%)] p-6 text-center ${className}`}>
      <span className="font-serif text-5xl italic text-lime sm:text-7xl">{title}</span>
    </div>
  );
}

export default function ProjectCard({ project: p }: { project: Project }) {
  return (
    <Link href={`/projects/${p.slug}`} className="group block">
      <div className="rounded-3xl bg-neutral-100 p-3 shadow-[inset_0_0_0_1px_rgb(0_0_0/0.04)] sm:p-4">
        <div className="relative aspect-[3/2] overflow-hidden rounded-2xl bg-white">
          {p.cover_url ? (
            <Image
              src={p.cover_url}
              alt={p.title}
              fill
              sizes="(min-width: 640px) 50vw, 100vw"
              className="object-cover transition duration-500 group-hover:scale-[1.03]"
            />
          ) : (
            <CoverFallback title={p.title} className="transition duration-500 group-hover:scale-[1.03]" />
          )}
          <span className="absolute right-4 top-4 grid size-10 place-items-center rounded-full bg-white/90 text-ink opacity-0 shadow transition group-hover:opacity-100">
            <ArrowUpRight className="size-5" />
          </span>
        </div>
      </div>
      <div className="mt-4 flex flex-wrap items-center justify-between gap-3 px-1">
        <div>
          <h3 className="text-xl text-ink">{p.title}</h3>
          <p className="text-sm text-ink/55">{p.summary}</p>
        </div>
        <div className="flex flex-wrap gap-2">
          {p.tags.map((t) => (
            <span key={t} className="rounded-full bg-neutral-100 px-3 py-1 text-xs text-ink/70">{t}</span>
          ))}
        </div>
      </div>
    </Link>
  );
}
