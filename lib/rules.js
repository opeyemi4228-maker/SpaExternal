/**
 * Business rules (spec §9). These are the DEFAULTS; any key can be overridden by
 * a row in the Setting table (System 1's Settings screen writes there), so the
 * owner changes policy without a deploy. Pure data — safe to import anywhere.
 */
export const DEFAULT_RULES = {
  booking: {
    minNoticeMin: 120,
    maxAdvanceDays: 90,
    bufferMin: 15,
    slotIntervalMin: 15,
    holdMinutes: 10,
    maxTreatmentMinPerDay: 360,
    noShowAfterMin: 15,
    maxOnlineGuests: 4,
  },
  deposit: {
    onlinePercent: 50,
    firstTimeRequired: true,
    groupPercent: 50,
    groupNonRefundableHours: 72,
    noShowsForFullPrepay: 2,
  },
  cancellation: {
    freeWindowHours: 24,
    freeReschedules: 1,
  },
  giftCard: { validityMonths: 12, minAmount: 10000, maxAmount: 1000000, presets: [25000, 50000, 75000, 100000, 150000] },
  package: { validityDays: 180 },
  membership: { minTermMonths: 3, maxPauseDaysPerYear: 30, retryAfterDays: 3, graceDays: 7 },
  loyalty: {
    pointsPerNaira: 1 / 1000,
    redeemPoints: 100,
    redeemValue: 5000,
    tiers: [
      { id: "SILVER", name: "Silver", minSpend: 0 },
      { id: "GOLD", name: "Gold", minSpend: 500000 },
      { id: "PLATINUM", name: "Platinum", minSpend: 1500000 },
    ],
  },
  referral: { reward: 5000 },
  order: { holdMinutes: 30, freeDeliveryOver: 100000 },
  intake: { validityMonths: 12 },
};

export function mergeRules(overrides = {}) {
  const out = structuredClone(DEFAULT_RULES);
  for (const [section, values] of Object.entries(overrides)) {
    if (out[section] && values && typeof values === "object") Object.assign(out[section], values);
  }
  return out;
}
