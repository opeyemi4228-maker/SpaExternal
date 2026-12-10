import { NextResponse } from "next/server";
import { BookingError } from "@/lib/booking";

export const json = (data, init) => NextResponse.json(data, init);

export function planRequestFrom(params) {
  const get = (k) => (params instanceof URLSearchParams ? params.get(k) : params[k]);
  const addOns = get("addons") ?? get("addOnIds");
  return {
    serviceSlug: get("service") || undefined,
    packageSlug: get("package") || undefined,
    addOnIds: Array.isArray(addOns) ? addOns : addOns ? String(addOns).split(",").filter(Boolean) : [],
    guests: Number(get("guests") || 1),
  };
}

export function preferenceFrom(params) {
  const get = (k) => (params instanceof URLSearchParams ? params.get(k) : params[k]);
  const gender = get("gender");
  return { staffId: get("staff") || get("staffId") || null, staffGender: gender === "F" || gender === "M" ? gender : null };
}

export function handleError(err) {
  if (err instanceof BookingError) {
    const status = err.code === "NOT_FOUND" ? 404 : err.code === "SLOT_TAKEN" ? 409 : 400;
    return json({ error: err.message, code: err.code, alternatives: err.alternatives }, { status });
  }
  console.error(err);
  return json({ error: "Something went wrong. Please try again." }, { status: 500 });
}
