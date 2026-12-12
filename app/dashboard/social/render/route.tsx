import { NextResponse, type NextRequest } from "next/server";
import { requireAdmin } from "@/lib/admin";
import { readingTime, type Post, type Project } from "@/lib/content";
import { serialize } from "@/lib/db";
import { getProfile } from "@/lib/profile";
import { articleFromPost, articleFromProject, assetKinds, renderAsset, type Article, type AssetKind } from "@/lib/social/assets";

/**
 * Renders one social image for the backoffice, drafts included.
 * ?kind=linkedin-banner | post-square&slug=… ; add &download=1 to save it as a file.
 */
export async function GET(request: NextRequest) {
  const { sql } = await requireAdmin();
  const params = request.nextUrl.searchParams;
  const kind = params.get("kind") as AssetKind;
  if (!(kind in assetKinds)) return NextResponse.json({ error: "Unknown kind" }, { status: 400 });

  const slug = params.get("slug") ?? "";
  let article: Article | undefined;
  if (kind.startsWith("post-")) {
    const [post] = serialize<Post>(await sql`select * from posts where slug = ${slug} limit 1`);
    if (!post) return NextResponse.json({ error: "Post not found" }, { status: 404 });
    article = articleFromPost(post, readingTime(post.content));
  } else if (kind.startsWith("project-")) {
    const [project] = serialize<Project>(await sql`select * from projects where slug = ${slug} limit 1`);
    if (!project) return NextResponse.json({ error: "Project not found" }, { status: 404 });
    article = articleFromProject(project);
  }

  const { width, height } = assetKinds[kind];
  const name = `joseph-akaro-${slug ? `${slug}-` : ""}${kind}-${width}x${height}.png`;
  return renderAsset(kind, {
    profile: await getProfile(),
    article,
    origin: request.nextUrl.origin,
    headers: {
      "Cache-Control": "private, no-store",
      ...(params.has("download") ? { "Content-Disposition": `attachment; filename="${name}"` } : {}),
    },
  });
}
