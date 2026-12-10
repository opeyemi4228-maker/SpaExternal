"use client";

import { useState, useTransition } from "react";
import { Check, Loader2, Lock } from "lucide-react";

const EMPTY = { conditions: [], pregnant: false, pregnancyWeeks: "", allergies: "", medications: "", avoidAreas: "", pressure: "ANY", notes: "", consentTreatment: false, consentPhotos: false, signatureName: "" };

/** Standalone health & consent form. `onSubmit(answers)` returns { ok, error }. */
export default function IntakeForm({ conditions, onSubmit, defaults = {}, submitLabel = "Sign & save" }) {
  const [f, setF] = useState({ ...EMPTY, ...defaults });
  const [pending, start] = useTransition();
  const [result, setResult] = useState(null);
  const upd = (p) => setF((x) => ({ ...x, ...p }));

  if (result?.ok) {
    return (
      <div className="rounded-2xl bg-emerald-50 p-6 text-success" role="status">
        <p className="flex items-center gap-2 font-semibold"><Check className="h-5 w-5" />Thank you — your health form is saved.</p>
        {result.flagged && <p className="mt-2 text-sm">Based on your answers, your therapist will review your treatment and may contact you before your visit.</p>}
      </div>
    );
  }

  return (
    <form
      onSubmit={(e) => {
        e.preventDefault();
        start(async () => setResult(await onSubmit({ ...f, pregnancyWeeks: f.pregnancyWeeks === "" ? null : Number(f.pregnancyWeeks) })));
      }}
      className="space-y-7"
    >
      <fieldset>
        <legend className="font-semibold">Do any of these apply to you?</legend>
        <div className="mt-3 grid gap-2 sm:grid-cols-2">
          {conditions.map(([code, label]) => (
            <label key={code} className="flex cursor-pointer items-center gap-3 rounded-lg px-2 py-1.5 text-sm hover:bg-linen/60">
              <input type="checkbox" className="h-4 w-4 accent-[#2f4a3f]" checked={f.conditions.includes(code)} onChange={(e) => upd({ conditions: e.target.checked ? [...f.conditions, code] : f.conditions.filter((c) => c !== code) })} />
              {label}
            </label>
          ))}
        </div>
      </fieldset>
      <fieldset>
        <legend className="font-semibold">Are you pregnant?</legend>
        <div className="mt-3 flex flex-wrap items-center gap-2">
          <button type="button" aria-pressed={!f.pregnant} onClick={() => upd({ pregnant: false })} className={`chip ${!f.pregnant ? "chip-active" : ""}`}>No</button>
          <button type="button" aria-pressed={f.pregnant} onClick={() => upd({ pregnant: true })} className={`chip ${f.pregnant ? "chip-active" : ""}`}>Yes</button>
          {f.pregnant && <label className="ml-2 flex items-center gap-2 text-sm">Weeks <input type="number" min={0} max={45} className="field w-20 py-2" value={f.pregnancyWeeks} onChange={(e) => upd({ pregnancyWeeks: e.target.value })} /></label>}
        </div>
      </fieldset>
      <div className="grid gap-4 sm:grid-cols-2">
        {[["allergies", "Allergies", "Nuts, fragrances, latex, products…"], ["medications", "Medications", "Including retinoids or blood thinners."], ["avoidAreas", "Areas to avoid or focus on", ""]].map(([k, label, hint]) => (
          <div key={k}>
            <label htmlFor={`if-${k}`} className="field-label">{label}</label>
            <input id={`if-${k}`} className="field" value={f[k]} onChange={(e) => upd({ [k]: e.target.value })} placeholder="None" />
            {hint && <p className="field-hint">{hint}</p>}
          </div>
        ))}
        <div>
          <label htmlFor="if-pressure" className="field-label">Preferred massage pressure</label>
          <select id="if-pressure" className="field" value={f.pressure} onChange={(e) => upd({ pressure: e.target.value })}>
            <option value="ANY">Therapist’s advice</option><option value="LIGHT">Light</option><option value="MEDIUM">Medium</option><option value="FIRM">Firm</option>
          </select>
        </div>
      </div>
      <div className="space-y-3 border-t border-ink/10 pt-5 text-sm">
        <label className="flex cursor-pointer items-start gap-3"><input type="checkbox" required className="mt-0.5 h-4 w-4 accent-[#2f4a3f]" checked={f.consentTreatment} onChange={(e) => upd({ consentTreatment: e.target.checked })} /><span>The information above is accurate. I’ll tell the spa about any change in my health before treatment, and I consent to treatment.</span></label>
        <label className="flex cursor-pointer items-start gap-3"><input type="checkbox" className="mt-0.5 h-4 w-4 accent-[#2f4a3f]" checked={f.consentPhotos} onChange={(e) => upd({ consentPhotos: e.target.checked })} /><span className="text-stone">Optional: I’m happy for my therapist to take progress photos for skin and body treatments (never shared).</span></label>
        <div>
          <label htmlFor="if-sig" className="field-label">Type your full name to sign</label>
          <input id="if-sig" required minLength={2} className="field font-display text-xl" value={f.signatureName} onChange={(e) => upd({ signatureName: e.target.value })} autoComplete="name" />
        </div>
      </div>
      {result?.error && <p className="rounded-xl bg-red-50 px-4 py-3 text-sm text-danger" role="alert">{result.error}</p>}
      <button disabled={pending} className="btn-primary w-full py-3.5 sm:w-auto">{pending ? <Loader2 className="h-4 w-4 animate-spin" /> : <Lock className="h-4 w-4" />}{submitLabel}</button>
      <p className="text-xs text-stone">Encrypted and visible only to your therapist and our spa manager. Valid for 12 months.</p>
    </form>
  );
}
