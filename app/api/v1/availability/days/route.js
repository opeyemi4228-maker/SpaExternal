import { availabilityForRange } from "@/lib/booking";
import { isDateKey, lagosDateKey } from "@/lib/time";
import { rateLimit } from "@/lib/rate-limit";
import { json, planRequestFrom, preferenceFrom, handleError } from "../../_util";

export const dynamic = "force-dynamic";

/** GET /api/v1/availability/days?…&from=YYYY-MM-DD&days=21 — which days have space. */
export async function GET(req) {
  const ip = req.headers.get("x-forwarded-for") ?? "local";
  if (!rateLimit(`days:${ip}`, 60, 60_000).ok) return json({ error: "Too many requests" }, { status: 429 });
  const params = req.nextUrl.searchParams;
  const from = isDateKey(params.get("from")) ? params.get("from") : lagosDateKey();
  const days = Math.min(42, Math.max(1, Number(params.get("days") || 21)));
  try {
    const out = await availabilityForRange(planRequestFrom(params), from, days, preferenceFrom(params));
    return json({ days: out.map((d) => ({ date: d.date, count: d.count })) }, { headers: { "Cache-Control": "no-store" } });
  } catch (err) {
    return handleError(err);
  }
}
