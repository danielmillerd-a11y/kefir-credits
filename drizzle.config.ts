import { defineConfig } from "drizzle-kit";

// Load .env when it exists (on your computer). On Vercel the variables are already set.
try {
  process.loadEnvFile();
} catch {}

export default defineConfig({
  schema: "./src/db/schema.ts",
  out: "./drizzle",
  dialect: "postgresql",
  dbCredentials: { url: process.env.DATABASE_URL! },
});
