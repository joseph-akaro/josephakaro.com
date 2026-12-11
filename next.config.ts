import type { NextConfig } from "next";

// Covers uploaded from the backoffice live in Neon Object Storage (public-read "media" bucket).
const storage = process.env.AWS_ENDPOINT_URL_S3 ? new URL(process.env.AWS_ENDPOINT_URL_S3) : null;

const nextConfig: NextConfig = {
  images: {
    remotePatterns: storage
      ? [{ protocol: storage.protocol.replace(":", "") as "https" | "http", hostname: storage.hostname, pathname: "/media/**" }]
      : [],
  },
  experimental: {
    // Allow cover image uploads through server actions (default limit is 1 MB).
    serverActions: { bodySizeLimit: "8mb" },
  },
};

export default nextConfig;
