"use server";

import { z } from "zod";
import { redirect } from "next/navigation";
import { rateLimit } from "@/lib/rate-limit";
import { clientIp } from "@/lib/audit";
import { startApplication, startBalancePayment, ApplicationError } from "@/lib/institute";

const schema = z.object({
  intakeId: z.string().min(1, "Please choose a start date"),
  firstName: z.string().trim().min(1, "Please enter your first name").max(60),
  lastName: z.string().trim().min(1, "Please enter your last name").max(60),
  email: z.string().trim().email("Please enter a valid email"),
  phone: z.string().trim().min(7, "Please enter your phone number"),
  experience: z.string().trim().max(1000).optional().or(z.literal("")),
  motivation: z.string().trim().max(2000).optional().or(z.literal("")),
  payOption: z.enum(["FULL", "DEPOSIT"]).default("FULL"),
  terms: z.literal("on", { message: "Please confirm you have read the course terms" }),
});

export async function applyAction(_prev, formData) {
  const ip = (await clientIp()) ?? "unknown";
  if (!rateLimit(`course-apply:${ip}`, 6, 10 * 60_000).ok) return { ok: false, error: "Too many attempts. Please try again in a few minutes." };
  if (formData.get("website")) return { ok: false, error: "Something went wrong." }; // honeypot
  const parsed = schema.safeParse(Object.fromEntries(formData));
  if (!parsed.success) return { ok: false, errors: z.flattenError(parsed.error).fieldErrors };
  let url;
  try {
    ({ url } = await startApplication(parsed.data));
  } catch (err) {
    if (err instanceof ApplicationError) return { ok: false, errors: err.field ? { [err.field]: [err.message] } : undefined, error: err.field ? undefined : err.message };
    console.error("[course apply]", err);
    return { ok: false, error: "We couldn't start your payment. Please try again, or WhatsApp us." };
  }
  redirect(url);
}

export async function payBalanceAction(token) {
  let url;
  try {
    ({ url } = await startBalancePayment(token));
  } catch (err) {
    console.error("[course balance]", err);
    redirect(`/institute/application/${token}?payment=failed`);
  }
  redirect(url);
}
