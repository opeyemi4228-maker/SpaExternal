"use server";

import { z } from "zod";
import { redirect } from "next/navigation";
import { revalidatePath } from "next/cache";
import { db } from "@/lib/db";
import { getCart, priceCart, getCartId, clearCartCookie } from "@/lib/cart";
import { getCurrentClient } from "@/lib/session";
import { placeOrder, releasePendingOrdersFor, getOrderByToken, OrderError } from "@/lib/orders";
import { normalizePhone } from "@/lib/phone";
import { rateLimit } from "@/lib/rate-limit";
import { clientIp } from "@/lib/audit";

const schema = z.object({
  name: z.string().trim().min(2, "Please enter your full name").max(100),
  email: z.string().trim().email("Please enter a valid email"),
  phone: z.string().trim().min(10, "Please enter your phone number"),
  fulfilment: z.enum(["DELIVERY", "PICKUP"]).optional(),
  zoneId: z.string().optional(),
  line1: z.string().trim().max(200).optional(),
  area: z.string().trim().max(100).optional(),
  city: z.string().trim().max(100).optional(),
  giftMessage: z.string().trim().max(500).optional(),
  notes: z.string().trim().max(1000).optional(),
  marketingConsent: z.string().optional(),
  acceptTerms: z.literal("on", { message: "Please accept the terms to continue." }),
});

export async function checkoutAction(_prev, formData) {
  const ip = (await clientIp()) ?? "local";
  if (!rateLimit(`checkout:${ip}`, 10, 10 * 60_000).ok) return { ok: false, error: "Too many attempts. Please wait a few minutes." };
  const parsed = schema.safeParse(Object.fromEntries(formData));
  if (!parsed.success) return { ok: false, errors: z.flattenError(parsed.error).fieldErrors };
  const d = parsed.data;

  const phone = normalizePhone(d.phone);
  if (!phone) return { ok: false, errors: { phone: ["Please enter a valid Nigerian phone number."] } };
  if (d.fulfilment === "DELIVERY" && !d.zoneId) return { ok: false, errors: { zoneId: ["Choose your delivery area."] } };
  if (d.fulfilment === "DELIVERY" && !d.line1) return { ok: false, errors: { line1: ["Add your street address."] } };

  const cartId = await getCartId();
  if (!cartId) return { ok: false, error: "Your bag is empty." };
  // A fresh attempt replaces this customer's earlier unpaid one, so the stock it reserved counts again.
  await releasePendingOrdersFor({ phone, email: d.email });
  const raw = await db.cart.findUnique({ where: { id: cartId }, include: { items: { include: { product: { include: { stock: true } } }, orderBy: { createdAt: "asc" } } } });
  if (!raw || !raw.items.length) return { ok: false, error: "Your bag is empty." };
  const zone = d.fulfilment === "DELIVERY" && d.zoneId ? await db.deliveryZone.findUnique({ where: { id: d.zoneId } }) : null;
  const cart = await priceCart(raw, { zone, fulfilment: d.fulfilment });

  let result;
  try {
    result = await placeOrder({
      cart,
      client: await getCurrentClient(),
      details: {
        name: d.name,
        email: d.email,
        phone,
        fulfilment: d.fulfilment,
        zoneId: zone?.id,
        address: zone ? { line1: d.line1, area: d.area, city: d.city || "Lagos", zone: zone.name } : null,
        giftMessage: d.giftMessage,
        notes: d.notes,
        marketingConsent: d.marketingConsent === "on",
      },
    });
  } catch (err) {
    if (err instanceof OrderError) return { ok: false, error: err.message };
    console.error("[checkout]", err);
    return { ok: false, error: "We couldn't start your payment. Please try again, or message us on WhatsApp." };
  }
  // The bag stays until payment succeeds (see settleCartAfterOrder), so a declined card can simply retry.
  if (!result.payUrl) await settleCart(cartId);
  redirect(result.payUrl ?? `/orders/${result.token}?new=1`);
}

async function settleCart(cartId) {
  await db.cart.update({ where: { id: cartId }, data: { convertedAt: new Date() } });
  await clearCartCookie();
}

/**
 * Called by the order page once an order is paid: empties the bag that produced
 * it. Only the browser holding that bag can clear it, and only for its own order.
 */
export async function settleCartAfterOrder(token) {
  const order = await getOrderByToken(token);
  if (!order || ["PENDING_PAYMENT", "CANCELLED"].includes(order.status)) return { ok: false };
  const cartId = await getCartId();
  if (!cartId) return { ok: true };
  const cart = await db.cart.findUnique({ where: { id: cartId }, select: { phone: true, email: true } });
  if (cart?.phone !== order.phone || cart?.email !== order.email) return { ok: false };
  await settleCart(cartId);
  revalidatePath("/", "layout");
  return { ok: true };
}

export async function cartSummaryFor(zoneId, fulfilment) {
  const cartId = await getCartId();
  if (!cartId) return null;
  const raw = await db.cart.findUnique({ where: { id: cartId }, include: { items: { include: { product: { include: { stock: true } } } } } });
  if (!raw) return null;
  const zone = zoneId ? await db.deliveryZone.findUnique({ where: { id: zoneId } }) : null;
  const c = await priceCart(raw, { zone, fulfilment });
  return { subtotal: c.subtotal, discount: c.discount, deliveryFee: c.deliveryFee, total: c.total };
}
