"use client";

import { useActionState } from "react";
import { Check, Loader2 } from "lucide-react";
import { updateProfileAction } from "@/app/actions/account";

export default function ProfileForm({ client }) {
  const [state, action, pending] = useActionState(updateProfileAction, null);
  const err = (k) => state?.errors?.[k]?.[0];
  const consent = client.marketingConsent ?? {};
  return (
    <form action={action} className="space-y-6">
      <div className="grid gap-5 sm:grid-cols-2">
        <div><label htmlFor="pf-first" className="field-label">First name</label><input id="pf-first" name="firstName" defaultValue={client.firstName} required className="field" autoComplete="given-name" />{err("firstName") && <p className="field-error">{err("firstName")}</p>}</div>
        <div><label htmlFor="pf-last" className="field-label">Last name</label><input id="pf-last" name="lastName" defaultValue={client.lastName} className="field" autoComplete="family-name" /></div>
      </div>
      <div className="grid gap-5 sm:grid-cols-2">
        <div><label htmlFor="pf-email" className="field-label">Email</label><input id="pf-email" name="email" type="email" defaultValue={client.email ?? ""} className="field" autoComplete="email" />{err("email") && <p className="field-error">{err("email")}</p>}</div>
        <div><p className="field-label">WhatsApp number</p><p className="border border-ink/10 bg-linen/60 px-4 py-3 text-[15px] text-stone">{client.phone ?? "Not added"}</p><p className="field-hint">To change your number, message us.</p></div>
      </div>
      <fieldset>
        <legend className="field-label">Offers & news</legend>
        <div className="mt-2 space-y-2 text-[15px]">
          <label className="flex items-center gap-3"><input type="checkbox" name="whatsapp" defaultChecked={consent.whatsapp} className="h-4 w-4 accent-forest" />By WhatsApp</label>
          <label className="flex items-center gap-3"><input type="checkbox" name="emailOptIn" defaultChecked={consent.email} className="h-4 w-4 accent-forest" />By email</label>
        </div>
      </fieldset>
      <div className="flex items-center gap-5">
        <button type="submit" disabled={pending} className="btn-primary">{pending ? <Loader2 className="h-4 w-4 animate-spin" aria-hidden /> : "Save changes"}</button>
        {state?.ok && <p className="inline-flex items-center gap-1.5 text-sm text-success" role="status"><Check className="h-4 w-4" aria-hidden />Saved</p>}
        {state?.error && <p className="field-error" role="alert">{state.error}</p>}
      </div>
    </form>
  );
}
