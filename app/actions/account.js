"use server";

import { redirect } from "next/navigation";
import { revalidatePath } from "next/cache";
import { cookies } from "next/headers";
import { z } from "zod";
import { db } from "@/lib/db";
import { sendOtp, verifyOtp, parseTarget } from "@/lib/otp";
import { startClientSession, endClientSession, getCurrentClient } from "@/lib/session";
import { findOrCreateClient } from "@/lib/clients";
import { startMembership, pauseMembership, resumeMembership, cancelMembership, MembershipError } from "@/lib/memberships";
import { clientIp, audit } from "@/lib/audit";
import { rateLimit } from "@/lib/rate-limit";

/** Only same-site relative paths are allowed as post-login destinations. */
const safeNext = (n) => (typeof n === "string" && n.startsWith("/") && !n.startsWith("//") && !n.startsWith("/\\") ? n : "/account");

async function findClient(target) {
  const where = target.kind === "email" ? { email: target.value } : { phone: target.value };
  const c = await db.client.findUnique({ where });
  return c && !c.isDeleted ? c : null;
}

/** Step 1: send a 6-digit code to a phone (WhatsApp/SMS) or email. */
export async function requestCodeAction(_prev, formData) {
  const ip = (await clientIp()) ?? "local";
  if (!rateLimit(`otp:${ip}`, 10, 10 * 60_000).ok) return { step: "contact", error: "Too many attempts. Please wait a few minutes." };
  const contact = String(formData.get("contact") ?? "").trim();
  const res = await sendOtp(contact, ip);
  if (!res.ok) return { step: "contact", contact, error: res.error };
  const existing = await findClient(res.target);
  return { step: "code", contact, channel: res.target.kind, isNew: !existing, devCode: res.devCode, next: safeNext(formData.get("next")) };
}

/** Step 2: verify the code, create the account if it's new, start the session. */
export async function verifyCodeAction(prev, formData) {
  const contact = String(formData.get("contact") ?? prev?.contact ?? "");
  const code = String(formData.get("code") ?? "").replace(/\s/g, "");
  // Echo typed names back: React resets the form after each action, and a mistyped code shouldn't cost the name.
  const keep = { ...prev, step: "code", contact, firstName: String(formData.get("firstName") ?? ""), lastName: String(formData.get("lastName") ?? "") };
  const target = parseTarget(contact);
  if (!target) return { ...keep, step: "contact", error: "Enter a valid phone number or email." };

  let client = await findClient(target);
  const firstName = String(formData.get("firstName") ?? "").trim();
  if (!client && firstName.length < 2) return { ...keep, error: "Please tell us your first name." };

  const v = await verifyOtp(contact, code);
  if (!v.ok) return { ...keep, error: v.error };

  if (!client) {
    const ref = (await cookies()).get("rs_ref")?.value ?? null;
    client = await findOrCreateClient({
      firstName,
      lastName: String(formData.get("lastName") ?? ""),
      phone: target.kind === "phone" ? target.value : null,
      email: target.kind === "email" ? target.value : null,
      referredByCode: ref,
    });
  }
  await startClientSession(client.id);
  await audit({ actorType: "CLIENT", actorId: client.id, action: "LOGIN", entity: "Client", entityId: client.id });
  revalidatePath("/", "layout");
  redirect(safeNext(formData.get("next") ?? prev?.next));
}

export async function signOutAction() {
  await endClientSession();
  revalidatePath("/", "layout");
  redirect("/");
}

const profileSchema = z.object({
  firstName: z.string().trim().min(1, "Add your first name").max(60),
  lastName: z.string().trim().max(60).optional().or(z.literal("")),
  email: z.string().trim().email("Enter a valid email").optional().or(z.literal("")),
  whatsapp: z.string().optional(),
  emailOptIn: z.string().optional(),
});

export async function updateProfileAction(_prev, formData) {
  const client = await getCurrentClient();
  if (!client) return { ok: false, error: "Please sign in again." };
  const parsed = profileSchema.safeParse(Object.fromEntries(formData));
  if (!parsed.success) return { ok: false, errors: z.flattenError(parsed.error).fieldErrors };
  const d = parsed.data;
  const email = d.email ? d.email.toLowerCase() : null;
  if (email && email !== client.email) {
    const taken = await db.client.findUnique({ where: { email } });
    if (taken && taken.id !== client.id) return { ok: false, errors: { email: ["That email belongs to another account. Sign in with it instead, or contact us to merge."] } };
  }
  await db.client.update({
    where: { id: client.id },
    data: {
      firstName: d.firstName,
      lastName: d.lastName ?? "",
      email: email ?? client.email,
      marketingConsent: { whatsapp: d.whatsapp === "on", email: d.emailOptIn === "on", sms: false, updatedAt: new Date().toISOString() },
    },
  });
  revalidatePath("/account");
  return { ok: true };
}

// ─── Memberships ───

export async function joinMembershipAction(planSlug, email = null) {
  let client = await getCurrentClient();
  if (!client) redirect(`/login?next=${encodeURIComponent("/memberships")}`);
  // Phone-only accounts add an email here: Paystack needs one for renewal receipts.
  if (!client.email && email) {
    const mail = String(email).trim().toLowerCase();
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(mail)) return { ok: false, error: "Enter a valid email address." };
    const taken = await db.client.findUnique({ where: { email: mail } });
    if (taken && taken.id !== client.id) return { ok: false, error: "That email belongs to another account. Sign in with it instead." };
    client = await db.client.update({ where: { id: client.id }, data: { email: mail } });
  }
  let res;
  try {
    res = await startMembership({ client, planSlug: String(planSlug) });
  } catch (err) {
    if (err instanceof MembershipError) return { ok: false, error: err.message };
    console.error("[membership]", err);
    return { ok: false, error: "We couldn't start your membership. Please try again." };
  }
  redirect(res.payUrl);
}

async function membershipChange(fn) {
  const client = await getCurrentClient();
  if (!client) return { ok: false, error: "Please sign in again." };
  try {
    const result = await fn(client.id);
    revalidatePath("/account/membership");
    revalidatePath("/account");
    return { ok: true, result: result instanceof Date ? result.toISOString() : null };
  } catch (err) {
    if (err instanceof MembershipError) return { ok: false, error: err.message };
    throw err;
  }
}

export async function pauseMembershipAction(days) {
  return membershipChange((id) => pauseMembership(id, days));
}
export async function resumeMembershipAction() {
  return membershipChange((id) => resumeMembership(id));
}
export async function cancelMembershipAction() {
  return membershipChange((id) => cancelMembership(id));
}
