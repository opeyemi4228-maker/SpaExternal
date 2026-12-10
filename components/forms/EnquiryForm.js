"use client";

import Link from "next/link";
import { useActionState } from "react";
import { Check, Loader2 } from "lucide-react";
import { submitEnquiry } from "@/app/actions/forms";

export default function EnquiryForm({ type = "CONTACT", showGroup = false, showCompany = false, placeholder = "How can we help?", submitLabel = "Send message", defaultMessage = "" }) {
  const [state, action, pending] = useActionState(submitEnquiry, null);
  const err = (k) => state?.errors?.[k]?.[0];
  if (state?.ok) {
    return (
      <div className="card p-8 text-center" role="status">
        <span className="mx-auto grid h-14 w-14 place-items-center rounded-full bg-success/10 text-success"><Check className="h-7 w-7" /></span>
        <h3 className="mt-4 text-3xl text-forest">Thank you — message received</h3>
        <p className="mt-2 text-stone">We reply within one working day, usually much sooner. For anything urgent, WhatsApp us.</p>
      </div>
    );
  }
  return (
    <form action={action} className="card grid gap-4 p-6 sm:grid-cols-2 sm:p-8" noValidate>
      <input type="hidden" name="type" value={type} />
      <div className="hidden" aria-hidden><label>Website<input name="website" tabIndex={-1} autoComplete="off" /></label></div>
      <div>
        <label className="field-label" htmlFor="eq-name">Name</label>
        <input id="eq-name" name="name" className="field" autoComplete="name" />
        {err("name") && <p className="field-error">{err("name")}</p>}
      </div>
      <div>
        <label className="field-label" htmlFor="eq-email">Email</label>
        <input id="eq-email" name="email" type="email" className="field" autoComplete="email" />
        {err("email") && <p className="field-error">{err("email")}</p>}
      </div>
      <div className={showCompany ? "" : "sm:col-span-2"}>
        <label className="field-label" htmlFor="eq-phone">Phone <span className="font-normal text-stone">(optional)</span></label>
        <input id="eq-phone" name="phone" type="tel" className="field" autoComplete="tel" />
        {err("phone") && <p className="field-error">{err("phone")}</p>}
      </div>
      {showCompany && (
        <div>
          <label className="field-label" htmlFor="eq-company">Company</label>
          <input id="eq-company" name="company" className="field" autoComplete="organization" />
        </div>
      )}
      {showGroup && (
        <>
          <div>
            <label className="field-label" htmlFor="eq-guests">Number of guests</label>
            <input id="eq-guests" name="guests" type="number" min={1} max={500} className="field" />
          </div>
          <div>
            <label className="field-label" htmlFor="eq-date">Preferred date</label>
            <input id="eq-date" name="date" type="date" className="field" />
          </div>
        </>
      )}
      <div className="sm:col-span-2">
        <label className="field-label" htmlFor="eq-message">Message</label>
        <textarea id="eq-message" name="message" rows={5} className="field" placeholder={placeholder} defaultValue={defaultMessage} />
        {err("message") && <p className="field-error">{err("message")}</p>}
      </div>
      {state?.error && <p className="field-error sm:col-span-2">{state.error}</p>}
      <div className="sm:col-span-2">
        <button className="btn-primary" disabled={pending}>{pending && <Loader2 className="h-4 w-4 animate-spin" />}{submitLabel}</button>
        <p className="mt-3 text-xs text-stone">We use your details only to reply to this message. See our <Link href="/policies/privacy-policy" className="link">privacy policy</Link>.</p>
      </div>
    </form>
  );
}
