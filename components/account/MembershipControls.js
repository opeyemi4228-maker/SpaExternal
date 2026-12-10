"use client";

import { useState, useTransition } from "react";
import { Loader2 } from "lucide-react";
import { joinMembershipAction, pauseMembershipAction, resumeMembershipAction, cancelMembershipAction } from "@/app/actions/account";

export function JoinButton({ planSlug, label = "Join", className = "btn-primary w-full", needsEmail = false, tone = "dark" }) {
  const [pending, start] = useTransition();
  const [error, setError] = useState(null);
  const [email, setEmail] = useState("");
  return (
    <form
      onSubmit={(e) => {
        e.preventDefault();
        start(async () => {
          const res = await joinMembershipAction(planSlug, needsEmail ? email : null);
          if (res && !res.ok) setError(res.error);
        });
      }}
      className="space-y-3"
    >
      {needsEmail && (
        <label className="block">
          <span className={`field-label ${tone === "light" ? "text-cream/80" : ""}`}>Email for receipts</span>
          <input type="email" required value={email} onChange={(e) => setEmail(e.target.value)} autoComplete="email" placeholder="you@email.com" className="field" />
        </label>
      )}
      <button type="submit" disabled={pending} className={className}>
        {pending ? <Loader2 className="h-4 w-4 animate-spin" aria-hidden /> : label}
      </button>
      {error && <p className={`field-error ${tone === "light" ? "text-red-200" : ""}`} role="alert">{error}</p>}
    </form>
  );
}

export default function MembershipControls({ status, cancelAtPeriodEnd, pauseDaysLeft }) {
  const [pending, start] = useTransition();
  const [msg, setMsg] = useState(null);
  const [days, setDays] = useState(Math.min(14, pauseDaysLeft));
  const [confirmCancel, setConfirmCancel] = useState(false);
  const run = (fn, ok) => start(async () => {
    const r = await fn();
    setMsg(r.ok ? { ok: true, text: ok(r) } : { ok: false, text: r.error });
  });

  return (
    <div className="space-y-10">
      {status === "ACTIVE" && pauseDaysLeft >= 7 && (
        <div>
          <p className="font-display text-2xl text-forest">Pause</p>
          <p className="mt-2 text-sm text-stone">Travelling or busy? Pause for up to {pauseDaysLeft} more days this year. Your renewal date moves with it.</p>
          <div className="mt-5 flex flex-wrap items-center gap-4">
            <label className="sr-only" htmlFor="pause-days">Days</label>
            <select id="pause-days" value={days} onChange={(e) => setDays(Number(e.target.value))} className="field w-40 py-2.5">
              {[7, 14, 21, 30].filter((d) => d <= pauseDaysLeft).map((d) => <option key={d} value={d}>{d} days</option>)}
            </select>
            <button type="button" disabled={pending} onClick={() => run(() => pauseMembershipAction(days), (r) => `Paused until ${new Date(r.result).toLocaleDateString("en-GB", { day: "numeric", month: "long" })}.`)} className="btn-outline">Pause</button>
          </div>
        </div>
      )}
      {status === "PAUSED" && (
        <div>
          <p className="font-display text-2xl text-forest">Resume</p>
          <p className="mt-2 text-sm text-stone">Back early? Resume now and carry on where you left off.</p>
          <button type="button" disabled={pending} onClick={() => run(resumeMembershipAction, () => "Welcome back — your membership is active.")} className="btn-primary mt-5">Resume membership</button>
        </div>
      )}
      {!cancelAtPeriodEnd && (
        <div>
          <p className="font-display text-2xl text-forest">Cancel</p>
          <p className="mt-2 text-sm text-stone">Your membership stays active until the end of the paid period (or your minimum term, if later). Unused credits stay valid until they expire.</p>
          {confirmCancel ? (
            <div className="mt-5 flex flex-wrap items-center gap-4">
              <button type="button" disabled={pending} onClick={() => run(cancelMembershipAction, (r) => `Cancelled. Your membership ends on ${new Date(r.result).toLocaleDateString("en-GB", { day: "numeric", month: "long", year: "numeric" })}.`)} className="btn bg-danger text-white hover:bg-ink">Yes, cancel</button>
              <button type="button" onClick={() => setConfirmCancel(false)} className="link-line text-stone">Keep my membership</button>
            </div>
          ) : (
            <button type="button" onClick={() => setConfirmCancel(true)} className="link-line mt-5 text-danger">Cancel membership</button>
          )}
        </div>
      )}
      {pending && <Loader2 className="h-5 w-5 animate-spin text-stone" aria-label="Working" />}
      {msg && <p className={`border-l-2 px-4 py-3 text-sm ${msg.ok ? "border-success bg-emerald-50 text-success" : "border-danger bg-red-50 text-danger"}`} role="status">{msg.text}</p>}
    </div>
  );
}
