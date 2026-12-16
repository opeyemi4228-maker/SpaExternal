"use client";

import Link from "next/link";
import { useActionState, useState } from "react";
import { Loader2, Lock } from "lucide-react";
import { applyAction } from "@/app/actions/institute";

const naira = (n) => `₦${Math.round(n).toLocaleString("en-NG")}`;

/** Apply for a course and pay online (full fee, or the deposit when the course has one). */
export default function ApplicationForm({ course, intakes }) {
  const [state, action, pending] = useActionState(applyAction, null);
  const [payOption, setPayOption] = useState("FULL");
  const err = (k) => state?.errors?.[k]?.[0];
  const open = intakes.filter((i) => i.canApply);
  const due = payOption === "DEPOSIT" && course.deposit ? course.deposit : course.fee;

  if (!open.length) {
    return (
      <div className="card p-7">
        <h3 className="font-display text-2xl text-forest">No dates open right now</h3>
        <p className="mt-2 text-stone">New dates are added regularly. <Link href="/institute#ask" className="link">Ask us</Link> to be told when the next one opens.</p>
      </div>
    );
  }

  return (
    <form action={action} className="card grid gap-5 p-6 sm:grid-cols-2 sm:p-8" noValidate>
      <div className="hidden" aria-hidden><label>Website<input name="website" tabIndex={-1} autoComplete="off" /></label></div>

      <fieldset className="sm:col-span-2">
        <legend className="field-label">Start date</legend>
        <div className="mt-2 grid gap-2">
          {open.map((i, n) => (
            <label key={i.id} className="cursor-pointer">
              <input type="radio" name="intakeId" value={i.id} defaultChecked={n === 0} className="peer sr-only" />
              <span className="flex items-center justify-between gap-4 border border-ink/15 px-4 py-3 text-sm transition peer-checked:border-forest peer-checked:bg-forest/[0.04] peer-checked:ring-1 peer-checked:ring-forest peer-focus-visible:outline peer-focus-visible:outline-1 peer-focus-visible:outline-clay">
                <span>
                  <span className="block font-medium text-ink">{i.label}</span>
                  {i.schedule && <span className="text-stone">{i.schedule}</span>}
                </span>
                <span className={`shrink-0 text-xs ${i.seatsLeft <= 3 ? "text-clay" : "text-stone"}`}>{i.seatsLeft} seat{i.seatsLeft === 1 ? "" : "s"} left</span>
              </span>
            </label>
          ))}
        </div>
        {err("intakeId") && <p className="field-error">{err("intakeId")}</p>}
      </fieldset>

      <div>
        <label className="field-label" htmlFor="ap-first">First name</label>
        <input id="ap-first" name="firstName" className="field" autoComplete="given-name" />
        {err("firstName") && <p className="field-error">{err("firstName")}</p>}
      </div>
      <div>
        <label className="field-label" htmlFor="ap-last">Last name</label>
        <input id="ap-last" name="lastName" className="field" autoComplete="family-name" />
        {err("lastName") && <p className="field-error">{err("lastName")}</p>}
      </div>
      <div>
        <label className="field-label" htmlFor="ap-email">Email</label>
        <input id="ap-email" name="email" type="email" className="field" autoComplete="email" />
        {err("email") && <p className="field-error">{err("email")}</p>}
      </div>
      <div>
        <label className="field-label" htmlFor="ap-phone">Phone or WhatsApp</label>
        <input id="ap-phone" name="phone" type="tel" className="field" autoComplete="tel" />
        {err("phone") && <p className="field-error">{err("phone")}</p>}
      </div>
      <div className="sm:col-span-2">
        <label className="field-label" htmlFor="ap-exp">Have you worked with skin before? <span className="font-normal text-stone">(optional)</span></label>
        <textarea id="ap-exp" name="experience" rows={3} className="field" placeholder="No experience is fine. If you have some, tell us where and for how long." />
      </div>
      <div className="sm:col-span-2">
        <label className="field-label" htmlFor="ap-why">What do you hope to do after the course? <span className="font-normal text-stone">(optional)</span></label>
        <textarea id="ap-why" name="motivation" rows={3} className="field" />
      </div>

      {course.deposit ? (
        <fieldset className="sm:col-span-2">
          <legend className="field-label">Payment</legend>
          <div className="mt-2 grid gap-2 sm:grid-cols-2">
            {[["FULL", "Pay the full fee", course.fee], ["DEPOSIT", "Pay a deposit now", course.deposit]].map(([v, label, amount]) => (
              <label key={v} className="cursor-pointer">
                <input type="radio" name="payOption" value={v} checked={payOption === v} onChange={() => setPayOption(v)} className="peer sr-only" />
                <span className="block border border-ink/15 px-4 py-3 text-sm transition peer-checked:border-forest peer-checked:ring-1 peer-checked:ring-forest peer-focus-visible:outline peer-focus-visible:outline-1 peer-focus-visible:outline-clay">
                  <span className="block font-medium text-ink">{label}</span>
                  <span className="text-stone">{naira(amount)}{v === "DEPOSIT" && `, then ${naira(course.fee - course.deposit)} before you start`}</span>
                </span>
              </label>
            ))}
          </div>
        </fieldset>
      ) : (
        <input type="hidden" name="payOption" value="FULL" />
      )}

      <label className="flex items-start gap-3 text-sm text-stone sm:col-span-2">
        <input type="checkbox" name="terms" className="mt-1 h-4 w-4 accent-forest" />
        <span>I understand my seat is held once payment is received, and that course fees follow the <Link href="/policies/refund-policy" className="link">refund policy</Link>.</span>
      </label>
      {err("terms") && <p className="field-error -mt-3 sm:col-span-2">{err("terms")}</p>}
      {state?.error && <p className="field-error sm:col-span-2">{state.error}</p>}

      <div className="sm:col-span-2">
        <button className="btn-primary w-full sm:w-auto" disabled={pending}>
          {pending ? <Loader2 className="h-4 w-4 animate-spin" /> : <Lock className="h-4 w-4" aria-hidden />}Apply and pay {naira(due)}
        </button>
        <p className="mt-3 text-xs text-stone">Secure payment by card, bank transfer or USSD.</p>
      </div>
    </form>
  );
}
