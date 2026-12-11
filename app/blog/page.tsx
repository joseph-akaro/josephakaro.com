import type { Metadata } from "next";
import Image from "next/image";
import Link from "next/link";
import { ArrowUpRight } from "lucide-react";
import { formatDate, getPosts, readingTime } from "@/lib/content";
import { CoverFallback } from "@/components/ProjectCard";
import PageShell from "@/components/site/PageShell";
import { Kicker, SectionTitle } from "@/components/site/Shared";

// Backoffice saves refresh pages instantly; this also picks up edits made directly in Supabase.
export const revalidate = 600;

export const metadata: Metadata = {
  title: "Blog · Joseph Akaro",
  description: "Notes on software engineering, backend systems and research.",
};

export default async function BlogPage() {
  const posts = await getPosts();
  const [lead, ...rest] = posts;

  return (
    <PageShell>
      <section className="mx-auto max-w-6xl px-6 pb-24 sm:px-10">
        <div className="text-center">
          <Kicker>Journal</Kicker>
          <SectionTitle className="mt-2">
            Notes &amp; <span className="text-ink/35">thoughts</span>
          </SectionTitle>
          <p className="mx-auto mt-5 max-w-xl text-sm leading-relaxed text-ink/60">
            Writing on software engineering, backend systems, and what I learn coordinating research.
          </p>
        </div>

        {!lead ? (
          <div className="mx-auto mt-16 max-w-md rounded-3xl bg-neutral-100 p-10 text-center">
            <p className="font-serif text-2xl italic text-ink">First posts coming soon</p>
            <p className="mt-2 text-sm text-ink/55">Check back shortly.</p>
          </div>
        ) : (
          <>
            {/* Latest post, featured */}
            <Link href={`/blog/${lead.slug}`} className="group mt-16 grid gap-8 rounded-[2rem] bg-neutral-100 p-3 sm:p-4 md:grid-cols-2 md:items-center">
              <div className="relative aspect-[3/2] overflow-hidden rounded-3xl bg-white">
                {lead.cover_url ? (
                  <Image src={lead.cover_url} alt={lead.title} fill sizes="(min-width: 768px) 50vw, 100vw" className="object-cover transition duration-500 group-hover:scale-[1.03]" />
                ) : (
                  <CoverFallback title={lead.title.split(" ").slice(0, 3).join(" ")} />
                )}
              </div>
              <div className="p-4 md:pr-10">
                <p className="text-xs uppercase tracking-widest text-ink/45">
                  Latest · {formatDate(lead.published_at)} · {readingTime(lead.content)} min read
                </p>
                <h2 className="mt-3 text-3xl tracking-tight text-ink sm:text-4xl">{lead.title}</h2>
                <p className="mt-4 text-ink/60">{lead.excerpt}</p>
                <span className="mt-6 inline-flex items-center gap-2 text-sm text-ink">
                  Read article <ArrowUpRight className="size-4 transition group-hover:translate-x-0.5 group-hover:-translate-y-0.5" />
                </span>
              </div>
            </Link>

            {rest.length > 0 && (
              <ul className="mt-14 border-t border-black/10">
                {rest.map((post) => (
                  <li key={post.id}>
                    <Link href={`/blog/${post.slug}`} className="group grid gap-2 border-b border-black/10 py-7 sm:grid-cols-[10rem_1fr_auto] sm:items-baseline sm:gap-8">
                      <span className="text-sm text-ink/45">{formatDate(post.published_at)}</span>
                      <div>
                        <h3 className="text-2xl tracking-tight text-ink transition group-hover:text-ink/70">{post.title}</h3>
                        <p className="mt-1 text-sm text-ink/55">{post.excerpt}</p>
                      </div>
                      <span className="text-sm text-ink/45">{readingTime(post.content)} min</span>
                    </Link>
                  </li>
                ))}
              </ul>
            )}
          </>
        )}
      </section>
    </PageShell>
  );
}
