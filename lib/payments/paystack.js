/**
 * Paystack gateway (cards, bank transfer, USSD). Amounts cross this boundary in
 * kobo; everything else in the app is whole Naira.
 *
 * TEST MODE: with no PAYSTACK_SECRET_KEY, payments go to the built-in test
 * checkout at /pay/test/<ref>, which lets you approve or decline. No money
 * moves; the rest of the flow (finalise, messages, stock) runs exactly as live.
 */
import "server-only";
import { createHmac } from "node:crypto";
import { toKobo, fromKobo } from "../money";
import { safeEqual } from "../crypto";

const API = "https://api.paystack.co";
export const isLive = () => Boolean(process.env.PAYSTACK_SECRET_KEY);

async function call(path, { method = "GET", body } = {}) {
  const res = await fetch(`${API}${path}`, {
    method,
    headers: { Authorization: `Bearer ${process.env.PAYSTACK_SECRET_KEY}`, "Content-Type": "application/json" },
    body: body ? JSON.stringify(body) : undefined,
    cache: "no-store",
  });
  const json = await res.json().catch(() => ({}));
  if (!res.ok || json.status === false) throw new Error(json?.message ?? `Paystack HTTP ${res.status}`);
  return json.data;
}

/** Start a transaction. Returns the URL to send the client to. */
export async function initialize({ ref, amount, email, callbackUrl, metadata }) {
  if (!isLive()) return { url: `/pay/test/${encodeURIComponent(ref)}` };
  const data = await call("/transaction/initialize", {
    method: "POST",
    body: {
      reference: ref,
      amount: toKobo(amount),
      email,
      currency: "NGN",
      callback_url: callbackUrl,
      metadata,
      channels: ["card", "bank", "ussd", "bank_transfer", "qr"],
    },
  });
  return { url: data.authorization_url, accessCode: data.access_code };
}

/** Ask Paystack for the truth about a transaction (never trust the redirect alone). */
export async function verify(ref) {
  const data = await call(`/transaction/verify/${encodeURIComponent(ref)}`);
  return {
    ok: data.status === "success",
    status: data.status,
    amount: fromKobo(data.amount),
    channel: data.channel,
    gatewayRef: String(data.id),
    authorization: data.authorization?.reusable ? data.authorization : null,
    customer: data.customer,
    raw: data,
  };
}

/** Charge a saved card (membership renewals). */
export async function chargeAuthorization({ authorizationCode, email, amount, ref, metadata }) {
  const data = await call("/transaction/charge_authorization", {
    method: "POST",
    body: { authorization_code: authorizationCode, email, amount: toKobo(amount), reference: ref, metadata },
  });
  return { ok: data.status === "success", status: data.status, gatewayRef: String(data.id), raw: data };
}

export async function refund({ ref, amount }) {
  if (!isLive()) return { ok: true, test: true };
  const data = await call("/refund", { method: "POST", body: { transaction: ref, amount: amount ? toKobo(amount) : undefined } });
  return { ok: true, status: data.status, raw: data };
}

/** HMAC-SHA512 of the raw body with the secret key, compared in constant time. */
export function verifySignature(rawBody, signature) {
  if (!isLive() || !signature) return false;
  const expected = createHmac("sha512", process.env.PAYSTACK_SECRET_KEY).update(rawBody).digest("hex");
  return safeEqual(expected, signature);
}
