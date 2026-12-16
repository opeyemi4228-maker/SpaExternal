"use server";

import { z } from "zod";
import { db } from "@/lib/db";
import { rateLimit } from "@/lib/rate-limit";
import { clientIp } from "@/lib/audit";
import { normalizePhone } from "@/lib/phone";
import { alertStaff } from "@/lib/notify";
import { joinWaitlist } from "@/lib/booking";
import { getClientId } from "@/lib/session";

async function limited(key, n = 8) {
  const ip = (await clientIp()) ?? "unknown";
  return !rateLimit(`${key}:${ip}`, n, 10 * 60_000).ok;
}

export async function subscribeNewsletter(_prev, formData) {
  if (await limited("newsletter")) return { ok: false, error: "Please try again in a few minutes." };
  if (formData.get("company")) return { ok: true }; // honeypot
  const email = String(formData.get("email") ?? "").trim().toLowerCase();
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) return { ok: false, error: "Please enter a valid email address." };
  await db.newsletterSubscriber.upsert({
    where: { email },
    create: { email, source: String(formData.get("source") ?? "footer") },
    update: { unsubscribedAt: null, consentAt: new Date() },
  });
  return { ok: true };
}

const enquirySchema = z.object({
  type: z.enum(["CONTACT", "CORPORATE", "GROUP", "BRIDAL", "DERMA", "SKINCARE", "INSTITUTE", "DENTAL"]),
  name: z.string().trim().min(2, "Please tell us your name").max(100),
  email: z.string().trim().email("Please enter a valid email"),
  phone: z.string().trim().optional().or(z.literal("")),
  company: z.string().trim().max(120).optional().or(z.literal("")),
  message: z.string().trim().min(10, "Tell us a little more (at least 10 characters)").max(3000),
  guests: z.coerce.number().int().min(0).max(500).optional(),
  date: z.string().optional().or(z.literal("")),
  // Consultation and appointment requests (Derma, Dental)
  consultation: z.string().optional(),
  interest: z.string().trim().max(80).optional().or(z.literal("")),
  time: z.enum(["MORNING", "AFTERNOON", "EVENING", "ANY"]).optional(),
});

export async function submitEnquiry(_prev, formData) {
  if (await limited("enquiry", 5)) return { ok: false, error: "Too many messages. Please try again shortly." };
  if (formData.get("website")) return { ok: true }; // honeypot
  const raw = Object.fromEntries(formData);
  // A consultation request says what it is about through its fields; a note is optional.
  if (raw.consultation && String(raw.message ?? "").trim().length < 10) raw.message = `Consultation request${raw.interest ? `: ${raw.interest}` : ""}. ${String(raw.message ?? "").trim()}`.trim();
  const parsed = enquirySchema.safeParse(raw);
  const consultErrors = {};
  if (raw.consultation) {
    const date = String(raw.date ?? "");
    if (!String(raw.phone ?? "").trim()) consultErrors.phone = ["We need a number to confirm your time."];
    if (!/^\d{4}-\d{2}-\d{2}$/.test(date) || date < new Date(Date.now() + 3600e3).toISOString().slice(0, 10)) consultErrors.date = ["Choose a date from today onwards."];
  }
  if (!parsed.success || Object.keys(consultErrors).length) {
    return { ok: false, errors: { ...(parsed.success ? {} : z.flattenError(parsed.error).fieldErrors), ...consultErrors } };
  }
  const d = parsed.data;
  if (d.phone && !normalizePhone(d.phone)) return { ok: false, errors: { phone: ["Please enter a valid phone number."] } };
  const e = await db.enquiry.create({
    data: {
      type: d.type,
      name: d.name,
      email: d.email.toLowerCase(),
      phone: d.phone ? normalizePhone(d.phone) : null,
      company: d.company || null,
      message: d.message,
      meta: { guests: d.guests ?? null, date: d.date || null, ...(d.consultation ? { consultation: true, interest: d.interest || null, time: d.time ?? "ANY" } : {}) },
    },
  });
  const kind = d.consultation ? `${d.type.toLowerCase()} consultation request${d.date ? ` for ${d.date}${d.time && d.time !== "ANY" ? ` (${d.time.toLowerCase()})` : ""}` : ""}` : `${d.type.toLowerCase()} enquiry`;
  await alertStaff("staff_alert", { subject: `New ${kind}`, text: `New ${kind} from ${d.name} (${d.email}${d.phone ? `, ${d.phone}` : ""}). Open the admin to reply. #${e.id.slice(-6)}` });
  return { ok: true };
}

export async function joinWaitlistAction(_prev, formData) {
  if (await limited("waitlist", 6)) return { ok: false, error: "Please try again shortly." };
  try {
    await joinWaitlist({
      serviceSlug: String(formData.get("service")),
      date: String(formData.get("date")),
      name: String(formData.get("name") ?? "").trim(),
      phone: String(formData.get("phone") ?? ""),
      email: String(formData.get("email") ?? "").trim() || null,
      window: String(formData.get("window") ?? "ANY"),
      clientId: await getClientId(),
    });
    return { ok: true };
  } catch (err) {
    return { ok: false, error: err.message };
  }
}
