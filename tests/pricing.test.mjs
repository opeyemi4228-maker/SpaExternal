import { test } from "node:test";
import assert from "node:assert/strict";
import { servicePrice, evaluatePromotion, bookingDeposit, loyaltyPointsFor } from "../lib/pricing.js";
import { DEFAULT_RULES } from "../lib/rules.js";
import { fromLagos } from "../lib/time.js";

const svc = { price: 30000, priceRules: [{ type: "WEEKEND", pct: 10 }, { type: "SENIOR", pct: 15 }, { type: "OFF_PEAK", pct: -10, days: [1, 2, 3, 4], from: "09:00", to: "12:00" }] };

test("weekend, senior and off-peak adjustments", () => {
  assert.equal(servicePrice(svc, { start: fromLagos("2027-03-06", "14:00") }), 33000); // Saturday
  assert.equal(servicePrice(svc, { start: fromLagos("2027-03-02", "10:00") }), 27000); // Tue morning
  assert.equal(servicePrice(svc, { start: fromLagos("2027-03-02", "14:00"), staffLevel: "SENIOR" }), 34500);
  assert.equal(servicePrice(svc, { start: fromLagos("2027-03-02", "14:00"), memberDiscountPct: 10 }), 27000);
});

test("deposit is 50% rounded up to ₦100; two no-shows means full prepayment", () => {
  assert.deepEqual(bookingDeposit({ total: 30500, rules: DEFAULT_RULES }).deposit, 15300);
  const r = bookingDeposit({ total: 30000, rules: DEFAULT_RULES, noShowCount: 2 });
  assert.equal(r.deposit, 30000);
  assert.equal(bookingDeposit({ total: 0, rules: DEFAULT_RULES }).depositRequired, false);
});

test("promotions", () => {
  const base = { isActive: true, appliesTo: "ALL", minSpend: 0, usedCount: 0 };
  assert.equal(evaluatePromotion({ ...base, type: "PERCENT", value: 10 }, { services: 20000, products: 10000 }).discount, 3000);
  assert.equal(evaluatePromotion({ ...base, type: "PERCENT", value: 10, appliesTo: "PRODUCTS" }, { services: 20000, products: 10000 }).discount, 1000);
  assert.equal(evaluatePromotion({ ...base, type: "FIXED", value: 5000, minSpend: 40000 }, { services: 20000 }).ok, false);
  assert.equal(evaluatePromotion({ ...base, type: "FIXED", value: 5000, firstVisitOnly: true }, { services: 20000, isFirstVisit: false }).ok, false);
  assert.equal(evaluatePromotion({ ...base, type: "PERCENT", value: 10, usageLimit: 5, usedCount: 5 }, { services: 1 }).ok, false);
  assert.equal(evaluatePromotion({ ...base, type: "PERCENT", value: 10, endsAt: "2020-01-01" }, { services: 1 }).ok, false);
});

test("loyalty: 1 point per ₦1,000", () => {
  assert.equal(loyaltyPointsFor(45999, DEFAULT_RULES), 45);
});
