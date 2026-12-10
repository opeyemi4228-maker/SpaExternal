/**
 * One-time codes for client login (spec §6.3 step 4, §13 /auth/client/otp).
 * 6 digits, hashed at rest, 10-minute expiry, 5 attempts, and per-target and
 * per-IP hourly limits enforced in the database (so they hold across servers).
 */
import "server-only";
import { randomInt } from "node:crypto";
import { db } from "./db";
import { hmac, safeEqual } from "./crypto";
import { normalizePhone } from "./phone";
import { notify, channelConfigured } from "./notify";
import { addMinutes, HOUR } from "./time";

const MAX_PER_TARGET_PER_HOUR = 5;
const MAX_PER_IP_PER_HOUR = 20;
const MAX_ATTEMPTS = 5;

export function parseTarget(input) {
  const v = String(input ?? "").trim();
  if (v.includes("@")) {
    const email = v.toLowerCase();
    return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email) ? { kind: "email", value: email } : null;
  }
  const phone = normalizePhone(v);
  return phone ? { kind: "phone", value: phone } : null;
}

export async function sendOtp(input, ip) {
  const target = parseTarget(input);
  if (!target) return { ok: false, error: "Enter a valid Nigerian phone number or email address." };

  const since = new Date(Date.now() - HOUR);
  const [byTarget, byIp] = await Promise.all([
    db.otpCode.count({ where: { target: target.value, createdAt: { gt: since } } }),
    ip ? db.otpCode.count({ where: { ip, createdAt: { gt: since } } }) : 0,
  ]);
  if (byTarget >= MAX_PER_TARGET_PER_HOUR || byIp >= MAX_PER_IP_PER_HOUR) {
    return { ok: false, error: "Too many codes requested. Please wait a little and try again." };
  }

  const code = String(randomInt(0, 1_000_000)).padStart(6, "0");
  await db.otpCode.create({ data: { target: target.value, codeHash: hmac(`otp:${target.value}:${code}`), ip, expiresAt: addMinutes(new Date(), 10) } });
  await notify({
    template: "otp",
    vars: { code },
    to: target.kind === "email" ? { email: target.value } : { phone: target.value },
    channels: target.kind === "email" ? ["EMAIL"] : [channelConfigured("WHATSAPP") || !channelConfigured("SMS") ? "WHATSAPP" : "SMS"],
  });

  const devVisible = process.env.NODE_ENV !== "production" && !channelConfigured(target.kind === "email" ? "EMAIL" : "WHATSAPP") && !channelConfigured("SMS");
  return { ok: true, target, devCode: devVisible ? code : undefined };
}

export async function verifyOtp(input, code) {
  const target = parseTarget(input);
  if (!target || !/^\d{6}$/.test(String(code ?? "").trim())) return { ok: false, error: "Enter the 6-digit code." };
  const row = await db.otpCode.findFirst({
    where: { target: target.value, usedAt: null, expiresAt: { gt: new Date() } },
    orderBy: { createdAt: "desc" },
  });
  if (!row) return { ok: false, error: "That code has expired. Request a new one." };
  if (row.attempts >= MAX_ATTEMPTS) return { ok: false, error: "Too many attempts. Request a new code." };
  if (!safeEqual(row.codeHash, hmac(`otp:${target.value}:${String(code).trim()}`))) {
    await db.otpCode.update({ where: { id: row.id }, data: { attempts: { increment: 1 } } });
    return { ok: false, error: "That code isn't right. Check and try again." };
  }
  await db.otpCode.update({ where: { id: row.id }, data: { usedAt: new Date() } });
  return { ok: true, target };
}
