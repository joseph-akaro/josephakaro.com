import { getPost, readingTime } from "@/lib/content";
import { getProfile } from "@/lib/profile";
import { articleFromPost, assetKinds, renderAsset } from "@/lib/social/assets";
import { siteUrl } from "@/lib/notify";

export const alt = "Blog post by Joseph Akaro";
export const size = { width: assetKinds["post-landscape"].width, height: assetKinds["post-landscape"].height };
export const contentType = "image/png";
export const revalidate = 3600;

export default async function Image({ params }: { params: Promise<{ slug: string }> }) {
  const [post, profile] = await Promise.all([getPost((await params).slug), getProfile()]);
  if (!post) return renderAsset("preview", { profile, origin: siteUrl() });
  return renderAsset("post-landscape", { profile, article: articleFromPost(post, readingTime(post.content)), origin: siteUrl() });
}
