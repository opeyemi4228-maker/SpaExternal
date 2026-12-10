import "server-only";
import { headers } from "next/headers";
import { db } from "./db";

export async function clientIp() {
  try {
    const h = await headers();
    return h.get("x-forwarded-for")?.split(",")[0].trim() || h.get("x-real-ip") || null;
  } catch {
    return null;
  }
}

/** Write an audit entry. Never throws — auditing must not break the action it records. */
export async function audit({ actorType = "SYSTEM", actorId = null, action, entity, entityId = null, before = null, after = null }, tx = db) {
  try {
    await tx.auditLog.create({
      data: { actorType, actorId, action, entity, entityId, before, after, ip: await clientIp() },
    });
  } catch (err) {
    console.error("[audit] failed", action, err.message);
  }
}
