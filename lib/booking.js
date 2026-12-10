/**
 * Booking service: availability, quotes, slot holds, finalisation, cancellation
 * and rescheduling. Shared rules for every booking channel.
 *
 * ── Never double-book (spec §13 "critical technical rule") ─────────────────
 * Every write that commits resources runs inside a transaction that first takes
 * a Postgres advisory lock on the branch (pg_advisory_xact_lock). Inside the
 * lock we reload the day's commitments and re-run the availability engine for
 * the exact start time. Two clients racing for the same slot are serialised:
 * the second sees the first's hold and gets "slot just taken" + alternatives.
 * The spec suggested Redis; a transaction-scoped Postgres lock gives the same
 * guarantee with one less moving part, and is released automatically on commit
 * or crash. At the spa's scale (≤ 500 bookings/day) a per-branch lock costs
 * nothing.
 *
 * Holds: an online booking is created as PENDING_PAYMENT with holdExpiresAt =
 * now + 10 min. Unexpired holds count as busy; expired ones are ignored by the
 * engine immediately and tidied up by releaseExpiredHolds().
 */
import "server-only";
import { db } from "./db";
import { findSlots } from "./availability";
import { getRules, getBranch } from "./settings";
import { addMinutes, fromLagos, addDaysToKey, lagosDateKey, HOUR, fmtTime } from "./time";
import { servicePrice, evaluatePromotion, bookingDeposit } from "./pricing";
import { bookingRef, paymentRef, secretToken } from "./ids";
import { findOrCreateClient, activeMembership, validIntakeForm, rewardReferrerIfDue } from "./clients";
import { notify, alertStaff } from "./notify";
import { normalizePhone, shortName } from "./phone";
import * as paystack from "./payments/paystack";
import { audit } from "./audit";

export class BookingError extends Error {
  constructor(code, message, extra = {}) {
    super(message);
    this.code = code;
    Object.assign(this, extra);
  }
}

const ACTIVE = ["BOOKED", "CONFIRMED", "CHECKED_IN", "IN_TREATMENT", "COMPLETED"];

// ─── Plans ──────────────────────────────────────────────────────────────────

/**
 * Turn a request into a plan the engine understands.
 * { serviceSlug, addOnIds, guests } or { packageSlug }
 */
export async function buildPlan({ serviceSlug, packageSlug, addOnIds = [], guests = 1 }) {
  const rules = await getRules();
  if (packageSlug) {
    const pkg = await db.package.findUnique({
      where: { slug: packageSlug },
      include: { items: { include: { service: true }, orderBy: { sort: "asc" } } },
    });
    if (!pkg || !pkg.isActive || pkg.kind !== "EXPERIENCE") throw new BookingError("NOT_FOUND", "That experience isn't available online.");
    const steps = pkg.items.flatMap((it) => Array.from({ length: it.quantity }, () => ({ service: it.service, extraMin: 0, addOns: [] })));
    return { kind: "PACKAGE", package: pkg, steps, guests: pkg.guests, label: pkg.name, rules };
  }

  const service = await db.service.findUnique({ where: { slug: serviceSlug ?? "" }, include: { addOns: true } });
  if (!service || !service.isActive || !service.onlineBookable) throw new BookingError("NOT_FOUND", "That treatment isn't bookable online.");
  const addOns = service.addOns.filter((a) => a.isActive && addOnIds.includes(a.id));
  const g = Math.max(1, Math.min(Number(guests) || 1, rules.booking.maxOnlineGuests));
  return {
    kind: "SERVICE",
    service,
    steps: [{ service, extraMin: addOns.reduce((s, a) => s + a.durationMin, 0), addOns }],
    guests: g,
    label: service.name,
    rules,
  };
}

// ─── Context & availability ─────────────────────────────────────────────────

async function loadContext(tx, branch, dateFrom, dateTo, { excludeBookingId = null } = {}) {
  const from = fromLagos(dateFrom, "00:00");
  const to = fromLagos(addDaysToKey(dateTo, 1), "00:00");
  const now = new Date();
  const [staff, shifts, blocks, rooms, equipment, busy] = await Promise.all([
    tx.staff.findMany({ where: { branchId: branch.id, isBookable: true, isActive: true } }),
    tx.shift.findMany({ where: { branchId: branch.id, start: { lt: to }, end: { gt: from } } }),
    tx.block.findMany({ where: { branchId: branch.id, start: { lt: to }, end: { gt: from } } }),
    tx.room.findMany({ where: { branchId: branch.id, isActive: true, status: { not: "OUT_OF_ORDER" } } }),
    tx.equipment.findMany({ where: { branchId: branch.id, isActive: true } }),
    tx.bookingItem.findMany({
      where: {
        start: { lt: to },
        blockedUntil: { gt: from },
        booking: {
          branchId: branch.id,
          ...(excludeBookingId ? { id: { not: excludeBookingId } } : {}),
          OR: [{ status: { in: ACTIVE } }, { status: "PENDING_PAYMENT", holdExpiresAt: { gt: now } }],
        },
      },
      select: { staffId: true, roomId: true, equipmentId: true, start: true, end: true, blockedUntil: true },
    }),
  ]);
  return { staff, shifts, blocks, rooms, equipment, busy };
}

function engineInput(plan, ctx, branch, date, preference, onlyAt = null) {
  return {
    steps: plan.steps,
    guests: plan.guests,
    date,
    now: new Date(),
    rules: plan.rules.booking,
    hours: branch.hours,
    staff: ctx.staff,
    shifts: ctx.shifts,
    blocks: ctx.blocks,
    rooms: ctx.rooms,
    equipment: ctx.equipment,
    busy: ctx.busy,
    preference,
    onlyAt,
  };
}

/** Slots for one day. */
export async function availabilityForDay(planRequest, date, preference = {}) {
  const [plan, branch] = await Promise.all([buildPlan(planRequest), getBranch()]);
  const ctx = await loadContext(db, branch, date, date);
  const slots = findSlots(engineInput(plan, ctx, branch, date, preference));
  return { plan, slots };
}

/** Which of the next `days` days have at least one slot (for the date strip). */
export async function availabilityForRange(planRequest, fromDate, days, preference = {}) {
  const [plan, branch] = await Promise.all([buildPlan(planRequest), getBranch()]);
  const toDate = addDaysToKey(fromDate, days - 1);
  const ctx = await loadContext(db, branch, fromDate, toDate);
  const out = [];
  for (let i = 0; i < days; i++) {
    const date = addDaysToKey(fromDate, i);
    const slots = findSlots(engineInput(plan, ctx, branch, date, preference));
    out.push({ date, count: slots.length, first: slots[0]?.start ?? null });
  }
  return out;
}

// ─── Quote ──────────────────────────────────────────────────────────────────

/**
 * Price a plan at a slot for a client. Returns the full breakdown the summary
 * panel shows and the amounts the hold will charge.
 */
export async function quote({ plan, assignments, client = null, promoCode = null, giftCardCode = null, useStoreCredit = false, payInFull = false, chosenStaffId = null }, tx = db) {
  const rules = plan.rules;
  const membership = client ? await activeMembership(client.id, tx) : null;
  const memberPct = membership?.plan.serviceDiscountPct ?? 0;
  const staffById = new Map((await tx.staff.findMany({ where: { id: { in: assignments.map((a) => a.staffId) } } })).map((s) => [s.id, s]));

  // Item prices
  const lines = [];
  if (plan.kind === "PACKAGE") {
    const standard = assignments.map((a) => plan.steps[a.stepIndex].service.price);
    const sum = standard.reduce((s, v) => s + v, 0) || 1;
    const perGuest = plan.package.price; // package price is per booking (couples price covers both)
    assignments.forEach((a, i) => {
      lines.push({ ...a, price: Math.round((perGuest * standard[i]) / sum), addOns: [] });
    });
  } else {
    const step = plan.steps[0];
    for (const a of assignments) {
      // The senior-therapist uplift applies only when the client CHOSE that therapist,
      // never when the system assigned them to a "no preference" booking.
      const level = chosenStaffId && a.staffId === chosenStaffId ? staffById.get(a.staffId)?.level : null;
      const base = servicePrice(step.service, { start: a.start, staffLevel: level, memberDiscountPct: memberPct });
      lines.push({ ...a, price: base, addOns: step.addOns.map((x) => ({ id: x.id, name: x.name, price: x.price, durationMin: x.durationMin })) });
    }
  }
  const lineTotal = (l) => l.price + l.addOns.reduce((s, x) => s + x.price, 0);
  const subtotal = lines.reduce((s, l) => s + lineTotal(l), 0);

  // Package / membership credits (single-guest service bookings)
  let creditCovered = 0;
  if (client && plan.kind === "SERVICE") {
    const credits = await tx.clientCredit.findMany({
      where: { clientId: client.id, serviceId: plan.service.id, remaining: { gt: 0 }, expiresAt: { gt: new Date() } },
      orderBy: { expiresAt: "asc" },
    });
    let pool = credits.flatMap((c) => Array.from({ length: c.remaining }, () => c));
    for (const l of lines) {
      const c = pool.shift();
      if (!c) break;
      l.creditId = c.id;
      creditCovered += l.price;
    }
  }

  // Promotion (services only; not stackable)
  let discount = 0;
  let promotion = null;
  let promoError = null;
  if (promoCode) {
    promotion = await tx.promotion.findUnique({ where: { code: promoCode.trim().toUpperCase() } });
    const visits = client ? await tx.booking.count({ where: { clientId: client.id, status: { in: ACTIVE } } }) : 0;
    const r = evaluatePromotion(promotion, { services: subtotal - creditCovered, products: 0, isFirstVisit: visits === 0 });
    if (r.ok && promotion.appliesTo !== "PRODUCTS") discount = r.discount;
    else {
      promoError = r.ok ? "This code applies to shop products only." : r.reason;
      promotion = null;
    }
  }

  const afterDiscounts = Math.max(0, subtotal - creditCovered - discount);

  // Gift card
  let giftCard = null;
  let giftCardApplied = 0;
  let giftCardError = null;
  if (giftCardCode) {
    giftCard = await tx.giftCard.findUnique({ where: { code: giftCardCode.trim().toUpperCase() } });
    if (!giftCard || giftCard.status !== "ACTIVE" || giftCard.balance <= 0) giftCardError = "We couldn't find an active gift card with that code.";
    else if (giftCard.expiresAt < new Date()) giftCardError = "That gift card has expired.";
    else giftCardApplied = Math.min(giftCard.balance, afterDiscounts);
    if (giftCardError) giftCard = null;
  }

  // Store credit
  const storeCreditApplied = client && useStoreCredit ? Math.min(client.storeCredit, afterDiscounts - giftCardApplied) : 0;
  const remaining = afterDiscounts - giftCardApplied - storeCreditApplied;

  const depositInfo = bookingDeposit({
    total: remaining,
    rules,
    noShowCount: client?.noShowCount ?? 0,
    isGroup: plan.guests > 2 || plan.kind === "PACKAGE",
    serviceRule: plan.kind === "SERVICE" ? plan.service.depositRule : null,
  });
  const dueNow = payInFull ? remaining : depositInfo.deposit;

  return {
    lines,
    subtotal,
    creditCovered,
    discount,
    promotion,
    promoError,
    giftCard,
    giftCardApplied,
    giftCardError,
    storeCreditApplied,
    storeCreditAvailable: client?.storeCredit ?? 0,
    memberPct,
    total: afterDiscounts,
    remaining,
    deposit: depositInfo.deposit,
    depositPercent: depositInfo.depositPercent,
    fullPrepayRequired: depositInfo.reason === "FULL_PREPAY",
    dueNow,
    payAtSpa: remaining - dueNow,
  };
}

// ─── Hold & pay ─────────────────────────────────────────────────────────────

async function lockBranch(tx, branchId) {
  await tx.$executeRaw`SELECT pg_advisory_xact_lock(hashtext(${"booking:" + branchId}))`;
}

async function nearbyAlternatives(plan, branch, date, preference, around) {
  const ctx = await loadContext(db, branch, date, date);
  const slots = findSlots(engineInput(plan, ctx, branch, date, preference));
  return slots
    .sort((a, b) => Math.abs(a.start - around) - Math.abs(b.start - around))
    .slice(0, 6)
    .sort((a, b) => a.start - b.start)
    .map((s) => s.start.toISOString());
}

/**
 * Hold a slot and start payment. Returns { ref, token, payUrl? , confirmed }.
 * Throws BookingError("SLOT_TAKEN", …, { alternatives }) if the slot went.
 */
export async function createBooking(input, sessionClient = null) {
  const rules = await getRules();
  const branch = await getBranch();
  const plan = await buildPlan(input);
  const start = new Date(input.start);
  if (Number.isNaN(start.getTime())) throw new BookingError("INVALID", "Please choose a time.");
  const date = lagosDateKey(start);
  const preference = { staffId: input.staffId || null, staffGender: input.staffGender || null };

  const phone = normalizePhone(input.phone);
  if (!sessionClient && !phone) throw new BookingError("INVALID", "Please enter a valid phone number.");

  await releaseExpiredHolds();

  const result = await db.$transaction(
    async (tx) => {
      await lockBranch(tx, branch.id);
      const ctx = await loadContext(tx, branch, date, date);
      const [slot] = findSlots(engineInput(plan, ctx, branch, date, preference, start));
      if (!slot) throw new BookingError("SLOT_TAKEN", "Sorry — that time was just taken.");

      const client = sessionClient ?? (await findOrCreateClient({
        firstName: input.firstName,
        lastName: input.lastName,
        phone,
        email: input.email,
        referredByCode: input.referralCode,
        howHeard: input.howHeard,
      }, tx));

      const q = await quote({
        plan,
        assignments: slot.assignments,
        client,
        promoCode: input.promoCode,
        giftCardCode: input.giftCardCode,
        useStoreCredit: input.useStoreCredit,
        payInFull: input.payInFull,
        chosenStaffId: preference.staffId,
      }, tx);
      if (q.promoError) throw new BookingError("PROMO", q.promoError);
      if (q.giftCardError) throw new BookingError("GIFT_CARD", q.giftCardError);

      const guestNames = input.guestNames ?? [];
      const booking = await tx.booking.create({
        data: {
          ref: bookingRef(),
          manageToken: secretToken(),
          clientId: client.id,
          branchId: branch.id,
          status: "PENDING_PAYMENT",
          source: "WEBSITE",
          type: plan.kind === "PACKAGE" ? "EXPERIENCE" : plan.guests === 2 ? "COUPLES" : plan.guests > 2 ? "GROUP" : "SINGLE",
          packageId: plan.package?.id ?? null,
          totalAmount: q.total,
          depositAmount: q.dueNow,
          discountAmount: q.discount,
          promotionId: q.promotion?.id ?? null,
          notes: input.notes?.slice(0, 1000) || null,
          forSomeoneElse: Boolean(input.forSomeoneElse),
          holdExpiresAt: addMinutes(new Date(), rules.booking.holdMinutes),
          start: slot.start,
          end: slot.end,
          items: {
            create: q.lines.map((l) => ({
              serviceId: l.serviceId,
              staffId: l.staffId,
              roomId: l.roomId,
              equipmentId: l.equipmentId,
              guestIndex: l.guestIndex,
              guestName: guestNames[l.guestIndex] || (l.guestIndex === 0 && input.forSomeoneElse ? input.recipientName : null) || null,
              start: l.start,
              end: l.end,
              blockedUntil: l.blockedUntil,
              price: l.price,
              addOns: l.addOns.length ? l.addOns : undefined,
              creditId: l.creditId ?? null,
            })),
          },
        },
      });

      // Internal tenders are recorded now and applied when the booking is finalised.
      if (q.giftCardApplied > 0) {
        await tx.payment.create({
          data: { ref: paymentRef("GC"), provider: "GIFT_CARD", purpose: "BOOKING", amount: q.giftCardApplied, bookingId: booking.id, giftCardId: q.giftCard.id },
        });
      }
      if (q.storeCreditApplied > 0) {
        await tx.payment.create({
          data: { ref: paymentRef("SC"), provider: "STORE_CREDIT", purpose: "BOOKING", amount: q.storeCreditApplied, bookingId: booking.id },
        });
      }
      let gatewayPayment = null;
      if (q.dueNow > 0) {
        gatewayPayment = await tx.payment.create({
          data: {
            ref: paymentRef("BK"),
            provider: paystack.isLive() ? "PAYSTACK" : "TEST",
            purpose: "BOOKING",
            amount: q.dueNow,
            bookingId: booking.id,
            email: client.email ?? input.email ?? null,
          },
        });
      }
      return { booking, client, gatewayPayment };
    },
    { timeout: 20000, maxWait: 10000 }
  ).catch(async (err) => {
    if (err instanceof BookingError && err.code === "SLOT_TAKEN") {
      err.alternatives = await nearbyAlternatives(plan, branch, date, preference, start);
    }
    throw err;
  });

  const { booking, client, gatewayPayment } = result;

  if (!gatewayPayment) {
    await finalizeBooking(booking.id);
    return { ref: booking.ref, token: booking.manageToken, confirmed: true };
  }

  const email = gatewayPayment.email || `${client.phone?.replace("+", "") ?? booking.ref}@clients.rejuvenatingspa.ng`;
  const { url } = await paystack.initialize({
    ref: gatewayPayment.ref,
    amount: gatewayPayment.amount,
    email,
    callbackUrl: `${process.env.NEXT_PUBLIC_SITE_URL}/payments/callback`,
    metadata: { purpose: "BOOKING", bookingRef: booking.ref, custom_fields: [{ display_name: "Booking", variable_name: "booking", value: booking.ref }] },
  });
  return { ref: booking.ref, token: booking.manageToken, payUrl: url, confirmed: false };
}

/** Conflicts for a booking's own items against everyone else (late-payment re-check). */
async function hasConflicts(tx, booking) {
  const now = new Date();
  for (const it of booking.items) {
    const clash = await tx.bookingItem.findFirst({
      where: {
        bookingId: { not: booking.id },
        start: { lt: it.blockedUntil },
        blockedUntil: { gt: it.start },
        OR: [{ staffId: it.staffId }, { roomId: it.roomId }, ...(it.equipmentId ? [{ equipmentId: it.equipmentId }] : [])],
        booking: { OR: [{ status: { in: ACTIVE } }, { status: "PENDING_PAYMENT", holdExpiresAt: { gt: now } }] },
      },
      select: { id: true },
    });
    if (clash) return true;
  }
  return false;
}

/**
 * Mark a booking paid/booked. Idempotent — safe to call from both the redirect
 * callback and the webhook. Applies gift card, store credit and package credits.
 */
export async function finalizeBooking(bookingId, gateway = null) {
  const branch = await getBranch();
  const outcome = await db.$transaction(
    async (tx) => {
      await lockBranch(tx, branch.id);
      const booking = await tx.booking.findUnique({
        where: { id: bookingId },
        include: { items: true, payments: true },
      });
      if (!booking) return { state: "MISSING" };

      if (gateway) {
        await tx.payment.updateMany({
          where: { id: gateway.paymentId, status: { in: ["PENDING", "FAILED"] } },
          data: { status: "SUCCESS", paidAt: new Date(), gatewayRef: gateway.gatewayRef, channel: gateway.channel, raw: gateway.raw ?? undefined },
        });
      }

      if (ACTIVE.includes(booking.status)) return { state: "ALREADY", booking };

      const lateOrExpired =
        booking.status === "CANCELLED" ? booking.cancelReason === "HOLD_EXPIRED" : booking.holdExpiresAt && booking.holdExpiresAt < new Date();
      if (booking.status === "CANCELLED" && booking.cancelReason !== "HOLD_EXPIRED") {
        if (gateway) await tx.payment.update({ where: { id: gateway.paymentId }, data: { status: "NEEDS_REVIEW" } });
        return { state: "CANCELLED_PAID", booking };
      }
      if (lateOrExpired && (await hasConflicts(tx, booking))) {
        await tx.booking.update({
          where: { id: booking.id },
          data: { status: "CANCELLED", cancelReason: "SLOT_LOST_AFTER_HOLD", cancelledAt: new Date(), depositOutcome: "REFUND_DUE" },
        });
        if (gateway) await tx.payment.update({ where: { id: gateway.paymentId }, data: { status: "NEEDS_REVIEW" } });
        return { state: "SLOT_LOST", booking };
      }

      // Apply internal tenders.
      let paid = 0;
      for (const p of booking.payments) {
        if (p.status === "SUCCESS") {
          paid += p.amount;
          continue;
        }
        if (p.provider === "GIFT_CARD" && p.status !== "SUCCESS") {
          const ok = await tx.giftCard.updateMany({ where: { id: p.giftCardId, balance: { gte: p.amount }, status: "ACTIVE" }, data: { balance: { decrement: p.amount } } });
          if (ok.count) {
            await tx.giftCardTransaction.create({ data: { giftCardId: p.giftCardId, amount: -p.amount, type: "REDEEM", bookingId: booking.id } });
            await tx.giftCard.updateMany({ where: { id: p.giftCardId, balance: 0 }, data: { status: "REDEEMED" } });
            await tx.payment.update({ where: { id: p.id }, data: { status: "SUCCESS", paidAt: new Date() } });
            paid += p.amount;
          } else {
            await tx.payment.update({ where: { id: p.id }, data: { status: "NEEDS_REVIEW" } });
          }
        }
        if (p.provider === "STORE_CREDIT" && p.status !== "SUCCESS") {
          const ok = await tx.client.updateMany({ where: { id: booking.clientId, storeCredit: { gte: p.amount } }, data: { storeCredit: { decrement: p.amount } } });
          if (ok.count) {
            await tx.storeCreditTransaction.create({ data: { clientId: booking.clientId, amount: -p.amount, reason: "BOOKING", reference: booking.ref } });
            await tx.payment.update({ where: { id: p.id }, data: { status: "SUCCESS", paidAt: new Date() } });
            paid += p.amount;
          } else {
            await tx.payment.update({ where: { id: p.id }, data: { status: "NEEDS_REVIEW" } });
          }
        }
      }
      for (const it of booking.items.filter((i) => i.creditId)) {
        const ok = await tx.clientCredit.updateMany({ where: { id: it.creditId, remaining: { gt: 0 } }, data: { remaining: { decrement: 1 } } });
        if (!ok.count) await tx.bookingItem.update({ where: { id: it.id }, data: { creditId: null } });
      }
      if (booking.promotionId) await tx.promotion.update({ where: { id: booking.promotionId }, data: { usedCount: { increment: 1 } } });

      const updated = await tx.booking.update({
        where: { id: booking.id },
        data: { status: "BOOKED", paidAmount: paid, holdExpiresAt: null, cancelledAt: null, cancelReason: null },
      });
      return { state: "BOOKED", booking: updated };
    },
    { timeout: 20000, maxWait: 10000 }
  );

  if (outcome.state === "BOOKED") await afterBooked(outcome.booking.id);
  if (outcome.state === "SLOT_LOST" || outcome.state === "CANCELLED_PAID") {
    const b = await db.booking.findUnique({ where: { id: bookingId }, include: { client: true } });
    await notify({ template: "booking_payment_issue", vars: { name: b.client.firstName, ref: b.ref }, to: b.client, clientId: b.clientId, bookingId });
    await alertStaff("staff_alert", { subject: `Refund or rebook needed: ${b.ref}`, text: `Payment received for ${b.ref} but the booking could not be confirmed (${outcome.state}). Call ${b.client.firstName} on ${b.client.phone} to rebook or refund.` });
  }
  return outcome;
}

/** Confirmation, intake form, reminders, aftercare, review request, staff alert. */
async function afterBooked(bookingId) {
  const b = await db.booking.findUnique({
    where: { id: bookingId },
    include: { client: true, branch: true, items: { include: { service: true, staff: true, room: true }, orderBy: { start: "asc" } } },
  });
  const first = b.items[0];
  const name = b.client.firstName;
  const service = b.type === "EXPERIENCE" ? (await db.package.findUnique({ where: { id: b.packageId } }))?.name : first.service.name;
  const therapist = b.items.length === 1 ? first.staff.firstName : null;
  const to = { phone: b.client.phone, email: b.client.email };
  const common = { clientId: b.clientId, bookingId: b.id };
  const mapUrl = `https://maps.google.com/?q=${encodeURIComponent(`${b.branch.address}, ${b.branch.city}`)}`;
  const vars = { name, service, start: b.start, therapist, ref: b.ref, token: b.manageToken, mapUrl };

  await notify({ template: "booking_confirmed", vars, to, ...common });
  if (!(await validIntakeForm(b.clientId))) await notify({ template: "intake_form", vars, to, ...common });

  const now = Date.now();
  const at = (ms) => new Date(ms);
  if (b.start.getTime() - 24 * HOUR > now) await notify({ template: "reminder_24h", vars, to: { phone: to.phone }, scheduledFor: at(b.start.getTime() - 24 * HOUR), ...common });
  if (b.start.getTime() - 2 * HOUR > now) await notify({ template: "reminder_2h", vars, to: { phone: to.phone }, scheduledFor: at(b.start.getTime() - 2 * HOUR), ...common });
  await notify({ template: "aftercare", vars, to: { phone: to.phone }, scheduledFor: at(b.end.getTime() + 2 * HOUR), ...common });
  const nextMorning = fromLagos(addDaysToKey(lagosDateKey(b.end), 1), "10:00");
  await notify({ template: "review_request", vars, to, scheduledFor: nextMorning, ...common });

  await alertStaff("staff_new_booking", {
    client: shortName(b.client.firstName, b.client.lastName),
    service,
    start: b.start,
    room: [...new Set(b.items.map((i) => i.room.name))].join(", "),
    ref: b.ref,
    duration: (b.end - b.start) / 60000,
  });
  await rewardReferrerIfDue(b.clientId);
  await audit({ actorType: "CLIENT", actorId: b.clientId, action: "BOOKING_CONFIRMED", entity: "Booking", entityId: b.id, after: { ref: b.ref, start: b.start, paid: b.paidAmount } });
}

// ─── Manage: cancel & reschedule ───────────────────────────────────────────

export async function getManagedBooking(token) {
  if (!token || token.length < 20) return null;
  return db.booking.findUnique({
    where: { manageToken: token },
    include: {
      client: true,
      branch: true,
      items: { include: { service: true, staff: true, room: true }, orderBy: [{ start: "asc" }, { guestIndex: "asc" }] },
      payments: true,
      reviews: true,
    },
  });
}

/** What the client may do now, under the cancellation policy (§9.2). */
export async function managePolicy(booking) {
  const rules = await getRules();
  const hoursLeft = (booking.start - Date.now()) / HOUR;
  const live = ["BOOKED", "CONFIRMED"].includes(booking.status);
  const groupLocked = booking.type === "GROUP" || booking.type === "EXPERIENCE" ? hoursLeft < rules.deposit.groupNonRefundableHours : false;
  const freeCancel = live && hoursLeft > rules.cancellation.freeWindowHours && !groupLocked;
  return {
    canCancel: live && hoursLeft > 0,
    freeCancel,
    canReschedule: live && hoursLeft > rules.cancellation.freeWindowHours && booking.rescheduleCount < rules.cancellation.freeReschedules,
    canConfirm: booking.status === "BOOKED" && hoursLeft > 0,
    hoursLeft,
    windowHours: rules.cancellation.freeWindowHours,
    groupLocked,
  };
}

/** Client confirms attendance (reply "1" to the 24 h reminder, or the button on the manage page). */
export async function confirmAttendance(token) {
  const b = await getManagedBooking(token);
  if (!b || b.status !== "BOOKED") return;
  await db.booking.update({ where: { id: b.id }, data: { status: "CONFIRMED" } });
}

/**
 * Cancel. choice = "CREDIT" | "REFUND" (only within the free window).
 * Late cancellations forfeit the deposit (the client is told before confirming).
 */
export async function cancelBooking(token, { choice = "CREDIT", reason = "Client cancelled online" } = {}) {
  const b = await getManagedBooking(token);
  if (!b) throw new BookingError("NOT_FOUND", "Booking not found.");
  const policy = await managePolicy(b);
  if (!policy.canCancel) throw new BookingError("NOT_ALLOWED", "This booking can no longer be cancelled online. Please call us.");

  const paidOnline = b.payments.filter((p) => p.status === "SUCCESS" && ["PAYSTACK", "TEST"].includes(p.provider));
  const paidInternal = b.payments.filter((p) => p.status === "SUCCESS" && ["GIFT_CARD", "STORE_CREDIT"].includes(p.provider));
  const onlineTotal = paidOnline.reduce((s, p) => s + p.amount, 0);
  let outcome = "FORFEITED";
  let outcomeText = onlineTotal ? "As this was within 24 hours of your appointment, the deposit is non-refundable." : "";

  await db.$transaction(async (tx) => {
    if (policy.freeCancel) {
      // Restore gift card balance, store credit and package credits in every case.
      for (const p of paidInternal) {
        if (p.provider === "GIFT_CARD") {
          await tx.giftCard.update({ where: { id: p.giftCardId }, data: { balance: { increment: p.amount }, status: "ACTIVE" } });
          await tx.giftCardTransaction.create({ data: { giftCardId: p.giftCardId, amount: p.amount, type: "REFUND", bookingId: b.id } });
        } else {
          await tx.client.update({ where: { id: b.clientId }, data: { storeCredit: { increment: p.amount } } });
          await tx.storeCreditTransaction.create({ data: { clientId: b.clientId, amount: p.amount, reason: "BOOKING_CANCELLED", reference: b.ref } });
        }
        await tx.payment.update({ where: { id: p.id }, data: { status: "REFUNDED", refundedAmount: p.amount } });
      }
      for (const it of b.items.filter((i) => i.creditId)) {
        await tx.clientCredit.update({ where: { id: it.creditId }, data: { remaining: { increment: 1 } } });
      }
      if (onlineTotal > 0 && choice === "CREDIT") {
        await tx.client.update({ where: { id: b.clientId }, data: { storeCredit: { increment: onlineTotal } } });
        await tx.storeCreditTransaction.create({ data: { clientId: b.clientId, amount: onlineTotal, reason: "DEPOSIT_KEPT_AS_CREDIT", reference: b.ref } });
        outcome = "CREDITED";
        outcomeText = `Your ₦${onlineTotal.toLocaleString()} deposit is saved as credit on your account.`;
      } else if (onlineTotal > 0) {
        outcome = "REFUNDED";
        outcomeText = `Your ₦${onlineTotal.toLocaleString()} deposit will be refunded to your original payment method within 5–10 working days.`;
      } else {
        outcome = "NONE";
      }
    }
    await tx.booking.update({
      where: { id: b.id },
      data: { status: "CANCELLED", cancelledAt: new Date(), cancelReason: reason, depositOutcome: outcome },
    });
    await tx.messageLog.updateMany({ where: { bookingId: b.id, status: "SCHEDULED" }, data: { status: "CANCELLED" } });
  });

  if (outcome === "REFUNDED") {
    for (const p of paidOnline) {
      try {
        await paystack.refund({ ref: p.ref });
        await db.payment.update({ where: { id: p.id }, data: { status: "REFUNDED", refundedAmount: p.amount } });
      } catch (err) {
        await db.payment.update({ where: { id: p.id }, data: { status: "NEEDS_REVIEW" } });
        await alertStaff("staff_alert", { subject: `Refund failed ${b.ref}`, text: `Automatic refund failed for ${b.ref} (${err.message}). Please refund manually.` });
      }
    }
  }

  const first = b.items[0];
  await notify({
    template: "booking_cancelled",
    vars: { ref: b.ref, service: first.service.name, start: b.start, outcome: outcomeText },
    to: { phone: b.client.phone, email: b.client.email },
    clientId: b.clientId,
    bookingId: b.id,
  });
  await audit({ actorType: "CLIENT", actorId: b.clientId, action: "BOOKING_CANCELLED", entity: "Booking", entityId: b.id, after: { outcome, choice } });
  await notifyWaitlist(b);
  return { outcome, outcomeText };
}

/** A slot opened: tell waitlisted clients for that service and day (first to book gets it). */
async function notifyWaitlist(booking) {
  const dateKey = lagosDateKey(booking.start);
  const serviceIds = [...new Set(booking.items.map((i) => i.serviceId))];
  const entries = await db.waitlistEntry.findMany({
    where: { serviceId: { in: serviceIds }, date: fromLagos(dateKey, "00:00"), status: "WAITING" },
    include: { service: true },
    orderBy: { createdAt: "asc" },
    take: 5,
  });
  for (const e of entries) {
    await notify({
      template: "waitlist_opening",
      vars: { name: e.name.split(" ")[0], service: e.service.name, serviceSlug: e.service.slug, date: booking.start, dateKey },
      to: { phone: e.phone, email: e.email },
      clientId: e.clientId,
    });
    await db.waitlistEntry.update({ where: { id: e.id }, data: { status: "NOTIFIED" } });
  }
}

/** Move a booking to a new start time (same treatments), re-running the engine under the lock. */
export async function rescheduleBooking(token, newStartIso) {
  const b = await getManagedBooking(token);
  if (!b) throw new BookingError("NOT_FOUND", "Booking not found.");
  const policy = await managePolicy(b);
  if (!policy.canReschedule) throw new BookingError("NOT_ALLOWED", "This booking can't be moved online. Please call us.");

  const plan = await planForBooking(b);
  const branch = await getBranch();
  const start = new Date(newStartIso);
  const date = lagosDateKey(start);
  const preference = b.items.length === 1 ? { staffId: null } : {};

  await db.$transaction(async (tx) => {
    await lockBranch(tx, branch.id);
    const ctx = await loadContext(tx, branch, date, date, { excludeBookingId: b.id });
    const [slot] = findSlots(engineInput(plan, ctx, branch, date, preference, start));
    if (!slot) throw new BookingError("SLOT_TAKEN", "Sorry — that time was just taken.");
    const ordered = [...b.items].sort((x, y) => x.start - y.start || x.guestIndex - y.guestIndex);
    for (let i = 0; i < ordered.length; i++) {
      const a = slot.assignments.find((s) => s.stepIndex === Math.floor(i / plan.guests) && s.guestIndex === ordered[i].guestIndex) ?? slot.assignments[i];
      await tx.bookingItem.update({
        where: { id: ordered[i].id },
        data: { staffId: a.staffId, roomId: a.roomId, equipmentId: a.equipmentId, start: a.start, end: a.end, blockedUntil: a.blockedUntil },
      });
    }
    await tx.booking.update({ where: { id: b.id }, data: { start: slot.start, end: slot.end, rescheduleCount: { increment: 1 }, status: "BOOKED" } });
    await tx.messageLog.updateMany({ where: { bookingId: b.id, status: "SCHEDULED" }, data: { status: "CANCELLED" } });
  }, { timeout: 20000, maxWait: 10000 });

  const updated = await getManagedBooking(token);
  const vars = { service: updated.items[0].service.name, start: updated.start, token, name: updated.client.firstName, ref: updated.ref, mapUrl: `https://maps.google.com/?q=${encodeURIComponent(updated.branch.address)}` };
  const to = { phone: updated.client.phone, email: updated.client.email };
  await notify({ template: "booking_rescheduled", vars, to, clientId: updated.clientId, bookingId: updated.id });
  const now = Date.now();
  if (updated.start - 24 * HOUR > now) await notify({ template: "reminder_24h", vars, to: { phone: to.phone }, scheduledFor: new Date(updated.start - 24 * HOUR), bookingId: updated.id, clientId: updated.clientId });
  if (updated.start - 2 * HOUR > now) await notify({ template: "reminder_2h", vars, to: { phone: to.phone }, scheduledFor: new Date(updated.start - 2 * HOUR), bookingId: updated.id, clientId: updated.clientId });
  await notify({ template: "aftercare", vars, to: { phone: to.phone }, scheduledFor: new Date(updated.end.getTime() + 2 * HOUR), bookingId: updated.id, clientId: updated.clientId });
  await alertStaff("staff_alert", { subject: `Booking moved ${updated.ref}`, text: `${updated.client.firstName} moved ${updated.ref} to ${updated.start.toISOString()} (${fmtTime(updated.start)}).` });
  await audit({ actorType: "CLIENT", actorId: updated.clientId, action: "BOOKING_RESCHEDULED", entity: "Booking", entityId: updated.id, before: { start: b.start }, after: { start: updated.start } });
  return updated;
}

/** Rebuild the plan that produced an existing booking (for reschedule availability). */
export async function planForBooking(b) {
  const rules = await getRules();
  const guests = Math.max(...b.items.map((i) => i.guestIndex)) + 1;
  const byStep = [];
  for (const it of [...b.items].sort((x, y) => x.start - y.start)) {
    if (it.guestIndex !== 0) continue;
    const addOns = Array.isArray(it.addOns) ? it.addOns : [];
    byStep.push({ service: it.service, extraMin: addOns.reduce((s, a) => s + (a.durationMin ?? 0), 0), addOns });
  }
  return { kind: b.type === "EXPERIENCE" ? "PACKAGE" : "SERVICE", steps: byStep, guests, rules, label: byStep[0]?.service.name };
}

export async function availabilityForReschedule(token, date) {
  const b = await getManagedBooking(token);
  if (!b) return [];
  const plan = await planForBooking(b);
  const branch = await getBranch();
  const ctx = await loadContext(db, branch, date, date, { excludeBookingId: b.id });
  return findSlots(engineInput(plan, ctx, branch, date, {})).map((s) => s.start.toISOString());
}

// ─── Housekeeping ───────────────────────────────────────────────────────────

/** Expired holds → CANCELLED (HOLD_EXPIRED). A late payment can still reinstate them (see finalizeBooking). */
export async function releaseExpiredHolds() {
  const expired = await db.booking.findMany({
    where: { status: "PENDING_PAYMENT", holdExpiresAt: { lt: new Date(Date.now() - 60 * 1000) } },
    select: { id: true },
    take: 200,
  });
  if (!expired.length) return 0;
  const ids = expired.map((e) => e.id);
  await db.booking.updateMany({
    where: { id: { in: ids }, status: "PENDING_PAYMENT" },
    data: { status: "CANCELLED", cancelReason: "HOLD_EXPIRED", cancelledAt: new Date() },
  });
  await db.payment.updateMany({ where: { bookingId: { in: ids }, status: "PENDING", provider: { in: ["GIFT_CARD", "STORE_CREDIT"] } }, data: { status: "FAILED" } });
  return ids.length;
}

export async function joinWaitlist({ serviceSlug, date, name, phone, email, window = "ANY", clientId = null }) {
  const service = await db.service.findUnique({ where: { slug: serviceSlug } });
  if (!service) throw new BookingError("NOT_FOUND", "Treatment not found.");
  const e164 = normalizePhone(phone);
  if (!e164) throw new BookingError("INVALID", "Please enter a valid phone number.");
  return db.waitlistEntry.create({
    data: { serviceId: service.id, date: fromLagos(date, "00:00"), name, phone: e164, email: email || null, window, clientId },
  });
}

/** Price a specific start time for the summary panel (runs the engine for that instant). */
export async function quoteForStart(planRequest, startIso, preference, client, opts = {}) {
  const [plan, branch] = await Promise.all([buildPlan(planRequest), getBranch()]);
  const start = new Date(startIso);
  const date = lagosDateKey(start);
  const ctx = await loadContext(db, branch, date, date);
  const [slot] = findSlots(engineInput(plan, ctx, branch, date, preference, start));
  if (!slot) throw new BookingError("SLOT_TAKEN", "Sorry — that time is no longer available.");
  const q = await quote({ plan, assignments: slot.assignments, client, chosenStaffId: preference.staffId, ...opts });
  const staff = await db.staff.findMany({ where: { id: { in: slot.assignments.map((a) => a.staffId) } }, select: { id: true, firstName: true } });
  const names = new Map(staff.map((s) => [s.id, s.firstName]));
  return {
    start: slot.start.toISOString(),
    end: slot.end.toISOString(),
    therapists: [...new Set(slot.assignments.map((a) => names.get(a.staffId)))],
    lines: q.lines.map((l) => ({
      label: plan.steps[l.stepIndex].service.name,
      guestIndex: l.guestIndex,
      price: l.price,
      addOns: l.addOns,
      coveredByCredit: Boolean(l.creditId),
    })),
    subtotal: q.subtotal,
    creditCovered: q.creditCovered,
    discount: q.discount,
    promoError: q.promoError,
    giftCardApplied: q.giftCardApplied,
    giftCardError: q.giftCardError,
    giftCardBalance: q.giftCard?.balance ?? null,
    storeCreditApplied: q.storeCreditApplied,
    storeCreditAvailable: q.storeCreditAvailable,
    memberPct: q.memberPct,
    total: q.total,
    remaining: q.remaining,
    deposit: q.deposit,
    depositPercent: q.depositPercent,
    fullPrepayRequired: q.fullPrepayRequired,
    dueNow: q.dueNow,
    payAtSpa: q.payAtSpa,
  };
}
