/**
 * Price calculation (spec §5.4 price variations, §9.2 deposits, §9.6 promos).
 * Pure functions — shared by the booking flow, cart and tests.
 */
import { lagosParts } from "./time.js";
import { percentOf, roundUp100 } from "./money.js";

/**
 * Service price at a given time with a given therapist level.
 * priceRules: [{ type: "WEEKEND"|"PEAK"|"OFF_PEAK"|"SENIOR", pct, days?, from?, to? }]
 */
export function servicePrice(service, { start, staffLevel, memberDiscountPct = 0 } = {}) {
  let price = service.price;
  const rules = Array.isArray(service.priceRules) ? service.priceRules : [];
  if (start) {
    const p = lagosParts(new Date(start));
    const hhmm = `${String(p.hour).padStart(2, "0")}:${String(p.minute).padStart(2, "0")}`;
    for (const r of rules) {
      if (r.type === "WEEKEND" && (p.dow === 0 || p.dow === 6)) price += percentOf(service.price, r.pct);
      if ((r.type === "PEAK" || r.type === "OFF_PEAK") && (!r.days || r.days.includes(p.dow)) && hhmm >= r.from && hhmm < r.to) {
        price += percentOf(service.price, r.pct); // pct is negative for off-peak
      }
    }
  }
  const senior = rules.find((r) => r.type === "SENIOR");
  if (senior && staffLevel === "SENIOR") price += percentOf(service.price, senior.pct);
  if (memberDiscountPct) price -= percentOf(price, memberDiscountPct);
  return Math.max(0, Math.round(price / 100) * 100);
}

/** Lowest advertised price ("from ₦…") for menus. */
export function fromPrice(service) {
  const rules = Array.isArray(service.priceRules) ? service.priceRules : [];
  const offPeak = rules.filter((r) => r.type === "OFF_PEAK").reduce((m, r) => Math.min(m, r.pct), 0);
  return Math.round((service.price + percentOf(service.price, offPeak)) / 100) * 100;
}

/**
 * Validate a promotion against a basket. Returns { ok, discount, reason }.
 * basket: { services, products, delivery, isFirstVisit, now }
 */
export function evaluatePromotion(promo, basket) {
  const now = basket.now ?? new Date();
  if (!promo || !promo.isActive) return { ok: false, reason: "This code isn't valid." };
  if (promo.startsAt && now < new Date(promo.startsAt)) return { ok: false, reason: "This code isn't active yet." };
  if (promo.endsAt && now > new Date(promo.endsAt)) return { ok: false, reason: "This code has expired." };
  if (promo.usageLimit != null && promo.usedCount >= promo.usageLimit) return { ok: false, reason: "This code has been fully redeemed." };
  if (promo.firstVisitOnly && !basket.isFirstVisit) return { ok: false, reason: "This code is for first visits only." };

  const services = basket.services ?? 0;
  const products = basket.products ?? 0;
  const eligible = promo.appliesTo === "SERVICES" ? services : promo.appliesTo === "PRODUCTS" ? products : services + products;
  if (eligible <= 0) {
    return { ok: false, reason: promo.appliesTo === "PRODUCTS" ? "This code applies to shop products only." : "This code applies to treatments only." };
  }
  if (services + products < promo.minSpend) return { ok: false, reason: `Spend at least ₦${promo.minSpend.toLocaleString()} to use this code.` };

  let discount = 0;
  if (promo.type === "PERCENT") discount = percentOf(eligible, promo.value);
  else if (promo.type === "FIXED") discount = Math.min(promo.value, eligible);
  else if (promo.type === "FREE_DELIVERY") discount = basket.delivery ?? 0;
  return { ok: true, discount, freeDelivery: promo.type === "FREE_DELIVERY" };
}

/**
 * Amount to pay online for a booking.
 * total: after discounts and credits. Returns { deposit, full, depositPercent, depositRequired }.
 */
export function bookingDeposit({ total, rules, noShowCount = 0, isGroup = false, serviceRule = null }) {
  if (total <= 0) return { deposit: 0, full: 0, depositPercent: 0, depositRequired: false };
  if (noShowCount >= rules.deposit.noShowsForFullPrepay) {
    return { deposit: total, full: total, depositPercent: 100, depositRequired: true, reason: "FULL_PREPAY" };
  }
  let pct = isGroup ? rules.deposit.groupPercent : rules.deposit.onlinePercent;
  if (serviceRule?.none) pct = 0;
  if (serviceRule?.percent != null) pct = serviceRule.percent;
  const deposit = serviceRule?.fixed != null ? Math.min(serviceRule.fixed, total) : Math.min(total, roundUp100(percentOf(total, pct)));
  return { deposit, full: total, depositPercent: pct, depositRequired: deposit > 0 };
}

export function loyaltyPointsFor(amount, rules) {
  return Math.floor(amount * rules.loyalty.pointsPerNaira);
}

export function tierForSpend(annualSpend, rules) {
  return [...rules.loyalty.tiers].reverse().find((t) => annualSpend >= t.minSpend)?.id ?? "SILVER";
}
