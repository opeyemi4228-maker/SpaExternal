"use client";

import { useActionState } from "react";
import { ArrowRight, Check, Loader2 } from "lucide-react";
import { subscribeNewsletter } from "@/app/actions/forms";

export default function NewsletterForm({ source = "footer", tone = "dark" }) {
  const [state, action, pending] = useActionState(subscribeNewsletter, null);
  if (state?.ok) {
    return (
      <p className={`mt-4 inline-flex items-center gap-2 text-sm ${tone === "dark" ? "text-sand" : "text-forest"}`} role="status">
        <Check className="h-4 w-4" aria-hidden /> You’re on the list. Use code <strong>WELCOME10</strong> on your first booking.
      </p>
    );
  }
  return (
    <form action={action} className="mt-4">
      <input type="hidden" name="source" value={source} />
      <input type="text" name="company" tabIndex={-1} autoComplete="off" className="hidden" aria-hidden />
      <div className={`flex border-b ${tone === "dark" ? "border-cream/30 focus-within:border-cream" : "border-ink/25 focus-within:border-ink"} transition-colors`}>
        <label htmlFor={`nl-${source}`} className="sr-only">Email address</label>
        <input id={`nl-${source}`} name="email" type="email" required placeholder="Your email address" autoComplete="email" className={`min-w-0 flex-1 bg-transparent py-3 text-[15px] outline-none ${tone === "dark" ? "text-cream placeholder:text-cream/50" : "text-ink placeholder:text-stone/60"}`} />
        <button type="submit" disabled={pending} className="inline-flex shrink-0 items-center gap-2 pl-4 text-[0.7rem] font-medium uppercase tracking-[0.22em]" aria-label="Subscribe">
          Subscribe
          {pending ? <Loader2 className="h-4 w-4 animate-spin" /> : <ArrowRight className="h-4 w-4" strokeWidth={1.4} />}
        </button>
      </div>
      {state?.error && <p className="mt-2 text-xs text-red-300" role="alert">{state.error}</p>}
      <p className={`mt-2 text-[11px] ${tone === "dark" ? "text-cream/50" : "text-stone"}`}>We’ll only email you with your consent. Unsubscribe any time.</p>
    </form>
  );
}
