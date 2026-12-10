"use client";

import { useEffect, useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { CalendarClock, X, Loader2, Check, ThumbsUp } from "lucide-react";
import { cancelAction, rescheduleAction, confirmAction } from "@/app/actions/manage";

const TZ = "Africa/Lagos";
const fmtTime = (iso) => new Intl.DateTimeFormat("en-GB", { timeZone: TZ, hour: "numeric", minute: "2-digit", hour12: true }).format(new Date(iso)).replace(" ", "").toLowerCase();
const keyOf = (d) => new Date(new Date(d).getTime() + 3600e3).toISOString().slice(0, 10);
const addDays = (key, n) => { const d = new Date(`${key}T12:00:00Z`); d.setUTCDate(d.getUTCDate() + n); return d.toISOString().slice(0, 10); };
const naira = (n) => `₦${Math.round(n).toLocaleString("en-NG")}`;

export default function ManageActions({ token, policy, depositPaid, startIso }) {
  const router = useRouter();
  const [mode, setMode] = useState(null);
  const [pending, start] = useTransition();
  const [result, setResult] = useState(null);

  return (
    <section className="mt-8 rounded-2xl border border-ink/10 bg-paper p-6" aria-label="Manage booking">
      <h2 className="text-2xl text-forest">Manage your booking</h2>
      {result?.ok && <p className="mt-3 rounded-xl bg-emerald-50 px-4 py-3 text-sm text-success" role="status">{result.message}</p>}
      {result && !result.ok && <p className="mt-3 rounded-xl bg-red-50 px-4 py-3 text-sm text-danger" role="alert">{result.error}</p>}
      <div className="mt-4 flex flex-wrap gap-2">
        {policy.canConfirm && (
          <button type="button" disabled={pending} onClick={() => start(async () => { await confirmAction(token); setResult({ ok: true, message: "Thank you — see you soon!" }); router.refresh(); })} className="btn-primary btn-sm"><ThumbsUp className="h-4 w-4" />I’ll be there</button>
        )}
        {policy.canReschedule && <button type="button" onClick={() => setMode(mode === "move" ? null : "move")} className="btn-outline btn-sm"><CalendarClock className="h-4 w-4" />Reschedule</button>}
        {policy.canCancel && <button type="button" onClick={() => setMode(mode === "cancel" ? null : "cancel")} className="btn-ghost btn-sm text-danger"><X className="h-4 w-4" />Cancel booking</button>}
      </div>
      {!policy.canReschedule && policy.canCancel && <p className="mt-3 text-xs text-stone">Online rescheduling is available once, up to {policy.windowHours} hours before. Please call us for later changes.</p>}

      {mode === "move" && <Reschedule token={token} startIso={startIso} onDone={(r) => { setResult(r); if (r.ok) { setMode(null); router.refresh(); } }} />}

      {mode === "cancel" && (
        <div className="mt-6 rounded-xl bg-linen/60 p-5">
          {policy.freeCancel ? (
            <>
              <p className="font-semibold">Cancel free of charge</p>
              {depositPaid > 0 ? <p className="mt-1 text-sm text-stone">What would you like us to do with your {naira(depositPaid)} deposit?</p> : <p className="mt-1 text-sm text-stone">Any gift card, credit or store credit used will be restored.</p>}
              <div className="mt-4 flex flex-wrap gap-2">
                <button type="button" disabled={pending} onClick={() => start(async () => { const r = await cancelAction(token, "CREDIT"); setResult(r.ok ? { ok: true, message: r.outcomeText || "Booking cancelled." } : r); router.refresh(); })} className="btn-primary btn-sm">{pending ? <Loader2 className="h-4 w-4 animate-spin" /> : null}{depositPaid > 0 ? "Keep as account credit" : "Cancel booking"}</button>
                {depositPaid > 0 && <button type="button" disabled={pending} onClick={() => start(async () => { const r = await cancelAction(token, "REFUND"); setResult(r.ok ? { ok: true, message: r.outcomeText } : r); router.refresh(); })} className="btn-outline btn-sm">Refund to my card</button>}
              </div>
            </>
          ) : (
            <>
              <p className="font-semibold text-danger">Your deposit is non-refundable</p>
              <p className="mt-1 text-sm text-stone">{policy.groupLocked ? "Experiences and group bookings are non-refundable within 72 hours." : `Your appointment is less than ${policy.windowHours} hours away.`} If you cancel, the {naira(depositPaid)} deposit will be kept, per our cancellation policy.</p>
              <button type="button" disabled={pending} onClick={() => start(async () => { const r = await cancelAction(token, "CREDIT"); setResult(r.ok ? { ok: true, message: "Booking cancelled." } : r); router.refresh(); })} className="btn-outline btn-sm mt-4 border-danger/40 text-danger">{pending && <Loader2 className="h-4 w-4 animate-spin" />}Cancel anyway</button>
            </>
          )}
        </div>
      )}
    </section>
  );
}

function Reschedule({ token, startIso, onDone }) {
  const today = keyOf(Date.now());
  const [date, setDate] = useState(keyOf(startIso) < today ? today : keyOf(startIso));
  const [slots, setSlots] = useState(null);
  const [chosen, setChosen] = useState(null);
  const [pending, start] = useTransition();

  useEffect(() => {
    setSlots(null);
    setChosen(null);
    fetch(`/api/v1/manage/${token}/slots?date=${date}`, { cache: "no-store" }).then((r) => r.json()).then((j) => setSlots(j.slots ?? []));
  }, [token, date]);

  return (
    <div className="mt-6 rounded-xl bg-linen/60 p-5">
      <div className="flex flex-wrap items-center gap-3">
        <label htmlFor="rs-date" className="text-sm font-semibold">New date</label>
        <input id="rs-date" type="date" min={today} max={addDays(today, 90)} value={date} onChange={(e) => e.target.value && setDate(e.target.value)} className="field w-auto py-2" />
      </div>
      <div className="mt-4">
        {slots === null ? <Loader2 className="h-5 w-5 animate-spin text-stone" /> : slots.length === 0 ? <p className="text-sm text-stone">No times available that day — try another date.</p> : (
          <div className="grid grid-cols-3 gap-2 sm:grid-cols-6">
            {slots.map((s) => (
              <button key={s} type="button" onClick={() => setChosen(s)} aria-pressed={chosen === s} className={`rounded-xl border py-2 text-sm font-semibold ${chosen === s ? "border-forest bg-forest text-cream" : "border-ink/10 bg-paper"}`}>{fmtTime(s)}</button>
            ))}
          </div>
        )}
      </div>
      <button type="button" disabled={!chosen || pending} onClick={() => start(async () => { const r = await rescheduleAction(token, chosen); onDone(r.ok ? { ok: true, message: "Done — your booking has been moved. We've sent you the new details." } : r); })} className="btn-primary btn-sm mt-5">
        {pending ? <Loader2 className="h-4 w-4 animate-spin" /> : <Check className="h-4 w-4" />}Move my booking
      </button>
    </div>
  );
}
