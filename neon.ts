// Neon infrastructure for the portfolio. Apply with `neon deploy` (pulls env into .env.local).
import { defineConfig } from "@neon/config/v1";

export default defineConfig({
  // Managed Better Auth: backoffice login.
  auth: true,
  buckets: {
    // Project screenshots and blog covers; anyone can read, only the server writes.
    media: { access: "public_read" },
  },
});
