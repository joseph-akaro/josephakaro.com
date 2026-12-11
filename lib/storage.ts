import { PutObjectCommand, S3Client } from "@aws-sdk/client-s3";

/** Public-read Neon Object Storage bucket declared in neon.ts. */
const BUCKET = "media";

export function isStorageConfigured() {
  return Boolean(process.env.AWS_ENDPOINT_URL_S3 && process.env.AWS_ACCESS_KEY_ID && process.env.AWS_SECRET_ACCESS_KEY);
}

/** Uploads an image and returns its public URL. Each upload gets a new key, so caches never serve stale files. */
export async function uploadImage(file: File, key: string) {
  // Credentials, endpoint and region come from the AWS_* vars Neon injects; Neon requires path-style URLs.
  const s3 = new S3Client({ forcePathStyle: true });
  await s3.send(
    new PutObjectCommand({
      Bucket: BUCKET,
      Key: key,
      Body: new Uint8Array(await file.arrayBuffer()),
      ContentType: file.type,
      CacheControl: "public, max-age=31536000, immutable",
    }),
  );
  return `${process.env.AWS_ENDPOINT_URL_S3!.replace(/\/$/, "")}/${BUCKET}/${key}`;
}
