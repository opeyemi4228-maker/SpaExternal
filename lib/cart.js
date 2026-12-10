/**
 * Cart (spec §6.4): products, gift cards and packages in one basket. Stored in
 * the database (so abandoned carts can be reported and reminded) and found by an
 * httpOnly cookie.
 */
import "server-only";
import { cookies } from "next/headers";
import { cache } from "react";
import { db } from "./db";
import { getBranch, getRules } from "./settings";
import { getCurrentClient, getClientId } from "./session";
import { evaluatePromotion } from "./pricing";
import { activeMembership } from "./clients";
import { percentOf } from "./money";

const COOKIE = "rs_cart";

export async function getCartId({ create = false } = {}) {
  const jar = await cookies();
  const existing = jar.get(COOKIE)?.value;
  if (existing) {
    const cart = await db.cart.findUnique({ where: { id: existing }, select: { id: true, convertedAt: true } });
    if (cart && !cart.convertedAt) return cart.id;
  }
  if (!create) return null;
  const cart = await db.cart.create({ data: { clientId: await getClientId() } });
  jar.set(COOKIE, cart.id, { httpOnly: true, sameSite: "lax", secure: process.env.NODE_ENV === "production", path: "/", maxAge: 60 * 60 * 24 * 30 });
  return cart.id;
}

export async function clearCartCookie() {
  (await cookies()).delete(COOKIE);
}

/** Cart with priced lines and totals. Cached per request. */
export const getCart = cache(async () => {
  const id = await getCartId();
  if (!id) return emptyCart();
  const cart = await db.cart.findUnique({
    where: { id },
    include: { items: { include: { product: { include: { stock: true } } }, orderBy: { createdAt: "asc" } } },
  });
  if (!cart) return emptyCart();
  return priceCart(cart);
});

function emptyCart() {
  return { id: null, items: [], count: 0, subtotal: 0, productsSubtotal: 0, discount: 0, total: 0, promoCode: null, hasPhysical: false };
}

export async function priceCart(cart, { zone = null, fulfilment = null } = {}) {
  const branch = await getBranch();
  const rules = await getRules();
  const client = await getCurrentClient();
  const membership = client ? await activeMembership(client.id) : null;
  const retailPct = membership?.plan.retailDiscountPct ?? 0;

  const packageIds = cart.items.filter((i) => i.kind === "PACKAGE").map((i) => i.packageId);
  const packages = new Map((await db.package.findMany({ where: { id: { in: packageIds } } })).map((p) => [p.id, p]));

  const items = [];
  for (const it of cart.items) {
    if (it.kind === "PRODUCT" && it.product) {
      const onHand = it.product.stock.find((s) => s.branchId === branch.id)?.onHand ?? 0;
      const unit = retailPct ? it.product.price - percentOf(it.product.price, retailPct) : it.product.price;
      items.push({
        id: it.id,
        kind: it.kind,
        name: it.product.name,
        subtitle: [it.product.brand, it.product.size].filter(Boolean).join(" · "),
        image: it.product.images[0],
        href: `/shop/${it.product.slug}`,
        unitPrice: unit,
        listPrice: it.product.price,
        quantity: it.quantity,
        total: unit * it.quantity,
        productId: it.product.id,
        onHand,
        available: it.product.isPublished && onHand >= it.quantity,
        physical: true,
      });
    } else if (it.kind === "GIFT_CARD") {
      const m = it.meta ?? {};
      items.push({
        id: it.id,
        kind: it.kind,
        name: `Gift card · ₦${Number(m.amount).toLocaleString()}`,
        subtitle: `For ${m.recipientName} · delivered ${m.deliverAt ? new Date(m.deliverAt).toLocaleDateString("en-GB", { day: "numeric", month: "short" }) : "now"}`,
        image: null,
        href: "/gift-cards",
        unitPrice: Number(m.amount),
        quantity: 1,
        total: Number(m.amount),
        meta: m,
        available: true,
        physical: false,
      });
    } else if (it.kind === "PACKAGE") {
      const p = packages.get(it.packageId);
      if (!p) continue;
      items.push({
        id: it.id,
        kind: it.kind,
        name: p.name,
        subtitle: p.kind === "SERIES" ? `Treatment credits · valid ${Math.round(p.validityDays / 30)} months` : "Experience voucher",
        image: p.image,
        href: `/packages#${p.slug}`,
        unitPrice: p.price,
        quantity: it.quantity,
        total: p.price * it.quantity,
        packageId: p.id,
        available: p.isActive,
        physical: false,
      });
    }
  }

  const productsSubtotal = items.filter((i) => i.kind === "PRODUCT").reduce((s, i) => s + i.total, 0);
  const subtotal = items.reduce((s, i) => s + i.total, 0);
  const hasPhysical = items.some((i) => i.physical);

  let deliveryFee = 0;
  if (hasPhysical && fulfilment === "DELIVERY" && zone) {
    deliveryFee = productsSubtotal >= rules.order.freeDeliveryOver ? 0 : zone.fee;
  }

  let discount = 0;
  let promoError = null;
  let promotion = null;
  if (cart.promoCode) {
    promotion = await db.promotion.findUnique({ where: { code: cart.promoCode } });
    // Gift cards are cash-equivalent: never discounted.
    const services = items.filter((i) => i.kind === "PACKAGE").reduce((s, i) => s + i.total, 0);
    const r = evaluatePromotion(promotion, { services, products: productsSubtotal, delivery: deliveryFee, isFirstVisit: true });
    if (r.ok) {
      if (r.freeDelivery) deliveryFee = 0;
      else discount = r.discount;
    } else {
      promoError = r.reason;
      promotion = null;
    }
  }

  return {
    id: cart.id,
    items,
    count: items.reduce((s, i) => s + i.quantity, 0),
    subtotal,
    productsSubtotal,
    discount,
    deliveryFee,
    total: Math.max(0, subtotal - discount + deliveryFee),
    promoCode: cart.promoCode,
    promotion,
    promoError,
    hasPhysical,
    retailPct,
    freeDeliveryOver: rules.order.freeDeliveryOver,
  };
}

export async function cartCount() {
  const id = await getCartId();
  if (!id) return 0;
  const agg = await db.cartItem.aggregate({ where: { cartId: id }, _sum: { quantity: true } });
  return agg._sum.quantity ?? 0;
}
