// Applies db/schema.sql to the Neon database in DATABASE_URL.
// Usage: npm run db:migrate            (reads .env.local)
//        npm run db:migrate -- --admin you@example.com   (also grants backoffice access)
import { readFileSync } from "node:fs";
import { Pool } from "@neondatabase/serverless";

const url = process.env.DATABASE_URL;
if (!url) {
  console.error("DATABASE_URL is not set. Run `neon env pull` or add it to .env.local.");
  process.exit(1);
}

const schema = readFileSync(new URL("../db/schema.sql", import.meta.url), "utf8");
const pool = new Pool({ connectionString: url });

try {
  await pool.query(schema);
  console.log("Schema applied.");

  const i = process.argv.indexOf("--admin");
  if (i !== -1 && process.argv[i + 1]) {
    await pool.query("insert into admins (email) values (lower($1)) on conflict do nothing", [process.argv[i + 1]]);
    console.log("Admin added.");
  }
} finally {
  await pool.end();
}
