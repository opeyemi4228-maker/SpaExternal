/**
 * Small in-memory sliding-window limiter for public form endpoints. Per server
 * instance — good enough to blunt abuse; OTP limits are ALSO enforced in the
 * database (lib/otp.js) so they hold across instances.
 */
const buckets = globalThis.__spaRateLimit ?? new Map();
globalThis.__spaRateLimit = buckets;

export function rateLimit(key, limit, windowMs) {
  const now = Date.now();
  const hits = (buckets.get(key) ?? []).filter((t) => now - t < windowMs);
  if (hits.length >= limit) {
    buckets.set(key, hits);
    return { ok: false, retryAfterSec: Math.ceil((windowMs - (now - hits[0])) / 1000) };
  }
  hits.push(now);
  buckets.set(key, hits);
  if (buckets.size > 5000) for (const [k, v] of buckets) if (!v.some((t) => now - t < windowMs)) buckets.delete(k);
  return { ok: true };
}
