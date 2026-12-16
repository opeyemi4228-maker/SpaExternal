"use client";

import Link from "next/link";
import { useActionState } from "react";
import { CalendarCheck, Loader2 } from "lucide-react";
import { submitEnquiry } from "@/app/actions/forms";

const TIMES = [
  ["MORNING", "Morning"],
  ["AFTERNOON", "Afternoon"],
  ["EVENING", "Evening"],
  ["ANY", "Any time"],
];

/**
 * A consultation or appointment request: the client picks a day and a part of
 * the day, and the team confirms an exact time by phone or WhatsApp.
 */
export default function ConsultationForm({ type, interests = [], minDate, submitLabel = "Request a consultation", placeholder = "Anything you would like us to know before we call.", doneTitle = "Request received" }) {
  const [state, action, pending] = useActionState(submitEnquiry, null);
  const err = (k) => state?.errors?.[k]?.[0];

  if (state?.ok) {
    return (
      <div className="card p-8 text-center" role="status">
        <span className="mx-auto grid h-14 w-14 place-items-center rounded-full bg-success/10 text-success"><CalendarCheck className="h-7 w-7" strokeWidth={1.5} /></span>
        <h3 className="mt-4 text-3xl text-forest">{doneTitle}</h3>
        <p className="mx-auto mt-2 max-w-sm text-stone">We will call or WhatsApp you within one working day to confirm an exact time.</p>
      </div>
    );
  }

  return (
    <form action={action} className="card grid gap-5 p-6 sm:grid-cols-2 sm:p-8" noValidate>
      <input type="hidden" name="type" value={type} />
      <input type="hidden" name="consultation" value="1" />
      <div className="hidden" aria-hidden><label>Website<input name="website" tabIndex={-1} autoComplete="off" /></label></div>

      {interests.length > 0 && (
        <fieldset className="sm:col-span-2">
          <legend className="field-label">What is it about?</legend>
          <div className="mt-2 flex flex-wrap gap-2">
            {interests.map((it, i) => (
              <label key={it} className="cursor-pointer">
                <input type="radio" name="interest" value={it} defaultChecked={i === 0} className="peer sr-only" />
                <span className="chip text-xs peer-checked:border-forest peer-checked:bg-forest peer-checked:text-cream peer-focus-visible:outline peer-focus-visible:outline-1 peer-focus-visible:outline-clay">{it}</span>
              </label>
            ))}
          </div>
        </fieldset>
      )}

      <div>
        <label className="field-label" htmlFor="cf-date">Preferred date</label>
        <input id="cf-date" name="date" type="date" min={minDate} className="field" aria-invalid={err("date") ? true : undefined} />
        {err("date") && <p className="field-error">{err("date")}</p>}
      </div>
      <fieldset>
        <legend className="field-label">Preferred time</legend>
        <div className="mt-2 grid grid-cols-2 gap-2">
          {TIMES.map(([v, label]) => (
            <label key={v} className="cursor-pointer">
              <input type="radio" name="time" value={v} defaultChecked={v === "ANY"} className="peer sr-only" />
              <span className="block border border-ink/15 px-3 py-2 text-center text-sm text-ink transition peer-checked:border-forest peer-checked:bg-forest peer-checked:text-cream peer-focus-visible:outline peer-focus-visible:outline-1 peer-focus-visible:outline-clay">{label}</span>
            </label>
          ))}
        </div>
      </fieldset>

      <div>
        <label className="field-label" htmlFor="cf-name">Name</label>
        <input id="cf-name" name="name" className="field" autoComplete="name" />
        {err("name") && <p className="field-error">{err("name")}</p>}
      </div>
      <div>
        <label className="field-label" htmlFor="cf-phone">Phone or WhatsApp</label>
        <input id="cf-phone" name="phone" type="tel" className="field" autoComplete="tel" />
        {err("phone") && <p className="field-error">{err("phone")}</p>}
      </div>
      <div className="sm:col-span-2">
        <label className="field-label" htmlFor="cf-email">Email</label>
        <input id="cf-email" name="email" type="email" className="field" autoComplete="email" />
        {err("email") && <p className="field-error">{err("email")}</p>}
      </div>
      <div className="sm:col-span-2">
        <label className="field-label" htmlFor="cf-message">Anything else? <span className="font-normal text-stone">(optional)</span></label>
        <textarea id="cf-message" name="message" rows={4} className="field" placeholder={placeholder} />
        {err("message") && <p className="field-error">{err("message")}</p>}
      </div>
      {state?.error && <p className="field-error sm:col-span-2">{state.error}</p>}
      <div className="sm:col-span-2">
        <button className="btn-primary" disabled={pending}>{pending && <Loader2 className="h-4 w-4 animate-spin" />}{submitLabel}</button>
        <p className="mt-3 text-xs text-stone">No payment now. We use your details only to arrange your visit. See our <Link href="/policies/privacy-policy" className="link">privacy policy</Link>.</p>
      </div>
    </form>
  );
}
