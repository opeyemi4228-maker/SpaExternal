/**
 * Open or close an ESB branch on the website without a deploy.
 *
 *   npm run branch:open dental     # the Dental page switches to booking
 *   npm run branch:close dental    # back to "opening soon"
 *
 * Writes the Setting row "branches"; pages pick it up within five minutes.
 */
import "dotenv/config";
import { config as loadEnv } from "dotenv";
import { PrismaPg } from "@prisma/adapter-pg";
import { PrismaClient } from "../lib/generated/prisma/index.js";
import { BRANCHES } from "../lib/branches.js";

loadEnv({ path: ".env.local", override: true, quiet: true });

const [action, slug] = process.argv.slice(2);
if (!["open", "close"].includes(action) || !BRANCHES.some((b) => b.slug === slug)) {
  console.error(`Usage: npm run branch:open|branch:close <${BRANCHES.map((b) => b.slug).join("|")}>`);
  process.exit(1);
}

const db = new PrismaClient({ adapter: new PrismaPg({ connectionString: process.env.DATABASE_URL }) });
const row = await db.setting.findUnique({ where: { key: "branches" } });
const value = { ...(row?.value ?? {}), [slug]: { open: action === "open" } };
await db.setting.upsert({ where: { key: "branches" }, create: { key: "branches", value }, update: { value } });
console.log(`${slug} is now ${action === "open" ? "open" : "opening soon"} on the website.`);
await db.$disconnect();
