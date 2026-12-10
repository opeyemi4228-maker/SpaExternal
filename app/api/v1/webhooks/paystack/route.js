import { NextResponse } from "next/server";
import { db } from "@/lib/db";
import { verifySignature } from "@/lib/payments/paystack";
import { handlePaymentSuccess } from "@/lib/payments";

export const dynamic = "force-dynamic";

/**
 * POST /api/v1/webhooks/paystack — signature-verified, idempotent.
 * Configure in Paystack: Settings → API Keys & Webhooks → this URL.
 */
export async function POST(req) {
  const raw = await req.text();
  if (!verifySignature(raw, req.headers.get("x-paystack-signature"))) {
    return NextResponse.json({ error: "invalid signature" }, { status: 401 });
  }
  const event = JSON.parse(raw);
  const key = `${event.event}:${event.data?.id ?? event.data?.reference ?? ""}`;
  try {
    await db.webhookEvent.create({ data: { provider: "PAYSTACK", eventKey: key, payload: event } });
  } catch {
    return NextResponse.json({ ok: true, duplicate: true }); // already processed
  }

  try {
    if (event.event === "charge.success" && event.data?.reference) {
      await handlePaymentSuccess(event.data.reference);
    }
    if (event.event === "refund.processed" && event.data?.transaction_reference) {
      await db.payment.updateMany({ where: { ref: event.data.transaction_reference }, data: { status: "REFUNDED" } });
    }
  } catch (err) {
    console.error("[webhook:paystack]", err);
    // Let Paystack retry by removing the idempotency row.
    await db.webhookEvent.deleteMany({ where: { provider: "PAYSTACK", eventKey: key } });
    return NextResponse.json({ error: "processing failed" }, { status: 500 });
  }
  return NextResponse.json({ ok: true });
}
