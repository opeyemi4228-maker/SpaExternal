import { getManagedBooking } from "@/lib/booking";

const stamp = (d) => new Date(d).toISOString().replace(/[-:]/g, "").replace(/\.\d{3}/, "");

/** "Add to calendar" — an .ics file for the booking. */
export async function GET(_req, { params }) {
  const { token } = await params;
  const b = await getManagedBooking(token);
  if (!b) return new Response("Not found", { status: 404 });
  const summary = `${b.items[0].service.name} at ESB Brand, Rejuvenating Spa & Aesthetics`;
  const ics = [
    "BEGIN:VCALENDAR", "VERSION:2.0", "PRODID:-//ESB Brand//Booking//EN", "BEGIN:VEVENT",
    `UID:${b.ref}@rejuvenatingspa.ng`, `DTSTAMP:${stamp(new Date())}`, `DTSTART:${stamp(b.start)}`, `DTEND:${stamp(b.end)}`,
    `SUMMARY:${summary}`, `LOCATION:${b.branch.address}\\, ${b.branch.city}`,
    `DESCRIPTION:Booking ${b.ref}. Please arrive 15 minutes early.`,
    "BEGIN:VALARM", "TRIGGER:-PT2H", "ACTION:DISPLAY", `DESCRIPTION:${summary}`, "END:VALARM",
    "END:VEVENT", "END:VCALENDAR",
  ].join("\r\n");
  return new Response(ics, { headers: { "Content-Type": "text/calendar; charset=utf-8", "Content-Disposition": `attachment; filename="${b.ref}.ics"` } });
}
