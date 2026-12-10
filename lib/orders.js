/**
 * Orders (spec §6.4, §8.2, §8.6): checkout, stock reservation, fulfilment of
 * gift cards and packages on payment, and status updates.
 *
 * Stock: one shared count per product (ProductStock) for the desk and the web.
 * Checkout reserves stock with a conditional decrement (`onHand >= qty`) inside
 * the order transaction — overselling is impossible even under concurrent
 * checkouts. Unpaid orders release their stock after 30 minutes.
 */
import "server-only";
import { db } from "./db";
import { getBranch, getRules } from "./settings";
import { orderRef, paymentRef, secretToken, giftCardCode } from "./ids";
import { addMinutes, addDays } from "./time";
import { notify, alertStaff } from "./notify";
import { findOrCreateClient, rewardReferrerIfDue } from "./clients";
import { loyaltyPointsFor } from "./pricing";
import { normalizePhone } from "./phone";
import * as paystack from "./payments/paystack";
import { audit } from "./audit";

export class OrderError extends Error {
  constructor(code, message) {
    super(message);
    this.code = code;
  }
}

export const ORDER_STATUS_LABEL = {
  PENDING_PAYMENT: "Awaiting payment",
  PAID: "Paid",
  PACKED: "Packed",
  DISPATCHED: "On its way",
  READY_FOR_PICKUP: "Ready for pickup",
  DELIVERED: "Delivered",
  CANCELLED: "Cancelled",
  REFUNDED: "Refunded",
};

/**
 * Create an order from a priced cart and start payment.
 * details: { name, email, phone, fulfilment, address:{line1, area, city}, zoneId, giftMessage, notes, marketingConsent }
 */
export async function placeOrder({ cart, details, client: sessionClient }) {
  const rules = await getRules();
  const branch = await getBranch();
  if (!cart.items.length) throw new OrderError("EMPTY", "Your bag is empty.");
  const unavailable = cart.items.find((i) => !i.available);
  if (unavailable) throw new OrderError("STOCK", `Sorry — ${unavailable.name} is no longer available in that quantity.`);

  const phone = normalizePhone(details.phone);
  if (!phone) throw new OrderError("INVALID", "Please enter a valid phone number.");
  const fulfilment = cart.hasPhysical ? details.fulfilment : "DIGITAL";
  if (cart.hasPhysical && !["DELIVERY", "PICKUP"].includes(fulfilment)) throw new OrderError("INVALID", "Choose delivery or pickup.");
  if (fulfilment === "DELIVERY" && (!details.zoneId || !details.address?.line1)) throw new OrderError("INVALID", "Please add a delivery address and area.");

  const order = await db.$transaction(async (tx) => {
    const [first, ...rest] = details.name.trim().split(/\s+/);
    const client = sessionClient ?? (await findOrCreateClient({ firstName: first, lastName: rest.join(" "), phone, email: details.email }, tx));

    // Reserve stock.
    for (const it of cart.items.filter((i) => i.kind === "PRODUCT")) {
      const updated = await tx.productStock.updateMany({
        where: { productId: it.productId, branchId: branch.id, onHand: { gte: it.quantity } },
        data: { onHand: { decrement: it.quantity } },
      });
      if (!updated.count) throw new OrderError("STOCK", `Sorry — ${it.name} just sold out.`);
    }

    const created = await tx.order.create({
      data: {
        ref: orderRef(),
        accessToken: secretToken(),
        clientId: client.id,
        channel: "WEB",
        status: "PENDING_PAYMENT",
        name: details.name.trim(),
        email: details.email.trim().toLowerCase(),
        phone,
        fulfilment,
        address: fulfilment === "DELIVERY" ? details.address : undefined,
        zoneId: fulfilment === "DELIVERY" ? details.zoneId : null,
        subtotal: cart.subtotal,
        discount: cart.discount,
        deliveryFee: cart.deliveryFee,
        total: cart.total,
        promotionId: cart.promotion?.id ?? null,
        giftMessage: details.giftMessage?.slice(0, 500) || null,
        notes: details.notes?.slice(0, 1000) || null,
        holdExpiresAt: addMinutes(new Date(), rules.order.holdMinutes),
        items: {
          create: cart.items.map((i) => ({
            kind: i.kind,
            productId: i.productId ?? null,
            packageId: i.packageId ?? null,
            name: i.name,
            unitPrice: i.unitPrice,
            quantity: i.quantity,
            total: i.total,
            meta: i.meta ?? undefined,
          })),
        },
        statusHistory: { create: { status: "PENDING_PAYMENT", actor: "client" } },
      },
    });
    for (const it of cart.items.filter((i) => i.kind === "PRODUCT")) {
      await tx.stockMovement.create({ data: { productId: it.productId, branchId: branch.id, quantity: -it.quantity, reason: "SALE", reference: created.ref } });
    }
    const payment = await tx.payment.create({
      data: {
        ref: paymentRef("OR"),
        provider: paystack.isLive() ? "PAYSTACK" : "TEST",
        purpose: "ORDER",
        amount: created.total,
        orderId: created.id,
        email: created.email,
      },
    });
    await tx.cart.update({ where: { id: cart.id }, data: { email: created.email, phone, clientId: client.id } });
    if (details.marketingConsent) {
      await tx.client.update({ where: { id: client.id }, data: { marketingConsent: { whatsapp: true, email: true, sms: false, updatedAt: new Date().toISOString() } } });
    }
    return { ...created, payment };
  }, { timeout: 20000, maxWait: 10000 });

  if (order.total === 0) {
    await finalizeOrder(order.id, null);
    return { ref: order.ref, token: order.accessToken, confirmed: true };
  }
  const { url } = await paystack.initialize({
    ref: order.payment.ref,
    amount: order.total,
    email: order.email,
    callbackUrl: `${process.env.NEXT_PUBLIC_SITE_URL}/payments/callback`,
    metadata: { purpose: "ORDER", orderRef: order.ref },
  });
  return { ref: order.ref, token: order.accessToken, payUrl: url };
}

/** Payment confirmed → PAID, issue gift cards/credits, loyalty, alerts. Idempotent. */
export async function finalizeOrder(orderId, gateway) {
  const rules = await getRules();
  const branch = await getBranch();
  const result = await db.$transaction(async (tx) => {
    if (gateway) {
      await tx.payment.updateMany({
        where: { id: gateway.paymentId, status: { in: ["PENDING", "FAILED"] } },
        data: { status: "SUCCESS", paidAt: new Date(), gatewayRef: gateway.gatewayRef, channel: gateway.channel, raw: gateway.raw ?? undefined },
      });
    }
    const order = await tx.order.findUnique({ where: { id: orderId }, include: { items: true, client: true } });
    if (!order) return null;
    if (order.status !== "PENDING_PAYMENT" && !(order.status === "CANCELLED" && order.stockReleased)) return { order, already: true };

    // Paid after stock was released: take it again if we can; otherwise flag.
    if (order.stockReleased) {
      for (const it of order.items.filter((i) => i.kind === "PRODUCT")) {
        const ok = await tx.productStock.updateMany({ where: { productId: it.productId, branchId: branch.id, onHand: { gte: it.quantity } }, data: { onHand: { decrement: it.quantity } } });
        if (!ok.count) {
          if (gateway) await tx.payment.update({ where: { id: gateway.paymentId }, data: { status: "NEEDS_REVIEW" } });
          return { order, stockProblem: true };
        }
        await tx.stockMovement.create({ data: { productId: it.productId, branchId: branch.id, quantity: -it.quantity, reason: "SALE", reference: order.ref } });
      }
    }

    const issued = { giftCards: [], credits: [] };
    for (const it of order.items) {
      if (it.kind === "GIFT_CARD") {
        const m = it.meta ?? {};
        const deliverAt = m.deliverAt ? new Date(m.deliverAt) : new Date();
        const card = await tx.giftCard.create({
          data: {
            code: giftCardCode(),
            initialValue: it.unitPrice,
            balance: it.unitPrice,
            buyerClientId: order.clientId,
            buyerName: m.fromName || order.name,
            buyerEmail: order.email,
            recipientName: m.recipientName,
            recipientEmail: m.recipientEmail || null,
            recipientPhone: m.recipientPhone ? normalizePhone(m.recipientPhone) : null,
            message: m.message || null,
            design: m.design || "sage",
            deliverAt,
            expiresAt: addDays(new Date(), rules.giftCard.validityMonths * 30),
            status: "ACTIVE",
            orderId: order.id,
            transactions: { create: { amount: it.unitPrice, type: "ISSUE", orderId: order.id } },
          },
        });
        issued.giftCards.push(card);
      }
      if (it.kind === "PACKAGE") {
        const pkg = await tx.package.findUnique({ where: { id: it.packageId }, include: { items: { include: { service: true } } } });
        const expiresAt = addDays(new Date(), pkg.validityDays);
        for (let n = 0; n < it.quantity; n++) {
          for (const pi of pkg.items) {
            const credit = await tx.clientCredit.create({
              data: {
                clientId: order.clientId,
                serviceId: pi.serviceId,
                packageId: pkg.id,
                source: "PACKAGE",
                total: pi.quantity,
                remaining: pi.quantity,
                unitValue: pi.service.price,
                expiresAt,
              },
            });
            issued.credits.push({ credit, pkg });
          }
        }
      }
    }

    const points = loyaltyPointsFor(order.total, rules);
    if (points > 0 && order.clientId) {
      await tx.client.update({ where: { id: order.clientId }, data: { loyaltyPoints: { increment: points } } });
      await tx.loyaltyTransaction.create({ data: { clientId: order.clientId, points, reason: "EARN", reference: order.ref } });
    }
    if (order.promotionId) await tx.promotion.update({ where: { id: order.promotionId }, data: { usedCount: { increment: 1 } } });
    const paid = await tx.order.update({
      where: { id: order.id },
      data: {
        status: "PAID",
        paidAt: new Date(),
        holdExpiresAt: null,
        stockReleased: false,
        statusHistory: { create: { status: "PAID", actor: "system" } },
      },
    });
    return { order: paid, issued, items: order.items };
  }, { timeout: 20000, maxWait: 10000 });

  if (!result || result.already) return result;
  if (result.stockProblem) {
    await alertStaff("staff_alert", { subject: `Order ${result.order.ref} paid but out of stock`, text: `Order ${result.order.ref} was paid after its reservation lapsed and an item is now out of stock. Contact ${result.order.name} (${result.order.phone}).` }, { kind: "orders" });
    return result;
  }

  const o = result.order;
  const to = { phone: o.phone, email: o.email };
  await notify({ template: "order_confirmed", vars: { name: o.name.split(" ")[0], ref: o.ref, total: o.total, fulfilment: o.fulfilment, token: o.accessToken }, to, clientId: o.clientId, orderId: o.id });

  for (const card of result.issued.giftCards) {
    await notify({
      template: "gift_card_receipt",
      vars: { amount: card.initialValue, recipient: card.recipientName, deliverAt: card.deliverAt, code: card.code },
      to: { email: o.email },
      clientId: o.clientId,
      orderId: o.id,
    });
    await notify({
      template: "gift_card_delivered",
      vars: { buyer: card.buyerName, amount: card.initialValue, message: card.message, code: card.code, expiresAt: card.expiresAt },
      to: { phone: card.recipientPhone, email: card.recipientEmail },
      orderId: o.id,
      scheduledFor: card.deliverAt > new Date() ? card.deliverAt : null,
    });
  }
  const pkgs = new Map();
  for (const { credit, pkg } of result.issued.credits) pkgs.set(pkg.id, { pkg, credits: (pkgs.get(pkg.id)?.credits ?? 0) + credit.total, expiresAt: credit.expiresAt });
  for (const { pkg, credits, expiresAt } of pkgs.values()) {
    await notify({ template: "package_purchased", vars: { packageName: pkg.name, credits, expiresAt }, to, clientId: o.clientId, orderId: o.id });
  }

  const productItems = result.items.filter((i) => i.kind === "PRODUCT");
  if (productItems.length) {
    await alertStaff("staff_new_order", { ref: o.ref, items: productItems.reduce((s, i) => s + i.quantity, 0), total: o.total, fulfilment: o.fulfilment }, { kind: "orders" });
    const stock = await db.productStock.findMany({ where: { branchId: branch.id, productId: { in: productItems.map((i) => i.productId) } }, include: { product: true } });
    for (const s of stock) {
      if (s.onHand <= s.product.reorderLevel) {
        await alertStaff("staff_low_stock", { product: s.product.name, onHand: s.onHand, reorderLevel: s.product.reorderLevel }, { kind: "inventory" });
      }
    }
  }
  if (o.clientId) await rewardReferrerIfDue(o.clientId);
  await audit({ actorType: "CLIENT", actorId: o.clientId, action: "ORDER_PAID", entity: "Order", entityId: o.id, after: { ref: o.ref, total: o.total } });
  return result;
}

/** Cancel one unpaid order and give its stock back. Safe to race: only one caller wins the claim. */
async function releaseOrder(order, note) {
  const branch = await getBranch();
  await db.$transaction(async (tx) => {
    const claimed = await tx.order.updateMany({ where: { id: order.id, status: "PENDING_PAYMENT", stockReleased: false }, data: { status: "CANCELLED", stockReleased: true } });
    if (!claimed.count) return;
    for (const it of order.items.filter((i) => i.kind === "PRODUCT")) {
      await tx.productStock.update({ where: { productId_branchId: { productId: it.productId, branchId: branch.id } }, data: { onHand: { increment: it.quantity } } });
      await tx.stockMovement.create({ data: { productId: it.productId, branchId: branch.id, quantity: it.quantity, reason: "RELEASE", reference: order.ref } });
    }
    await tx.orderStatusEvent.create({ data: { orderId: order.id, status: "CANCELLED", note, actor: "system" } });
  });
}

/** Unpaid orders past their hold give their stock back. */
export async function releaseExpiredOrders() {
  const stale = await db.order.findMany({
    where: { status: "PENDING_PAYMENT", stockReleased: false, holdExpiresAt: { lt: new Date() } },
    include: { items: true },
    take: 100,
  });
  for (const o of stale) await releaseOrder(o, "Payment not completed — stock released");
  return stale.length;
}

/**
 * A client checking out again abandons their earlier unpaid web orders, so the
 * stock those orders reserved is available to the new attempt. If an abandoned
 * payment still completes, finalizeOrder re-takes the stock (or flags it).
 */
export async function releasePendingOrdersFor({ phone, email }) {
  const pending = await db.order.findMany({
    where: { phone, email: email.trim().toLowerCase(), channel: "WEB", status: "PENDING_PAYMENT", stockReleased: false },
    include: { items: true },
  });
  for (const o of pending) await releaseOrder(o, "Replaced by a new checkout — stock released");
}

/** Order for the client-facing status page (by unguessable access token). */
export async function getOrderByToken(token) {
  if (!token || typeof token !== "string" || token.length > 100) return null;
  return db.order.findUnique({
    where: { accessToken: token },
    include: {
      items: { include: { product: { select: { slug: true, images: true, brand: true, size: true } } } },
      zone: true,
      statusHistory: { orderBy: { createdAt: "asc" } },
      payments: { orderBy: { createdAt: "desc" }, take: 1 },
      giftCards: { select: { id: true, recipientName: true, initialValue: true, deliverAt: true } },
    },
  });
}

const NEXT_STATUSES = {
  PAID: ["PACKED", "READY_FOR_PICKUP", "CANCELLED", "REFUNDED"],
  PACKED: ["DISPATCHED", "READY_FOR_PICKUP"],
  DISPATCHED: ["DELIVERED"],
  READY_FOR_PICKUP: ["DELIVERED"],
  DELIVERED: ["REFUNDED"],
};
export const allowedNextStatuses = (s) => NEXT_STATUSES[s] ?? [];

/** Staff move an order along the fulfilment queue; the client is notified. */
export async function updateOrderStatus(orderId, status, { note = null, trackingUrl = null, staff }) {
  const order = await db.order.findUnique({ where: { id: orderId } });
  if (!order) throw new OrderError("NOT_FOUND", "Order not found.");
  if (!allowedNextStatuses(order.status).includes(status)) throw new OrderError("INVALID", `Can't move from ${order.status} to ${status}.`);

  const updated = await db.order.update({
    where: { id: orderId },
    data: {
      status,
      trackingUrl: trackingUrl || order.trackingUrl,
      statusHistory: { create: { status, note, actor: `${staff.firstName} ${staff.lastName}` } },
    },
  });
  await audit({ actorType: "STAFF", actorId: staff.id, action: "ORDER_STATUS", entity: "Order", entityId: orderId, before: { status: order.status }, after: { status, note } });

  if (["DISPATCHED", "READY_FOR_PICKUP", "DELIVERED", "CANCELLED", "REFUNDED"].includes(status)) {
    const label = status === "READY_FOR_PICKUP" ? "Ready for pickup at the spa" : ORDER_STATUS_LABEL[status];
    await notify({
      template: "order_status",
      vars: { ref: updated.ref, statusLabel: label, note, trackingUrl: updated.trackingUrl, token: updated.accessToken },
      to: { phone: updated.phone, email: updated.email },
      clientId: updated.clientId,
      orderId,
    });
  }
  return updated;
}
