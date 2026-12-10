"use server";

import { db } from "@/lib/db";
import { rateLimit } from "@/lib/rate-limit";
import { clientIp } from "@/lib/audit";

export async function checkBalanceAction(_prev, formData) {
  const ip = (await clientIp()) ?? "local";
  if (!rateLimit(`gc-balance:${ip}`, 8, 15 * 60_000).ok) return { ok: false, error: "Too many checks. Try again in a few minutes." };
  const code = String(formData.get("code") ?? "").toUpperCase().replace(/[^A-Z0-9]/g, "");
  if (code.length !== 12) return { ok: false, error: "Enter the full 12-character code from your gift card." };
  const formatted = `${code.slice(0, 4)}-${code.slice(4, 8)}-${code.slice(8)}`;
  const card = await db.giftCard.findUnique({ where: { code: formatted } });
  if (!card || !["ACTIVE", "REDEEMED", "EXPIRED"].includes(card.status)) return { ok: false, error: "We couldn't find that code. Check it and try again." };
  const expired = card.status === "EXPIRED" || card.expiresAt < new Date();
  return { ok: true, card: { code: card.code, balance: expired ? 0 : card.balance, initialValue: card.initialValue, expiresAt: card.expiresAt.toISOString(), expired } };
}
