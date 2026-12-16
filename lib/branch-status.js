import "server-only";
import { cache } from "react";
import { getSetting } from "./settings";
import { BRANCHES } from "./branches";

/**
 * Branches with their live open/closed status. A branch is opened without a
 * deploy by the Setting row "branches" (written by the Internal ops platform,
 * or `npm run branch:open dental`), e.g. { "dental": { "open": true } }.
 * Without a row, the default in lib/branches.js applies.
 */
export const getBranches = cache(async () => {
  const overrides = (await getSetting("branches", {})) ?? {};
  return BRANCHES.map((b) => (typeof overrides[b.slug]?.open === "boolean" ? { ...b, open: overrides[b.slug].open } : b));
});

export async function getBranchLive(slug) {
  return (await getBranches()).find((b) => b.slug === slug);
}
