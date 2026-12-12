import { getProfile } from "@/lib/profile";
import { assetKinds, renderAsset } from "@/lib/social/assets";
import { siteUrl } from "@/lib/notify";

export const alt = "Joseph Akaro — Software Engineer";
export const size = { width: assetKinds.preview.width, height: assetKinds.preview.height };
export const contentType = "image/png";
// Picks up profile edits within the hour.
export const revalidate = 3600;

export default async function Image() {
  return renderAsset("preview", { profile: await getProfile(), origin: siteUrl() });
}
