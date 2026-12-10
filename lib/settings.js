import "server-only";
import { cache } from "react";
import { db } from "./db";
import { mergeRules } from "./rules";

/** Rules with DB overrides applied (Setting rows keyed "rules.<section>"). */
export const getRules = cache(async () => {
  const rows = await db.setting.findMany({ where: { key: { startsWith: "rules." } } });
  return mergeRules(Object.fromEntries(rows.map((r) => [r.key.slice(6), r.value])));
});

/** The branch the website books into (single-branch today, multi-branch ready). */
export const getBranch = cache(async () => {
  const branch = await db.branch.findFirst({ where: { isActive: true }, orderBy: { createdAt: "asc" } });
  if (!branch) throw new Error("No active branch. Run `npm run db:seed`.");
  return branch;
});

export const getSetting = cache(async (key, fallback = null) => {
  const row = await db.setting.findUnique({ where: { key } });
  return row?.value ?? fallback;
});
