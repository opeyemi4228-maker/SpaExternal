"use client";

import { useActionState, useEffect, useRef } from "react";
import { ArrowRight, Loader2, MessageCircle, Mail } from "lucide-react";
import { requestCodeAction, verifyCodeAction } from "@/app/actions/account";

export default function LoginForm({ next = "/account", mode = "signin" }) {
  const signup = mode === "signup";
  // One state machine: "contact" → request a code → "code" → verify (or reset back).
  const [state, dispatch, pending] = useActionState(async (prev, fd) => {
    const intents = fd.getAll("intent");
    if (intents.includes("reset")) return { step: "contact", contact: prev?.contact };
    if (intents.includes("verify")) return verifyCodeAction(prev, fd);
    // Sign-up asks for the name first; carry it to the code step so it isn't asked twice.
    const res = await requestCodeAction(prev, fd);
    return signup ? { ...res, firstName: String(fd.get("firstName") ?? "").trim(), lastName: String(fd.get("lastName") ?? "").trim() } : res;
  }, null);
  const codeRef = useRef(null);
  const step = state?.step === "code" ? "code" : "contact";

  useEffect(() => {
    if (step === "code") codeRef.current?.focus();
  }, [step]);

  if (step === "contact") {
    return (
      <form action={dispatch} className="space-y-6" noValidate>
        <input type="hidden" name="intent" value="request" />
        <input type="hidden" name="next" value={next} />
        {signup && (
          <div className="grid gap-4 sm:grid-cols-2">
            <div><label htmlFor="firstName" className="field-label">First name</label><input id="firstName" name="firstName" required minLength={2} autoComplete="given-name" defaultValue={state?.firstName ?? ""} className="field py-4" /></div>
            <div><label htmlFor="lastName" className="field-label">Last name <span className="normal-case tracking-normal text-stone">(optional)</span></label><input id="lastName" name="lastName" autoComplete="family-name" defaultValue={state?.lastName ?? ""} className="field py-4" /></div>
          </div>
        )}
        <div>
          <label htmlFor="contact" className="field-label">WhatsApp number or email</label>
          <input id="contact" name="contact" required autoComplete="username" inputMode="email" defaultValue={state?.contact ?? ""} placeholder="0803 123 4567 or you@email.com" className="field py-4 text-lg" aria-invalid={Boolean(state?.error)} aria-describedby="contact-help" />
          <p id="contact-help" className="field-hint">We’ll send you a 6 digit code. No password to remember.</p>
          {state?.error && <p className="field-error" role="alert">{state.error}</p>}
        </div>
        <button type="submit" disabled={pending} className="btn-primary w-full py-4">
          {pending ? <Loader2 className="h-4 w-4 animate-spin" aria-hidden /> : <>{signup ? "Create my account" : "Send my code"} <ArrowRight className="h-4 w-4" strokeWidth={1.4} aria-hidden /></>}
        </button>
      </form>
    );
  }

  const Channel = state.channel === "email" ? Mail : MessageCircle;
  return (
    <form action={dispatch} className="space-y-6" noValidate>
      <input type="hidden" name="intent" value="verify" />
      <input type="hidden" name="contact" value={state.contact} />
      <input type="hidden" name="next" value={state.next ?? next} />
      <p className="flex items-start gap-3 bg-linen px-5 py-4 text-sm">
        <Channel className="mt-0.5 h-4 w-4 shrink-0 text-sage-dark" strokeWidth={1.4} aria-hidden />
        <span>We’ve sent a code to <strong className="font-medium">{state.contact}</strong>{state.channel === "email" ? "" : " on WhatsApp"}. It expires in 10 minutes.</span>
      </p>
      {state.devCode && <p className="border-l-2 border-amber-400 bg-amber-50 px-4 py-3 text-xs text-amber-900">Development mode: no message provider is set up, so here’s your code: <strong className="tracking-[0.3em]">{state.devCode}</strong></p>}
      <div>
        <label htmlFor="code" className="field-label">6 digit code</label>
        <input ref={codeRef} id="code" name="code" required inputMode="numeric" autoComplete="one-time-code" pattern="\d{6}" maxLength={6} placeholder="••••••" className="field py-4 text-center font-display text-3xl tracking-[0.6em]" aria-invalid={Boolean(state.error)} />
      </div>
      {signup && !state.isNew && (
        <p className="border-l-2 border-sage bg-linen px-4 py-3 text-sm text-ink">You already have an account with us. Enter the code to sign in.</p>
      )}
      {!signup && state.isNew && (
        <p className="border-l-2 border-sage bg-linen px-4 py-3 text-sm text-ink">We don’t have an account for this yet, so we’ll create one for you.</p>
      )}
      {state.isNew && signup && state.firstName?.length >= 2 ? (
        <>
          <input type="hidden" name="firstName" value={state.firstName} />
          <input type="hidden" name="lastName" value={state.lastName ?? ""} />
        </>
      ) : state.isNew && (
        <fieldset className="space-y-4">
          <legend className="mb-3 font-display text-2xl text-forest">Welcome! What should we call you?</legend>
          <div className="grid gap-4 sm:grid-cols-2">
            <div><label htmlFor="firstName" className="field-label">First name</label><input id="firstName" name="firstName" required autoComplete="given-name" defaultValue={state.firstName ?? ""} className="field" /></div>
            <div><label htmlFor="lastName" className="field-label">Last name</label><input id="lastName" name="lastName" autoComplete="family-name" defaultValue={state.lastName ?? ""} className="field" /></div>
          </div>
        </fieldset>
      )}
      {state.error && <p className="field-error" role="alert">{state.error}</p>}
      <button type="submit" disabled={pending} className="btn-primary w-full py-4">
        {pending ? <Loader2 className="h-4 w-4 animate-spin" aria-hidden /> : state.isNew ? "Create my account" : "Sign in"}
      </button>
      <button type="submit" name="intent" value="reset" formNoValidate className="link-line mx-auto block text-stone">Use a different number or email</button>
    </form>
  );
}
