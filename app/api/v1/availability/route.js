import { availabilityForDay } from "@/lib/booking";
import { isDateKey, lagosParts } from "@/lib/time";
import { rateLimit } from "@/lib/rate-limit";
import { json, planRequestFrom, preferenceFrom, handleError } from "../_util";

export const dynamic = "force-dynamic";

/** GET /api/v1/availability?service=&package=&addons=&guests=&staff=&gender=&date= — real-time slots (no caching, spec §14.5). */
export async function GET(req) {
  const ip = req.headers.get("x-forwarded-for") ?? "local";
  if (!rateLimit(`avail:${ip}`, 120, 60_000).ok) return json({ error: "Too many requests" }, { status: 429 });
  const params = req.nextUrl.searchParams;
  const date = params.get("date");
  if (!isDateKey(date)) return json({ error: "date must be YYYY-MM-DD" }, { status: 400 });
  try {
    const { slots } = await availabilityForDay(planRequestFrom(params), date, preferenceFrom(params));
    return json(
      { date, slots: slots.map((s) => ({ start: s.start.toISOString(), end: s.end.toISOString(), hour: lagosParts(s.start).hour })) },
      { headers: { "Cache-Control": "no-store" } }
    );
  } catch (err) {
    return handleError(err);
  }
}
