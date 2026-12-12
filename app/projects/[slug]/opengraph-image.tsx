import { getProject } from "@/lib/content";
import { getProfile } from "@/lib/profile";
import { articleFromProject, assetKinds, renderAsset } from "@/lib/social/assets";
import { siteUrl } from "@/lib/notify";

export const alt = "Project by Joseph Akaro";
export const size = { width: assetKinds["project-landscape"].width, height: assetKinds["project-landscape"].height };
export const contentType = "image/png";
export const revalidate = 3600;

export default async function Image({ params }: { params: Promise<{ slug: string }> }) {
  const [project, profile] = await Promise.all([getProject((await params).slug), getProfile()]);
  if (!project) return renderAsset("preview", { profile, origin: siteUrl() });
  return renderAsset("project-landscape", { profile, article: articleFromProject(project), origin: siteUrl() });
}
