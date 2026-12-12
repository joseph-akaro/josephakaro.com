import { Download } from "lucide-react";
import { requireAdmin } from "@/lib/admin";
import { assetKinds, type AssetKind } from "@/lib/social/assets";

type Row = { slug: string; title: string; published: boolean };

function Asset({ kind, slug, title }: { kind: AssetKind; slug?: string; title?: string }) {
  const { width, height, label, use } = assetKinds[kind];
  const src = `/dashboard/social/render?kind=${kind}${slug ? `&slug=${encodeURIComponent(slug)}` : ""}`;
  return (
    <figure className="flex flex-col overflow-hidden rounded-2xl border border-black/5 bg-white">
      <div className="flex items-center justify-center bg-neutral-100 p-3">
        {/* Rendered on request, so a plain img: next/image would try to optimise it. */}
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img src={src} alt={title ? `${label} for ${title}` : label} width={width} height={height} loading="lazy" className="h-auto w-full rounded-lg shadow-sm" />
      </div>
      <figcaption className="flex flex-1 items-start justify-between gap-3 p-4">
        <div className="min-w-0">
          <p className="font-medium">
            {label} <span className="text-sm font-normal text-ink/45">{width}×{height}</span>
          </p>
          <p className="mt-1 text-sm text-ink/55">{use}</p>
        </div>
        <a
          href={`${src}&download=1`}
          download
          className="inline-flex shrink-0 items-center gap-1.5 rounded-full bg-ink px-3.5 py-2 text-sm text-white transition hover:bg-ink/85"
        >
          <Download className="size-4" /> PNG
        </a>
      </figcaption>
    </figure>
  );
}

function Section({ title, note, children }: { title: string; note?: string; children: React.ReactNode }) {
  return (
    <section className="mt-12">
      <h2 className="text-xl tracking-tight">{title}</h2>
      {note && <p className="mt-1 text-sm text-ink/55">{note}</p>}
      <div className="mt-5">{children}</div>
    </section>
  );
}

function Entries({ rows, type }: { rows: Row[]; type: "post" | "project" }) {
  if (rows.length === 0) return <p className="text-sm text-ink/50">Nothing here yet.</p>;
  return (
    <div className="space-y-10">
      {rows.map((r) => (
        <div key={r.slug}>
          <p className="mb-3 flex flex-wrap items-center gap-2 font-medium">
            {r.title}
            {!r.published && <span className="rounded-full bg-amber-100 px-2 py-0.5 text-xs font-normal text-amber-800">Draft</span>}
          </p>
          <div className="grid gap-5 lg:grid-cols-[1.7fr_1fr]">
            <Asset kind={`${type}-landscape`} slug={r.slug} title={r.title} />
            <Asset kind={`${type}-square`} slug={r.slug} title={r.title} />
          </div>
        </div>
      ))}
    </div>
  );
}

export default async function SocialPage() {
  const { sql } = await requireAdmin();
  const [posts, projects] = await Promise.all([
    sql`select slug, title, published from posts order by published desc, coalesce(published_at, created_at) desc`,
    sql`select slug, title, published from projects order by published desc, sort_order, created_at desc`,
  ]);

  return (
    <div className="mx-auto max-w-6xl">
      <h1 className="text-3xl tracking-tight">Social assets</h1>
      <p className="mt-2 max-w-2xl text-ink/60">
        Images sized for each platform, made from your profile, posts and projects. Edit those and the images follow.
      </p>

      <Section title="Profile">
        <div className="grid gap-5 lg:grid-cols-2">
          <Asset kind="linkedin-banner" />
          <Asset kind="x-header" />
          <Asset kind="preview" />
          <div className="max-w-xs">
            <Asset kind="avatar" />
          </div>
        </div>
      </Section>

      <Section title="Blog posts" note="Drafts are included, so the image is ready when you publish.">
        <Entries rows={posts as Row[]} type="post" />
      </Section>

      <Section title="Projects">
        <Entries rows={projects as Row[]} type="project" />
      </Section>
    </div>
  );
}
