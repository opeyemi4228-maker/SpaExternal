/**
 * Digital intake & consent form (spec §5.2). Answers are encrypted at rest;
 * only contraindication flags are stored in clear so alerts work without
 * decrypting (front desk sees flags only — spec §4.2).
 */
import "server-only";
import { z } from "zod";
import { db } from "./db";
import { encryptJson, decryptJson } from "./crypto";
import { getRules } from "./settings";
import { addDays } from "./time";
import { audit } from "./audit";

export const CONDITIONS = [
  ["HIGH_BLOOD_PRESSURE", "High blood pressure"],
  ["HEART_CONDITION", "Heart condition"],
  ["DIABETES", "Diabetes"],
  ["EPILEPSY", "Epilepsy"],
  ["BLOOD_CLOTTING", "Blood clots or a clotting disorder"],
  ["BLOOD_THINNERS", "Taking blood thinners"],
  ["VARICOSE_VEINS", "Varicose veins"],
  ["THYROID", "Thyroid condition"],
  ["SKIN_CONDITION", "Eczema, psoriasis or a skin condition"],
  ["RECENT_SURGERY", "Surgery or injury in the last 6 months"],
  ["CANCER_TREATMENT", "Currently receiving cancer treatment"],
];
const CODES = CONDITIONS.map(([c]) => c);

export const intakeSchema = z.object({
  conditions: z.array(z.enum(CODES)).default([]),
  pregnant: z.boolean().default(false),
  pregnancyWeeks: z.coerce.number().int().min(0).max(45).optional().nullable(),
  allergies: z.string().trim().max(500).optional().default(""),
  medications: z.string().trim().max(500).optional().default(""),
  avoidAreas: z.string().trim().max(500).optional().default(""),
  pressure: z.enum(["LIGHT", "MEDIUM", "FIRM", "ANY"]).default("ANY"),
  notes: z.string().trim().max(1000).optional().default(""),
  consentTreatment: z.literal(true, { message: "Please confirm the information is accurate." }),
  consentPhotos: z.boolean().default(false),
  signatureName: z.string().trim().min(2, "Type your full name to sign").max(100),
});

export function flagsFor(answers) {
  const flags = [...answers.conditions];
  if (answers.pregnant) flags.push("PREGNANT");
  if (answers.allergies) flags.push("ALLERGIES");
  return flags;
}

export async function saveIntakeForm(clientId, raw, { actor = "CLIENT" } = {}) {
  const parsed = intakeSchema.safeParse(raw);
  if (!parsed.success) return { ok: false, errors: z.flattenError(parsed.error).fieldErrors };
  const answers = parsed.data;
  const rules = await getRules();
  const form = await db.intakeForm.create({
    data: {
      clientId,
      encryptedAnswers: encryptJson(answers),
      contraindications: flagsFor(answers),
      hasAllergies: Boolean(answers.allergies),
      isPregnant: answers.pregnant,
      signatureName: answers.signatureName,
      consentPhotos: answers.consentPhotos,
      expiresAt: addDays(new Date(), rules.intake.validityMonths * 30),
    },
  });
  await audit({ actorType: actor, actorId: clientId, action: "INTAKE_SIGNED", entity: "IntakeForm", entityId: form.id });
  return { ok: true, form };
}

/** Decrypted answers — only for the client themselves (and System 1's treating therapist/manager). */
export function readIntake(form) {
  try {
    return decryptJson(form.encryptedAnswers);
  } catch {
    return null;
  }
}
