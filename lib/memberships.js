/**
 * Memberships (spec §5.8, §8.7, §9.4).
 *
 * First payment goes through Paystack checkout; the reusable card authorisation
 * it returns is kept and renewals are charged by /api/cron/maintenance with
 * charge_authorization. Owning the renewal loop (rather than Paystack Plans)
 * lets the spa apply its own rules: retry after 3 days, pause after a 7-day
 * grace period, minimum 3-month term, up to 1 month's pause per year, and
 * monthly credits that roll over one month then expire.
 */
import "server-only";
import { db } from "./db";
import { getRules } from "./settings";
import { paymentRef } from "./ids";
import { addDays, DAY } from "./time";
import { notify } from "./notify";
import * as paystack from "./payments/paystack";
import { audit } from "./audit";

export class MembershipError extends Error {}

function addMonths(date, n) {
  const d = new Date(date);
  d.setUTCMonth(d.getUTCMonth() + n);
  return d;
}

export async function startMembership({ client, planSlug }) {
  const plan = await db.membershipPlan.findUnique({ where: { slug: planSlug } });
  if (!plan?.isActive) throw new MembershipError("That membership isn't available.");
  const existing = await db.subscription.findFirst({ where: { clientId: client.id, status: { in: ["ACTIVE", "PAST_DUE", "PAUSED"] } } });
  if (existing) throw new MembershipError("You already have a membership. Manage it from your account.");
  if (!client.email) throw new MembershipError("Please add an email address to your account first — Paystack sends receipts there.");

  // Abandoned PENDING subscriptions are reused rather than piling up.
  const sub =
    (await db.subscription.findFirst({ where: { clientId: client.id, planId: plan.id, status: "PENDING" } })) ??
    (await db.subscription.create({ data: { clientId: client.id, planId: plan.id, status: "PENDING" } }));
  const payment = await db.payment.create({
    data: {
      ref: paymentRef("MB"),
      provider: paystack.isLive() ? "PAYSTACK" : "TEST",
      purpose: "MEMBERSHIP",
      amount: plan.price,
      subscriptionId: sub.id,
      email: client.email,
    },
  });
  const { url } = await paystack.initialize({
    ref: payment.ref,
    amount: plan.price,
    email: client.email,
    callbackUrl: `${process.env.NEXT_PUBLIC_SITE_URL}/payments/callback`,
    metadata: { purpose: "MEMBERSHIP", plan: plan.slug },
  });
  return { payUrl: url };
}

/** Add a period's included credits. Unused credits roll over one month, then expire. */
async function grantCredits(tx, sub, periodEnd) {
  const included = Array.isArray(sub.plan.includedCredits) ? sub.plan.includedCredits : [];
  for (const { serviceId, quantity } of included) {
    const service = await tx.service.findUnique({ where: { id: serviceId } });
    if (!service) continue;
    await tx.clientCredit.create({
      data: {
        clientId: sub.clientId,
        serviceId,
        subscriptionId: sub.id,
        source: "MEMBERSHIP",
        total: quantity,
        remaining: quantity,
        unitValue: service.price,
        expiresAt: addMonths(periodEnd, 1),
      },
    });
  }
}

/** First payment (checkout) or renewal succeeded. Idempotent per payment. */
export async function finalizeMembershipPayment(paymentId, gateway) {
  const outcome = await db.$transaction(async (tx) => {
    const claimed = await tx.payment.updateMany({
      where: { id: paymentId, status: { in: ["PENDING", "FAILED"] } },
      data: { status: "SUCCESS", paidAt: new Date(), gatewayRef: gateway?.gatewayRef, channel: gateway?.channel, raw: gateway?.raw ?? undefined },
    });
    if (!claimed.count) return null;
    const payment = await tx.payment.findUnique({ where: { id: paymentId } });
    const sub = await tx.subscription.findUnique({ where: { id: payment.subscriptionId }, include: { plan: true, client: true } });
    const now = new Date();
    const first = sub.status === "PENDING";
    const periodStart = first || !sub.currentPeriodEnd || sub.currentPeriodEnd < now ? now : sub.currentPeriodEnd;
    const periodEnd = addMonths(periodStart, sub.plan.interval === "ANNUAL" ? 12 : 1);
    const updated = await tx.subscription.update({
      where: { id: sub.id },
      data: {
        status: "ACTIVE",
        startedAt: sub.startedAt ?? now,
        currentPeriodEnd: periodEnd,
        minTermEnd: sub.minTermEnd ?? addMonths(now, sub.plan.minTermMonths),
        failedAttempts: 0,
        nextRetryAt: null,
        gatewayCustomerCode: gateway?.customer?.customer_code ?? sub.gatewayCustomerCode,
        gatewayEmailToken: gateway?.authorization?.authorization_code ?? sub.gatewayEmailToken,
      },
      include: { plan: true, client: true },
    });
    await grantCredits(tx, updated, periodEnd);
    if (!updated.client.tags.includes("MEMBER")) {
      await tx.client.update({ where: { id: updated.clientId }, data: { tags: { push: "MEMBER" } } });
    }
    return { sub: updated, first };
  });
  if (outcome?.first) {
    const c = outcome.sub.client;
    await notify({ template: "membership_welcome", vars: { plan: outcome.sub.plan.name, name: c.firstName }, to: { phone: c.phone, email: c.email }, clientId: c.id });
    await audit({ actorType: "CLIENT", actorId: c.id, action: "MEMBERSHIP_STARTED", entity: "Subscription", entityId: outcome.sub.id });
  }
  return outcome;
}

/** Renew due memberships; apply retry / grace / pause rules. Called by cron. */
export async function runRenewals() {
  const rules = await getRules();
  const now = new Date();

  // Paused memberships resume automatically.
  await db.subscription.updateMany({ where: { status: "PAUSED", pausedUntil: { lte: now } }, data: { status: "ACTIVE", pausedUntil: null } });

  const due = await db.subscription.findMany({
    where: {
      OR: [
        { status: "ACTIVE", currentPeriodEnd: { lte: now } },
        { status: "PAST_DUE", nextRetryAt: { lte: now } },
      ],
    },
    include: { plan: true, client: true },
    take: 50,
  });

  let renewed = 0;
  for (const sub of due) {
    if (sub.cancelAtPeriodEnd) {
      await db.subscription.update({ where: { id: sub.id }, data: { status: "CANCELLED", cancelledAt: now } });
      continue;
    }
    const payment = await db.payment.create({
      data: { ref: paymentRef("MR"), provider: paystack.isLive() ? "PAYSTACK" : "TEST", purpose: "MEMBERSHIP", amount: sub.plan.price, subscriptionId: sub.id, email: sub.client.email },
    });
    let ok = false;
    let gateway = null;
    try {
      if (!paystack.isLive()) ok = true;
      else if (sub.gatewayEmailToken) {
        const r = await paystack.chargeAuthorization({ authorizationCode: sub.gatewayEmailToken, email: sub.client.email, amount: sub.plan.price, ref: payment.ref, metadata: { purpose: "MEMBERSHIP" } });
        ok = r.ok;
        gateway = r;
      }
    } catch (err) {
      console.error("[renewal]", sub.id, err.message);
    }

    if (ok) {
      await finalizeMembershipPayment(payment.id, gateway);
      renewed++;
      continue;
    }
    await db.payment.update({ where: { id: payment.id }, data: { status: "FAILED" } });
    const failedSince = sub.status === "PAST_DUE" ? sub.currentPeriodEnd : now;
    const graceOver = now - failedSince >= rules.membership.graceDays * DAY;
    const retryAt = addDays(now, rules.membership.retryAfterDays);
    await db.subscription.update({
      where: { id: sub.id },
      data: graceOver
        ? { status: "PAUSED", pausedUntil: null, nextRetryAt: null, failedAttempts: { increment: 1 } }
        : { status: "PAST_DUE", nextRetryAt: retryAt, failedAttempts: { increment: 1 } },
    });
    if (!graceOver) {
      await notify({ template: "membership_payment_failed", vars: { plan: sub.plan.name, retryAt }, to: { phone: sub.client.phone, email: sub.client.email }, clientId: sub.clientId });
    }
  }
  return { due: due.length, renewed };
}

export async function pauseMembership(clientId, days) {
  const rules = await getRules();
  const sub = await db.subscription.findFirst({ where: { clientId, status: "ACTIVE" } });
  if (!sub) throw new MembershipError("No active membership to pause.");
  const allowed = rules.membership.maxPauseDaysPerYear - sub.pauseDaysUsedThisYear;
  const n = Math.min(Number(days) || 0, allowed);
  if (n < 7) throw new MembershipError(allowed < 7 ? "You've used this year's pause allowance." : "Pauses are at least 7 days.");
  const until = addDays(new Date(), n);
  await db.subscription.update({
    where: { id: sub.id },
    data: {
      status: "PAUSED",
      pausedUntil: until,
      pauseDaysUsedThisYear: { increment: n },
      currentPeriodEnd: sub.currentPeriodEnd ? addDays(sub.currentPeriodEnd, n) : null,
    },
  });
  await audit({ actorType: "CLIENT", actorId: clientId, action: "MEMBERSHIP_PAUSED", entity: "Subscription", entityId: sub.id, after: { until } });
  return until;
}

export async function resumeMembership(clientId) {
  const sub = await db.subscription.findFirst({ where: { clientId, status: "PAUSED", pausedUntil: { not: null } } });
  if (!sub) throw new MembershipError("No paused membership.");
  await db.subscription.update({ where: { id: sub.id }, data: { status: "ACTIVE", pausedUntil: null } });
}

/** Cancel at the end of the period — or the end of the minimum term, if later. */
export async function cancelMembership(clientId) {
  const sub = await db.subscription.findFirst({ where: { clientId, status: { in: ["ACTIVE", "PAST_DUE", "PAUSED"] } } });
  if (!sub) throw new MembershipError("No membership to cancel.");
  const endsAt = sub.minTermEnd && sub.minTermEnd > (sub.currentPeriodEnd ?? new Date()) ? sub.minTermEnd : sub.currentPeriodEnd;
  await db.subscription.update({ where: { id: sub.id }, data: { cancelAtPeriodEnd: true } });
  await audit({ actorType: "CLIENT", actorId: clientId, action: "MEMBERSHIP_CANCEL_REQUESTED", entity: "Subscription", entityId: sub.id, after: { endsAt } });
  return endsAt;
}
