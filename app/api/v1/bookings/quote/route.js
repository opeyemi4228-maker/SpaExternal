import { quoteForStart } from "@/lib/booking";
import { getCurrentClient } from "@/lib/session";
import { json, planRequestFrom, preferenceFrom, handleError } from "../../_util";

export const dynamic = "force-dynamic";

/** POST /api/v1/bookings/quote — price breakdown for a chosen slot. */
export async function POST(req) {
  const body = await req.json().catch(() => ({}));
  try {
    const client = await getCurrentClient();
    const q = await quoteForStart(planRequestFrom(body), body.start, preferenceFrom(body), client, {
      promoCode: body.promoCode || null,
      giftCardCode: body.giftCardCode || null,
      useStoreCredit: Boolean(body.useStoreCredit),
      payInFull: Boolean(body.payInFull),
    });
    return json(q);
  } catch (err) {
    return handleError(err);
  }
}
