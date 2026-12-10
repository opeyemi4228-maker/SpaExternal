/**
 * Prisma 7 keeps the connection URL here rather than in schema.prisma.
 * .env.local wins over .env, matching how Next.js resolves them.
 */
import "dotenv/config";
import { config as loadEnv } from "dotenv";
import { defineConfig } from "prisma/config";

loadEnv({ path: ".env.local", override: true, quiet: true });

export default defineConfig({
  schema: "prisma/schema.prisma",
  migrations: {
    path: "prisma/migrations",
    seed: "node prisma/seed.mjs",
  },
  datasource: {
    // Read through process.env (not env()) so `prisma generate` works without a database.
    url: process.env.DATABASE_URL ?? "",
  },
});
