import { neon } from "@neondatabase/serverless";

export function isDatabaseConfigured() {
  return Boolean(process.env.DATABASE_URL);
}

/** Neon serverless SQL client (HTTP), or null when DATABASE_URL isn't set. */
export function getSql() {
  const url = process.env.DATABASE_URL;
  return url ? neon(url) : null;
}

/** Postgres returns timestamps as Date objects; the app passes ISO strings around. */
export function serialize<T>(rows: Record<string, unknown>[]): T[] {
  return rows.map((row) => {
    const out: Record<string, unknown> = {};
    for (const [k, v] of Object.entries(row)) out[k] = v instanceof Date ? v.toISOString() : v;
    return out as T;
  });
}
