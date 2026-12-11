import { createNeonAuth } from "@neon/auth/next/server";

export function isAuthConfigured() {
  return Boolean(process.env.NEON_AUTH_BASE_URL && process.env.NEON_AUTH_COOKIE_SECRET);
}

let instance: ReturnType<typeof createNeonAuth> | undefined;

/** Neon Auth (Managed Better Auth), created on first use so the public site still runs before Auth is configured. */
export function getAuth() {
  instance ??= createNeonAuth({
    baseUrl: process.env.NEON_AUTH_BASE_URL!,
    cookies: { secret: process.env.NEON_AUTH_COOKIE_SECRET! },
  });
  return instance;
}
