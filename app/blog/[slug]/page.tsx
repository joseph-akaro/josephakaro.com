import type { Metadata } from "next";
import Image from "next/image";
import Link from "next/link";
import { notFound } from "next/navigation";
import { ArrowLeft } from "lucide-react";
import { formatDate, getPost, readingTime } from "@/lib/content";
import { Markdown } from "@/lib/markdown";
import PageShell from "@/components/site/PageShell";

type Props = { params: Promise<{ slug: string }> };

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const post = await getPost((await params).slug);
  if (!post) return { title: "Post not found · Joseph Akaro" };
  return {
    title: `${post.title} · Joseph Akaro`,
    description: post.excerpt,
    // The link-preview image comes from ./opengraph-image.tsx.
    openGraph: { type: "article", publishedTime: post.published_at ?? undefined },
  };
}

export default async function BlogPostPage({ params }: Props) {
  const post = await getPost((await params).slug);
  if (!post) notFound();

  return (
    <PageShell>
      <article className="mx-auto max-w-3xl px-6 pb-24 sm:px-10">
        <Link href="/blog" className="inline-flex items-center gap-2 text-sm text-ink/60 transition hover:text-ink">
          <ArrowLeft className="size-4" /> All posts
        </Link>

        <header className="mt-10 text-center">
          <p className="text-xs uppercase tracking-widest text-ink/45">
            {formatDate(post.published_at)} · {readingTime(post.content)} min read
          </p>
          <h1 className="mt-4 text-4xl leading-tight tracking-tight text-ink sm:text-6xl">{post.title}</h1>
          {post.excerpt && <p className="mx-auto mt-5 max-w-xl font-serif text-xl italic text-ink/60">{post.excerpt}</p>}
          {post.tags.length > 0 && (
            <div className="mt-6 flex flex-wrap justify-center gap-2">
              {post.tags.map((t) => (
                <span key={t} className="rounded-full bg-neutral-100 px-3 py-1 text-xs text-ink/70">{t}</span>
              ))}
            </div>
          )}
        </header>

        {post.cover_url && (
          <div className="relative mt-12 aspect-[16/9] overflow-hidden rounded-3xl bg-neutral-100">
            <Image src={post.cover_url} alt={post.title} fill priority sizes="(min-width: 768px) 768px, 100vw" className="object-cover" />
          </div>
        )}

        <Markdown source={post.content} className="prose-site mt-12" />

        <footer className="mt-16 flex items-center justify-between gap-4 border-t border-black/10 pt-8">
          <div>
            <p className="text-ink">Joseph Akaro</p>
            <p className="text-sm text-ink/50">Software Engineer · Research Coordinator</p>
          </div>
          <Link href="/blog" className="rounded-full border border-black/10 px-4 py-2 text-sm text-ink transition hover:bg-neutral-100">
            More posts
          </Link>
        </footer>
      </article>
    </PageShell>
  );
}
