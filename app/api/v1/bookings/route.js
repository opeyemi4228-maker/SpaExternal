import { z } from "zod";
import { createBooking } from "@/lib/booking";
import { getCurrentClient } from "@/lib/session";
import { saveIntakeForm } from "@/lib/intake";
import { db } from "@/lib/db";
import { rateLimit } from "@/lib/rate-limit";
import { json, planRequestFrom, handleError } from "../_util";

export const dynamic = "force-dynamic";

const schema = z.object({
  start: z.string().min(10),
  firstName: z.string().trim().max(60).optional(),
  lastName: z.string().trim().max(60).optional().default(""),
  phone: z.string().trim().max(30).optional(),
  email: z.string().trim().email("Please enter a valid email").optional().or(z.literal("")),
  notes: z.string().max(1000).optional(),
  forSomeoneElse: z.boolean().optional(),
  recipientName: z.string().trim().max(80).optional(),
  guestNames: z.array(z.string().trim().max(80)).optional(),
  promoCode: z.string().trim().max(40).optional(),
  giftCardCode: z.string().trim().max(40).optional(),
  useStoreCredit: z.boolean().optional(),
  payInFull: z.boolean().optional(),
  referralCode: z.string().trim().max(20).optional(),
  marketingConsent: z.boolean().optional(),
  acceptPolicy: z.literal(true, { message: "Please accept the cancellation policy." }),
  intake: z.any().optional(),
  intakeUnchanged: z.boolean().optional(),
});

/** POST /api/v1/bookings — hold the slot and start payment (spec §6.3, §8.1). */
export async function POST(req) {
  const ip = req.headers.get("x-forwarded-for") ?? "local";
  if (!rateLimit(`book:${ip}`, 12, 10 * 60_000).ok) return json({ error: "Too many booking attempts. Please wait a few minutes." }, { status: 429 });

  const body = await req.json().catch(() => ({}));
  const parsed = schema.safeParse(body);
  if (!parsed.success) {
    const first = parsed.error.issues[0];
    return json({ error: first?.message ?? "Please check your details." }, { status: 400 });
  }
  const d = parsed.data;
  const client = await getCurrentClient();
  if (!client && (!d.firstName || !d.phone)) return json({ error: "Please add your name and phone number." }, { status: 400 });
  if (!client && !d.email) return json({ error: "Please add your email for your receipt." }, { status: 400 });

  // Validate the health form BEFORE taking the slot, so a typo doesn't lose a hold.
  if (d.intake) {
    const { intakeSchema } = await import("@/lib/intake");
    const check = intakeSchema.safeParse(d.intake);
    if (!check.success) return json({ error: check.error.issues[0]?.message ?? "Please complete the health form." }, { status: 400 });
  }

  try {
    const result = await createBooking({ ...planRequestFrom(body), ...d, staffId: body.staffId, staffGender: body.gender }, client);
    const booking = await db.booking.findUnique({ where: { ref: result.ref }, select: { clientId: true } });
    if (d.intake) await saveIntakeForm(booking.clientId, d.intake);
    if (d.marketingConsent) {
      await db.client.update({ where: { id: booking.clientId }, data: { marketingConsent: { whatsapp: true, email: true, sms: false, updatedAt: new Date().toISOString() } } });
    }
    return json({ ref: result.ref, redirect: result.payUrl ?? `/booking/${result.token}?new=1` });
  } catch (err) {
    return handleError(err);
  }
}
