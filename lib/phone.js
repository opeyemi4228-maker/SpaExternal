/**
 * Normalise Nigerian phone numbers to E.164 (+234XXXXXXXXXX).
 * Accepts 08012345678, 8012345678, 2348012345678, +234 801 234 5678.
 * Numbers that already carry another country code are kept as entered.
 */
export function normalizePhone(input) {
  if (!input) return null;
  const raw = String(input).trim();
  const digits = raw.replace(/\D/g, "");
  if (raw.startsWith("+") && !digits.startsWith("234")) {
    return digits.length >= 8 && digits.length <= 15 ? `+${digits}` : null;
  }
  let local = digits;
  if (local.startsWith("234")) local = local.slice(3);
  if (local.startsWith("0")) local = local.slice(1);
  if (!/^[789][01]\d{8}$/.test(local)) return null;
  return `+234${local}`;
}

export function displayPhone(e164) {
  if (!e164) return "";
  const m = e164.match(/^\+234(\d{3})(\d{3})(\d{4})$/);
  return m ? `0${m[1]} ${m[2]} ${m[3]}` : e164;
}

export function maskPhone(e164) {
  if (!e164) return "";
  return e164.replace(/^(\+\d{6})\d+(\d{2})$/, "$1•••••$2");
}

export function maskEmail(email) {
  if (!email) return "";
  const [u, d] = email.split("@");
  return `${u.slice(0, 2)}${"•".repeat(Math.max(1, u.length - 2))}@${d}`;
}

/** "Ada O." — first name plus last initial, without a stray dot when there's no surname. */
export function shortName(first, last) {
  return last ? `${first} ${last.trim().slice(0, 1)}.` : first;
}
