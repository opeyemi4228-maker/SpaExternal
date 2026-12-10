import { randomBytes, randomInt } from "node:crypto";

// No 0/O/1/I/L — codes get read aloud at the desk and typed from WhatsApp.
const ALPHABET = "23456789ABCDEFGHJKMNPQRSTUVWXYZ";

export function code(length) {
  let out = "";
  for (let i = 0; i < length; i++) out += ALPHABET[randomInt(ALPHABET.length)];
  return out;
}

export const bookingRef = () => `RS-${code(6)}`;
export const orderRef = () => `RSO-${code(6)}`;
export const paymentRef = (prefix = "PAY") => `${prefix}-${Date.now().toString(36).toUpperCase()}-${code(5)}`;
export const giftCardCode = () => `${code(4)}-${code(4)}-${code(4)}`;
export const referralCode = (firstName = "") =>
  `${firstName.replace(/[^a-z]/gi, "").slice(0, 5).toUpperCase() || "FRIEND"}${code(4)}`;
export const secretToken = () => randomBytes(24).toString("base64url");
