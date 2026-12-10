/**
 * Prisma client singleton (survives Next.js hot reloads). Server only.
 */
import { PrismaPg } from "@prisma/adapter-pg";
import { PrismaClient } from "./generated/prisma/index.js";

const globalForPrisma = globalThis;

function createClient() {
  const connectionString = process.env.DATABASE_URL;
  if (!connectionString) {
    throw new Error("DATABASE_URL is not set. Copy .env.example to .env.local.");
  }
  // DB_POOL_MAX=1 for the local PGlite server (it can't interleave concurrent
  // extended-protocol sessions). Real Postgres/Neon: leave unset (pg default 10).
  const max = process.env.DB_POOL_MAX ? Number(process.env.DB_POOL_MAX) : undefined;
  return new PrismaClient({ adapter: new PrismaPg({ connectionString, ...(max ? { max } : {}) }) });
}

export const db = globalForPrisma.__spaPrisma ?? createClient();
if (process.env.NODE_ENV !== "production") globalForPrisma.__spaPrisma = db;

export * from "./generated/prisma/index.js";
