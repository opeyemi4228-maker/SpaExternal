import { NextResponse } from "next/server";
import { availabilityForReschedule } from "@/lib/booking";
import { isDateKey } from "@/lib/time";

export const dynamic = "force-dynamic";

export async function GET(req, { params }) {
  const { token } = await params;
  const date = req.nextUrl.searchParams.get("date");
  if (!isDateKey(date)) return NextResponse.json({ error: "Invalid date" }, { status: 400 });
  return NextResponse.json({ slots: await availabilityForReschedule(token, date) }, { headers: { "Cache-Control": "no-store" } });
}
