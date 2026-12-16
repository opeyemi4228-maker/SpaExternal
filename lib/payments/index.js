/**
 * One entry point for "a payment succeeded", shared by the browser callback,
 * the Paystack webhook and the test checkout. Verifies with Paystack (live
 * mode), checks the amount, then routes to the booking / order / membership
 * finaliser. Every finaliser is idempotent, so callback + webhook racing is safe.
 */
import "server-only";
import { db } from "../db";
import * as paystack from "./paystack";
import { finalizeBooking } from "../booking";
import { finalizeOrder } from "../orders";
import { finalizeMembershipPayment } from "../memberships";
import { finalizeCourseApplication } from "../institute";

export async function handlePaymentSuccess(ref, { trustedTest = false } = {}) {
  const payment = await db.payment.findUnique({ where: { ref } });
  if (!payment) return { ok: false, reason: "UNKNOWN_PAYMENT" };

  let gateway = { paymentId: payment.id, gatewayRef: null, channel: "test", raw: null };
  if (payment.provider === "PAYSTACK") {
    const v = await paystack.verify(ref);
    if (!v.ok) {
      if (["failed", "abandoned", "reversed"].includes(v.status)) {
        await db.payment.updateMany({ where: { id: payment.id, status: "PENDING" }, data: { status: "FAILED", raw: v.raw } });
      }
      return { ok: false, reason: v.status, payment };
    }
    if (v.amount < payment.amount) {
      await db.payment.update({ where: { id: payment.id }, data: { status: "NEEDS_REVIEW", raw: v.raw } });
      return { ok: false, reason: "AMOUNT_MISMATCH", payment };
    }
    gateway = { paymentId: payment.id, gatewayRef: v.gatewayRef, channel: v.channel, raw: v.raw, authorization: v.authorization, customer: v.customer };
  } else if (payment.provider === "TEST") {
    if (!trustedTest) return { ok: false, reason: "TEST_NOT_CONFIRMED", payment };
  } else {
    return { ok: false, reason: "NOT_A_GATEWAY_PAYMENT", payment };
  }

  if (payment.purpose === "BOOKING") await finalizeBooking(payment.bookingId, gateway);
  else if (payment.purpose === "ORDER") await finalizeOrder(payment.orderId, gateway);
  else if (payment.purpose === "MEMBERSHIP") await finalizeMembershipPayment(payment.id, gateway);
  else if (payment.purpose === "COURSE") await finalizeCourseApplication(payment.courseApplicationId, gateway);
  return { ok: true, payment: await db.payment.findUnique({ where: { id: payment.id } }) };
}

export async function markPaymentFailed(ref) {
  await db.payment.updateMany({ where: { ref, status: "PENDING" }, data: { status: "FAILED" } });
}

/** Where to send the client after a payment, by purpose. */
export async function destinationFor(payment) {
  if (payment.purpose === "BOOKING") {
    const b = await db.booking.findUnique({ where: { id: payment.bookingId }, select: { manageToken: true } });
    return `/booking/${b.manageToken}?new=1`;
  }
  if (payment.purpose === "ORDER") {
    const o = await db.order.findUnique({ where: { id: payment.orderId }, select: { accessToken: true } });
    return `/orders/${o.accessToken}?new=1`;
  }
  if (payment.purpose === "COURSE") {
    const a = await db.courseApplication.findUnique({ where: { id: payment.courseApplicationId }, select: { accessToken: true } });
    return `/institute/application/${a.accessToken}?new=1`;
  }
  return "/account/membership?welcome=1";
}

/** Where to send the client when a payment fails or is declined, by purpose. */
export function failureDestination(purpose) {
  return { BOOKING: "/book?payment=failed", ORDER: "/checkout?payment=failed", MEMBERSHIP: "/memberships?payment=failed", COURSE: "/institute?payment=failed" }[purpose] ?? "/";
}
