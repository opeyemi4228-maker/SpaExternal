import { NextResponse } from "next/server";
import { handlePaymentSuccess, destinationFor } from "@/lib/payments";

export const dynamic = "force-dynamic";

/** Paystack redirects here after checkout. We verify server-side; the webhook is the backstop. */
export async function GET(req) {
  const ref = req.nextUrl.searchParams.get("reference") ?? req.nextUrl.searchParams.get("trxref");
  const base = req.nextUrl.origin;
  if (!ref) return NextResponse.redirect(new URL("/", base));
  try {
    const res = await handlePaymentSuccess(ref);
    if (res.payment) {
      if (!res.ok && res.payment.status !== "SUCCESS") {
        const back = { BOOKING: "/book?payment=failed", ORDER: "/checkout?payment=failed", MEMBERSHIP: "/memberships?payment=failed" }[res.payment.purpose];
        return NextResponse.redirect(new URL(back, base));
      }
      return NextResponse.redirect(new URL(await destinationFor(res.payment), base));
    }
  } catch (err) {
    console.error("[payments/callback]", err);
  }
  return NextResponse.redirect(new URL("/?payment=unknown", base));
}
