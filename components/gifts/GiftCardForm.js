"use client";

import { useActionState, useEffect, useState } from "react";
import Link from "next/link";
import { Check, Loader2 } from "lucide-react";
import { addGiftCardToCart } from "@/app/actions/cart";
import GiftCardVisual, { DESIGNS } from "./GiftCardVisual";

export default function GiftCardForm({ presets, min, max, today }) {
  const [state, action, pending] = useActionState(addGiftCardToCart, null);
  const [amount, setAmount] = useState(presets[1] ?? presets[0]);
  const [custom, setCustom] = useState(false);
  const [design, setDesign] = useState("sage");
  const [to, setTo] = useState("");
  const [from, setFrom] = useState("");
  const [when, setWhen] = useState("now");
  const [formKey, setFormKey] = useState(0);
  useEffect(() => {
    if (state?.ok) window.dispatchEvent(new CustomEvent("cart:added"));
  }, [state]);
  const err = (k) => state?.errors?.[k]?.[0];

  if (state?.ok) {
    return (
      <div className="card p-8 text-center">
        <span className="mx-auto grid h-14 w-14 place-items-center rounded-full bg-success/10 text-success"><Check className="h-7 w-7" /></span>
        <h2 className="mt-4 text-3xl text-forest">Added to your bag</h2>
        <p className="mt-2 text-stone">Your ₦{Number(amount).toLocaleString("en-NG")} gift card for {to} is ready for checkout.</p>
        <div className="mt-6 flex flex-wrap justify-center gap-3">
          <Link href="/checkout" className="btn-primary">Checkout</Link>
          <button type="button" className="btn-outline" onClick={() => { setTo(""); setFormKey((k) => k + 1); window.location.reload(); }}>Send another</button>
        </div>
      </div>
    );
  }

  return (
    <div className="grid gap-10 lg:grid-cols-[1fr_1fr]" key={formKey}>
      <div className="lg:sticky lg:top-28 lg:self-start">
        <GiftCardVisual design={design} amount={amount} to={to || "someone special"} from={from} />
        <p className="mt-4 text-center text-sm text-stone">Valid 12 months · redeemable on any treatment, package or product</p>
      </div>
      <form action={action} className="space-y-7" noValidate>
        <fieldset>
          <legend className="field-label">Amount</legend>
          <div className="flex flex-wrap gap-2">
            {presets.map((p) => (
              <button key={p} type="button" onClick={() => { setAmount(p); setCustom(false); }} className={`chip ${!custom && amount === p ? "chip-active" : ""}`}>₦{p.toLocaleString("en-NG")}</button>
            ))}
            <button type="button" onClick={() => setCustom(true)} className={`chip ${custom ? "chip-active" : ""}`}>Other amount</button>
          </div>
          {custom && (
            <div className="mt-3">
              <input type="number" inputMode="numeric" min={min} max={max} step={1000} className="field" placeholder={`₦${min.toLocaleString()} – ₦${max.toLocaleString()}`} onChange={(e) => setAmount(Number(e.target.value) || "")} />
            </div>
          )}
          <input type="hidden" name="amount" value={amount} />
          {err("amount") && <p className="field-error">{err("amount")}</p>}
        </fieldset>

        <fieldset>
          <legend className="field-label">Design</legend>
          <div className="grid grid-cols-4 gap-3">
            {Object.entries(DESIGNS).map(([k, d]) => (
              <button key={k} type="button" onClick={() => setDesign(k)} aria-pressed={design === k} className={`rounded-xl p-1 ring-2 transition ${design === k ? "ring-forest" : "ring-transparent hover:ring-ink/15"}`}>
                <span className={`block aspect-[1.6/1] rounded-lg ${d.bg}`} />
                <span className="mt-1 block text-xs">{d.label}</span>
              </button>
            ))}
          </div>
          <input type="hidden" name="design" value={design} />
        </fieldset>

        <div className="grid gap-4 sm:grid-cols-2">
          <div>
            <label className="field-label" htmlFor="recipientName">Recipient’s name</label>
            <input id="recipientName" name="recipientName" className="field" value={to} onChange={(e) => setTo(e.target.value)} maxLength={80} />
            {err("recipientName") && <p className="field-error">{err("recipientName")}</p>}
          </div>
          <div>
            <label className="field-label" htmlFor="fromName">From</label>
            <input id="fromName" name="fromName" className="field" value={from} onChange={(e) => setFrom(e.target.value)} maxLength={80} />
            {err("fromName") && <p className="field-error">{err("fromName")}</p>}
          </div>
          <div>
            <label className="field-label" htmlFor="recipientPhone">Their WhatsApp number</label>
            <input id="recipientPhone" name="recipientPhone" type="tel" className="field" placeholder="0803 123 4567" />
            {err("recipientPhone") && <p className="field-error">{err("recipientPhone")}</p>}
          </div>
          <div>
            <label className="field-label" htmlFor="recipientEmail">…or their email</label>
            <input id="recipientEmail" name="recipientEmail" type="email" className="field" />
            {err("recipientEmail") && <p className="field-error">{err("recipientEmail")}</p>}
          </div>
        </div>

        <div>
          <label className="field-label" htmlFor="message">Personal message <span className="font-normal text-stone">(optional)</span></label>
          <textarea id="message" name="message" rows={3} maxLength={300} className="field" placeholder="Happy birthday — you deserve a slow afternoon." />
        </div>

        <fieldset>
          <legend className="field-label">When should we send it?</legend>
          <div className="flex flex-wrap gap-2">
            <button type="button" onClick={() => setWhen("now")} className={`chip ${when === "now" ? "chip-active" : ""}`}>Right after payment</button>
            <button type="button" onClick={() => setWhen("later")} className={`chip ${when === "later" ? "chip-active" : ""}`}>On a date</button>
          </div>
          {when === "later" && <input type="date" name="deliverOn" min={today} className="field mt-3 max-w-xs" />}
          <p className="field-hint">Scheduled cards arrive at 8am Lagos time by WhatsApp and/or email.</p>
          {err("deliverOn") && <p className="field-error">{err("deliverOn")}</p>}
        </fieldset>

        {state?.error && <p className="field-error">{state.error}</p>}
        <button className="btn-primary w-full py-3.5" disabled={pending || !amount}>
          {pending && <Loader2 className="h-4 w-4 animate-spin" />}Add gift card to bag · ₦{Number(amount || 0).toLocaleString("en-NG")}
        </button>
      </form>
    </div>
  );
}
