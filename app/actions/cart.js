"use server";

import { revalidatePath } from "next/cache";
import { z } from "zod";
import { db } from "@/lib/db";
import { getCartId, getCart } from "@/lib/cart";
import { getBranch, getRules } from "@/lib/settings";
import { normalizePhone } from "@/lib/phone";
import { fromLagos, isDateKey, lagosDateKey } from "@/lib/time";
import { rateLimit } from "@/lib/rate-limit";
import { clientIp } from "@/lib/audit";

async function stockFor(productId) {
  const branch = await getBranch();
  const s = await db.productStock.findUnique({ where: { productId_branchId: { productId, branchId: branch.id } } });
  return s?.onHand ?? 0;
}

export async function addProductToCart(productId, quantity = 1) {
  const ip = await clientIp();
  if (!rateLimit(`cart:${ip}`, 60, 60_000).ok) return { ok: false, error: "Too many requests. Please slow down." };
  const product = await db.product.findUnique({ where: { id: String(productId) } });
  if (!product?.isPublished || product.type !== "RETAIL") return { ok: false, error: "This product isn't available." };
  const qty = Math.max(1, Math.min(20, Number(quantity) || 1));
  const cartId = await getCartId({ create: true });
  const existing = await db.cartItem.findFirst({ where: { cartId, productId: product.id, kind: "PRODUCT" } });
  const wanted = (existing?.quantity ?? 0) + qty;
  const onHand = await stockFor(product.id);
  if (onHand <= 0) return { ok: false, error: "Sorry, this is out of stock." };
  if (wanted > onHand) return { ok: false, error: `Only ${onHand} left in stock.` };
  if (existing) await db.cartItem.update({ where: { id: existing.id }, data: { quantity: wanted } });
  else await db.cartItem.create({ data: { cartId, kind: "PRODUCT", productId: product.id, quantity: qty } });
  revalidatePath("/", "layout");
  return { ok: true, name: product.name };
}

export async function updateCartItem(itemId, quantity) {
  const cartId = await getCartId();
  if (!cartId) return { ok: false };
  const item = await db.cartItem.findFirst({ where: { id: String(itemId), cartId } });
  if (!item) return { ok: false };
  const qty = Number(quantity);
  if (!qty || qty < 1) {
    await db.cartItem.delete({ where: { id: item.id } });
  } else {
    if (item.kind === "PRODUCT") {
      const onHand = await stockFor(item.productId);
      if (qty > onHand) return { ok: false, error: `Only ${onHand} left in stock.` };
    }
    if (item.kind === "GIFT_CARD") return { ok: false, error: "Add another gift card to send more than one." };
    await db.cartItem.update({ where: { id: item.id }, data: { quantity: Math.min(qty, 20) } });
  }
  revalidatePath("/", "layout");
  return { ok: true };
}

export async function removeCartItem(itemId) {
  return updateCartItem(itemId, 0);
}

export async function applyPromoCode(code) {
  const cartId = await getCartId();
  if (!cartId) return { ok: false, error: "Your bag is empty." };
  const clean = String(code ?? "").trim().toUpperCase().slice(0, 40);
  await db.cart.update({ where: { id: cartId }, data: { promoCode: clean || null } });
  const cart = await getCart();
  if (clean && cart.promoError) {
    await db.cart.update({ where: { id: cartId }, data: { promoCode: null } });
    return { ok: false, error: cart.promoError };
  }
  revalidatePath("/", "layout");
  return { ok: true };
}

const giftSchema = z.object({
  amount: z.coerce.number().int(),
  recipientName: z.string().trim().min(1, "Who is it for?").max(80),
  recipientEmail: z.string().trim().email("Enter a valid email").optional().or(z.literal("")),
  recipientPhone: z.string().trim().optional().or(z.literal("")),
  fromName: z.string().trim().min(1, "Add your name").max(80),
  message: z.string().trim().max(300).optional().or(z.literal("")),
  deliverOn: z.string().optional().or(z.literal("")),
  design: z.enum(["sage", "clay", "midnight", "blush"]).default("sage"),
});

export async function addGiftCardToCart(_prev, formData) {
  const rules = await getRules();
  const parsed = giftSchema.safeParse(Object.fromEntries(formData));
  if (!parsed.success) return { ok: false, errors: z.flattenError(parsed.error).fieldErrors };
  const d = parsed.data;
  const errors = {};
  if (d.amount < rules.giftCard.minAmount || d.amount > rules.giftCard.maxAmount) {
    errors.amount = [`Choose between ₦${rules.giftCard.minAmount.toLocaleString()} and ₦${rules.giftCard.maxAmount.toLocaleString()}.`];
  }
  const phone = d.recipientPhone ? normalizePhone(d.recipientPhone) : null;
  if (d.recipientPhone && !phone) errors.recipientPhone = ["Enter a valid phone number."];
  if (!d.recipientEmail && !phone) errors.recipientEmail = ["Add the recipient's WhatsApp number or email so we can deliver it."];
  let deliverAt = new Date();
  if (d.deliverOn) {
    if (!isDateKey(d.deliverOn) || d.deliverOn < lagosDateKey()) errors.deliverOn = ["Choose today or a future date."];
    else if (d.deliverOn > lagosDateKey()) deliverAt = fromLagos(d.deliverOn, "08:00");
  }
  if (Object.keys(errors).length) return { ok: false, errors };

  const cartId = await getCartId({ create: true });
  await db.cartItem.create({
    data: {
      cartId,
      kind: "GIFT_CARD",
      quantity: 1,
      meta: { amount: d.amount, recipientName: d.recipientName, recipientEmail: d.recipientEmail || null, recipientPhone: phone, fromName: d.fromName, message: d.message || null, deliverAt: deliverAt.toISOString(), design: d.design },
    },
  });
  revalidatePath("/", "layout");
  return { ok: true };
}

export async function addPackageToCart(packageId) {
  const pkg = await db.package.findUnique({ where: { id: String(packageId) } });
  if (!pkg?.isActive) return { ok: false, error: "This package isn't available." };
  const cartId = await getCartId({ create: true });
  const existing = await db.cartItem.findFirst({ where: { cartId, kind: "PACKAGE", packageId: pkg.id } });
  if (existing) await db.cartItem.update({ where: { id: existing.id }, data: { quantity: { increment: 1 } } });
  else await db.cartItem.create({ data: { cartId, kind: "PACKAGE", packageId: pkg.id, quantity: 1 } });
  revalidatePath("/", "layout");
  return { ok: true, name: pkg.name };
}

export async function notifyWhenInStock(productId, contact) {
  const value = String(contact ?? "").trim().toLowerCase();
  const ok = value.includes("@") ? /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(value) : Boolean(normalizePhone(value));
  if (!ok) return { ok: false, error: "Enter an email or phone number." };
  const normalized = value.includes("@") ? value : normalizePhone(value);
  await db.stockNotification.upsert({
    where: { productId_contact: { productId: String(productId), contact: normalized } },
    create: { productId: String(productId), contact: normalized },
    update: {},
  });
  return { ok: true };
}

/** What the "added to bag" drawer shows: the bag at a glance and how far from free delivery. */
export async function getBagSummary() {
  const cart = await getCart();
  return {
    count: cart.count,
    subtotal: cart.subtotal,
    productsSubtotal: cart.productsSubtotal,
    freeDeliveryOver: cart.freeDeliveryOver ?? null,
    hasPhysical: cart.hasPhysical,
    items: cart.items.map((i) => ({ id: i.id, name: i.name, subtitle: i.subtitle, image: i.image, quantity: i.quantity, total: i.total, href: i.href, productId: i.productId ?? null })),
  };
}
