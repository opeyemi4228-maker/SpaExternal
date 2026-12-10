/** Money is whole Naira everywhere except at the Paystack boundary (kobo). */
const fmt = new Intl.NumberFormat("en-NG", {
  style: "currency",
  currency: "NGN",
  maximumFractionDigits: 0,
  minimumFractionDigits: 0,
});

export function naira(amount) {
  return fmt.format(Math.round(amount ?? 0)).replace("NGN", "₦").replace(/\s/g, "");
}

export const toKobo = (naira) => Math.round(naira * 100);
export const fromKobo = (kobo) => Math.round(kobo / 100);

/** Round up to the nearest ₦100 (deposits shouldn't land on odd amounts). */
export const roundUp100 = (n) => Math.ceil(n / 100) * 100;

export function percentOf(amount, pct) {
  return Math.round((amount * pct) / 100);
}

export const plural = (n, word, pluralWord = `${word}s`) => `${n} ${n === 1 ? word : pluralWord}`;
