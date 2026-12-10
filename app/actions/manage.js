"use server";

import { revalidatePath } from "next/cache";
import { cancelBooking, rescheduleBooking, confirmAttendance, getManagedBooking, BookingError } from "@/lib/booking";
import { saveIntakeForm } from "@/lib/intake";
import { db } from "@/lib/db";
import { rateLimit } from "@/lib/rate-limit";
import { clientIp } from "@/lib/audit";
import { alertStaff } from "@/lib/notify";
import { shortName } from "@/lib/phone";

async function guard(token) {
  const ip = (await clientIp()) ?? "local";
  if (!rateLimit(`manage:${ip}`, 30, 10 * 60_000).ok) throw new BookingError("RATE", "Too many requests — please wait a moment.");
  const b = await getManagedBooking(token);
  if (!b) throw new BookingError("NOT_FOUND", "Booking not found.");
  return b;
}

export async function cancelAction(token, choice) {
  try {
    await guard(token);
    const r = await cancelBooking(token, { choice: choice === "REFUND" ? "REFUND" : "CREDIT" });
    revalidatePath(`/booking/${token}`);
    return { ok: true, ...r };
  } catch (err) {
    return { ok: false, error: err.message };
  }
}

export async function rescheduleAction(token, startIso) {
  try {
    await guard(token);
    await rescheduleBooking(token, startIso);
    revalidatePath(`/booking/${token}`);
    return { ok: true };
  } catch (err) {
    return { ok: false, error: err.message };
  }
}

export async function confirmAction(token) {
  await guard(token);
  await confirmAttendance(token);
  revalidatePath(`/booking/${token}`);
}

export async function intakeAction(token, answers) {
  try {
    const b = await guard(token);
    const res = await saveIntakeForm(b.clientId, answers);
    if (!res.ok) return { ok: false, error: Object.values(res.errors).flat()[0] ?? "Please check the form." };
    const flagged = b.items.some((i) => i.service.contraindications.some((c) => res.form.contraindications.includes(c)));
    if (flagged) {
      await alertStaff("staff_alert", { subject: `Health check needed ${b.ref}`, text: `${b.client.firstName}'s health form flags a contraindication for ${b.items[0].service.name} on ${b.ref}. Please review before the visit.` });
    }
    revalidatePath(`/booking/${token}`);
    return { ok: true, flagged };
  } catch (err) {
    return { ok: false, error: err.message };
  }
}

export async function reviewAction(token, { rating, title, comment }) {
  try {
    const b = await guard(token);
    if (b.status !== "COMPLETED" && !(b.end < new Date() && ["BOOKED", "CONFIRMED", "CHECKED_IN"].includes(b.status))) {
      return { ok: false, error: "You can review after your visit." };
    }
    if (b.reviews.length) return { ok: false, error: "You've already reviewed this visit — thank you!" };
    const r = Math.max(1, Math.min(5, Number(rating) || 0));
    if (!comment || String(comment).trim().length < 5) return { ok: false, error: "Tell us a little about your visit." };
    await db.review.create({
      data: {
        clientId: b.clientId,
        authorName: shortName(b.client.firstName, b.client.lastName),
        serviceId: b.items[0].serviceId,
        bookingId: b.id,
        rating: r,
        title: String(title ?? "").trim().slice(0, 100) || null,
        comment: String(comment).trim().slice(0, 2000),
        verified: true,
        status: "PENDING",
      },
    });
    if (r <= 3) {
      await alertStaff("staff_alert", { subject: `Low rating ${b.ref}`, text: `${b.client.firstName} rated their visit ${r}/5: "${String(comment).slice(0, 140)}". Please follow up.` });
    }
    return { ok: true, rating: r };
  } catch (err) {
    return { ok: false, error: err.message };
  }
}
