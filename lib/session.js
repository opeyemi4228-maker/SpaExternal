import "server-only";
import { cookies } from "next/headers";
import { SignJWT, jwtVerify } from "jose";
import { cache } from "react";
import { db } from "./db";

const CLIENT_COOKIE = "rs_session";
const STAFF_COOKIE = "rs_staff";

function key() {
  const s = process.env.SESSION_SECRET;
  if (!s) throw new Error("SESSION_SECRET is not set.");
  return new TextEncoder().encode(s);
}

async function sign(payload, maxAgeSec) {
  return new SignJWT(payload)
    .setProtectedHeader({ alg: "HS256" })
    .setIssuedAt()
    .setExpirationTime(`${maxAgeSec}s`)
    .sign(key());
}

async function read(token, aud) {
  if (!token) return null;
  try {
    const { payload } = await jwtVerify(token, key(), { algorithms: ["HS256"] });
    return payload.aud === aud ? payload : null;
  } catch {
    return null;
  }
}

const cookieOpts = (maxAge) => ({
  httpOnly: true,
  secure: process.env.NODE_ENV === "production",
  sameSite: "lax",
  path: "/",
  maxAge,
});

// ─── Clients ───
const CLIENT_MAX_AGE = 60 * 60 * 24 * 30;

export async function startClientSession(clientId) {
  const jar = await cookies();
  jar.set(CLIENT_COOKIE, await sign({ sub: clientId, aud: "client" }, CLIENT_MAX_AGE), cookieOpts(CLIENT_MAX_AGE));
}

export async function endClientSession() {
  (await cookies()).delete(CLIENT_COOKIE);
}

export const getClientId = cache(async () => {
  const payload = await read((await cookies()).get(CLIENT_COOKIE)?.value, "client");
  return payload?.sub ?? null;
});

export const getCurrentClient = cache(async () => {
  const id = await getClientId();
  if (!id) return null;
  const client = await db.client.findUnique({ where: { id } });
  return client && !client.isDeleted ? client : null;
});

// ─── Staff (website admin) ───
const STAFF_MAX_AGE = 60 * 60 * 12;

export async function startStaffSession(staff) {
  const jar = await cookies();
  jar.set(STAFF_COOKIE, await sign({ sub: staff.id, role: staff.role, aud: "staff" }, STAFF_MAX_AGE), {
    ...cookieOpts(STAFF_MAX_AGE),
    sameSite: "strict",
  });
}

export async function endStaffSession() {
  (await cookies()).delete(STAFF_COOKIE);
}

export const getCurrentStaff = cache(async () => {
  const payload = await read((await cookies()).get(STAFF_COOKIE)?.value, "staff");
  if (!payload?.sub) return null;
  const staff = await db.staff.findUnique({ where: { id: payload.sub } });
  return staff?.isActive ? staff : null;
});

/** Which admin areas each role may use (spec §4.1 — Content Editor vs desk/manager/owner). */
export const ADMIN_ACCESS = {
  OWNER: ["dashboard", "orders", "bookings", "content", "products", "promotions", "reviews", "enquiries", "messages"],
  MANAGER: ["dashboard", "orders", "bookings", "content", "products", "promotions", "reviews", "enquiries", "messages"],
  FRONT_DESK: ["dashboard", "orders", "bookings", "enquiries"],
  CONTENT_EDITOR: ["dashboard", "content", "products", "promotions", "reviews"],
  INVENTORY: ["dashboard", "orders"],
  ACCOUNTANT: ["dashboard", "orders", "bookings"],
};

export function canAccess(staff, area) {
  return Boolean(staff && ADMIN_ACCESS[staff.role]?.includes(area));
}
