import "server-only";
import { db } from "./db";
import { referralCode } from "./ids";
import { normalizePhone } from "./phone";
import { notify } from "./notify";
import { getRules } from "./settings";

/**
 * Find a client by phone, then email; create one if neither matches.
 *
 * Privacy: an unauthenticated booker who types an existing client's number is
 * attached to that client (one record per person, spec §5.2), but we never
 * overwrite existing details from an unverified form — we only fill blanks.
 */
export async function findOrCreateClient({ firstName, lastName = "", phone, email, referredByCode = null, howHeard = null }, tx = db) {
  const e164 = normalizePhone(phone);
  const mail = email ? email.trim().toLowerCase() : null;

  let client = e164 ? await tx.client.findUnique({ where: { phone: e164 } }) : null;
  if (!client && mail) client = await tx.client.findUnique({ where: { email: mail } });

  if (client) {
    const patch = {};
    if (!client.email && mail && !(await tx.client.findUnique({ where: { email: mail } }))) patch.email = mail;
    if (!client.phone && e164 && !(await tx.client.findUnique({ where: { phone: e164 } }))) patch.phone = e164;
    if (!client.lastName && lastName) patch.lastName = lastName.trim();
    if (client.isDeleted) Object.assign(patch, { isDeleted: false, firstName: firstName.trim(), lastName: lastName.trim() });
    return Object.keys(patch).length ? tx.client.update({ where: { id: client.id }, data: patch }) : client;
  }

  let referredById = null;
  if (referredByCode) {
    const referrer = await tx.client.findUnique({ where: { referralCode: referredByCode.toUpperCase() } });
    referredById = referrer?.id ?? null;
  }

  const created = await tx.client.create({
    data: {
      firstName: firstName.trim(),
      lastName: lastName.trim(),
      phone: e164,
      email: mail,
      howHeard,
      referralCode: referralCode(firstName),
      referredById,
      tags: ["NEW"],
    },
  });

  if (referredById) {
    const rules = await getRules(); // cached per request; resolved before the transaction in practice
    await tx.client.update({ where: { id: created.id }, data: { storeCredit: { increment: rules.referral.reward } } });
    await tx.storeCreditTransaction.create({
      data: { clientId: created.id, amount: rules.referral.reward, reason: "REFERRAL_WELCOME", reference: referredByCode },
    });
  }
  return created;
}

/**
 * "Give ₦X, get ₦X": the referrer is rewarded once, after the friend's first
 * paid booking or order. Idempotent via the StoreCreditTransaction reference.
 */
export async function rewardReferrerIfDue(clientId) {
  const client = await db.client.findUnique({ where: { id: clientId }, include: { referredBy: true } });
  if (!client?.referredBy) return;
  const reference = `REFERRAL:${client.id}`;
  const already = await db.storeCreditTransaction.findFirst({ where: { reference } });
  if (already) return;
  const rules = await getRules();
  await db.$transaction([
    db.client.update({ where: { id: client.referredBy.id }, data: { storeCredit: { increment: rules.referral.reward } } }),
    db.storeCreditTransaction.create({
      data: { clientId: client.referredBy.id, amount: rules.referral.reward, reason: "REFERRAL_REWARD", reference },
    }),
  ]);
  await notify({
    template: "referral_reward",
    vars: { friend: client.firstName, amount: rules.referral.reward },
    to: { phone: client.referredBy.phone, email: client.referredBy.email },
    clientId: client.referredBy.id,
  });
}

/** Active membership (for member pricing), or null. */
export async function activeMembership(clientId, tx = db) {
  if (!clientId) return null;
  return tx.subscription.findFirst({
    where: { clientId, status: "ACTIVE" },
    include: { plan: true },
    orderBy: { createdAt: "desc" },
  });
}

export async function validIntakeForm(clientId) {
  if (!clientId) return null;
  return db.intakeForm.findFirst({
    where: { clientId, expiresAt: { gt: new Date() } },
    orderBy: { signedAt: "desc" },
  });
}
