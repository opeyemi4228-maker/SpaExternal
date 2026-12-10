"use client";

import { useActionState, useEffect, useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { Loader2, Lock, Truck, Store, Gift } from "lucide-react";
import { checkoutAction, cartSummaryFor } from "@/app/actions/checkout";

const naira = (n) => `₦${Math.round(n).toLocaleString("en-NG")}`;

export default function CheckoutForm({ cart, zones, branch, defaults }) {
  const router = useRouter();
  const [state, action, pending] = useActionState(checkoutAction, null);
  const [fulfilment, setFulfilment] = useState(cart.hasPhysical ? "DELIVERY" : null);
  const [zoneId, setZoneId] = useState("");
  const [summary, setSummary] = useState({ subtotal: cart.subtotal, discount: cart.discount, deliveryFee: 0, total: cart.total });
  const [, start] = useTransition();
  const hasGift = cart.items.some((i) => i.kind !== "PRODUCT");

  useEffect(() => {
    start(async () => { const s = await cartSummaryFor(fulfilment === "DELIVERY" ? zoneId : null, fulfilment); if (s) setSummary(s); });
  }, [zoneId, fulfilment]);

  useEffect(() => { if (state?.ok && state.redirect) router.push(state.redirect); }, [state, router]);
  const err = (k) => state?.errors?.[k]?.[0];
  const zone = zones.find((z) => z.id === zoneId);

  return (
    <form action={action} className="grid gap-12 lg:grid-cols-[1fr_400px]" noValidate>
      <div className="space-y-10">
        <section>
          <h2 className="text-2xl text-forest">Contact</h2>
          <div className="mt-4 grid gap-4 sm:grid-cols-2">
            <div className="sm:col-span-2">
              <label className="field-label" htmlFor="name">Full name</label>
              <input id="name" name="name" className="field" autoComplete="name" defaultValue={defaults.name} required />
              {err("name") && <p className="field-error">{err("name")}</p>}
            </div>
            <div>
              <label className="field-label" htmlFor="email">Email</label>
              <input id="email" name="email" type="email" className="field" autoComplete="email" defaultValue={defaults.email} required />
              {err("email") && <p className="field-error">{err("email")}</p>}
            </div>
            <div>
              <label className="field-label" htmlFor="phone">Phone (WhatsApp)</label>
              <input id="phone" name="phone" type="tel" className="field" autoComplete="tel" placeholder="0803 123 4567" defaultValue={defaults.phone} required />
              {err("phone") && <p className="field-error">{err("phone")}</p>}
            </div>
          </div>
        </section>

        {cart.hasPhysical && (
          <section>
            <h2 className="text-2xl text-forest">Delivery</h2>
            <input type="hidden" name="fulfilment" value={fulfilment ?? ""} />
            <div className="mt-4 grid gap-3 sm:grid-cols-2">
              {[
                { v: "DELIVERY", icon: Truck, t: "Deliver to me", d: "Lagos-wide, by dispatch rider" },
                { v: "PICKUP", icon: Store, t: "Pick up at the spa", d: `Free · ${branch.name.replace("Rejuvenating Spa — ", "")}, usually same day` },
              ].map((o) => (
                <button type="button" key={o.v} onClick={() => setFulfilment(o.v)} aria-pressed={fulfilment === o.v}
                  className={`flex items-start gap-3 rounded-2xl border p-4 text-left transition ${fulfilment === o.v ? "border-forest bg-mist/50 ring-1 ring-forest" : "border-ink/15 bg-paper hover:border-forest/40"}`}>
                  <o.icon className="mt-0.5 h-5 w-5 text-forest" />
                  <span><span className="block font-semibold">{o.t}</span><span className="text-sm text-stone">{o.d}</span></span>
                </button>
              ))}
            </div>
            {fulfilment === "DELIVERY" && (
              <div className="mt-5 grid gap-4 sm:grid-cols-2">
                <div className="sm:col-span-2">
                  <label className="field-label" htmlFor="zoneId">Delivery area</label>
                  <select id="zoneId" name="zoneId" className="field" value={zoneId} onChange={(e) => setZoneId(e.target.value)} required>
                    <option value="">Choose your area…</option>
                    {zones.map((z) => <option key={z.id} value={z.id}>{z.name} — {z.fee ? naira(z.fee) : "Free"} · {z.eta}</option>)}
                  </select>
                  {zone && <p className="field-hint">Covers {zone.areas.join(", ")}.</p>}
                </div>
                <div className="sm:col-span-2">
                  <label className="field-label" htmlFor="line1">Street address</label>
                  <input id="line1" name="line1" className="field" autoComplete="street-address" placeholder="House number, street, estate" defaultValue={defaults.line1} />
                </div>
                <div>
                  <label className="field-label" htmlFor="area">Area / landmark</label>
                  <input id="area" name="area" className="field" placeholder="e.g. Off Admiralty Way" defaultValue={defaults.area} />
                </div>
                <div>
                  <label className="field-label" htmlFor="city">City</label>
                  <input id="city" name="city" className="field" defaultValue={defaults.city ?? "Lagos"} />
                </div>
              </div>
            )}
          </section>
        )}

        <section>
          <h2 className="flex items-center gap-2 text-2xl text-forest"><Gift className="h-5 w-5" />Gift note <span className="font-sans text-sm text-stone">(optional)</span></h2>
          <textarea name="giftMessage" rows={3} maxLength={500} className="field mt-4" placeholder={hasGift ? "Gift card messages were added with each card — anything else?" : "We'll handwrite it on a card and leave prices out."} />
          <label className="field-label mt-4" htmlFor="notes">Delivery notes</label>
          <input id="notes" name="notes" className="field" maxLength={1000} placeholder="Gate code, best time to call…" />
        </section>

        <section className="space-y-3 text-sm">
          <label className="flex items-start gap-3"><input type="checkbox" name="marketingConsent" className="mt-1 h-4 w-4 accent-forest" />Send me offers and skincare tips by email and WhatsApp. Unsubscribe anytime.</label>
          <label className="flex items-start gap-3"><input type="checkbox" name="acceptTerms" className="mt-1 h-4 w-4 accent-forest" required />
            <span>I agree to the <a href="/policies/terms" className="link" target="_blank">terms</a> and <a href="/policies/refund-policy" className="link" target="_blank">refund policy</a>.</span></label>
          {err("acceptTerms") && <p className="field-error">{err("acceptTerms")}</p>}
        </section>
      </div>

      <aside className="lg:sticky lg:top-28 lg:self-start">
        <div className="card space-y-5 p-6">
          <h2 className="text-2xl text-forest">Order summary</h2>
          <ul className="space-y-3 text-sm">
            {cart.items.map((i) => (
              <li key={i.id} className="flex justify-between gap-3"><span className="min-w-0"><span className="font-medium">{i.name}</span>{i.quantity > 1 && <span className="text-stone"> × {i.quantity}</span>}</span><span className="shrink-0">{naira(i.total)}</span></li>
            ))}
          </ul>
          <dl className="space-y-2 border-t border-ink/10 pt-4 text-sm">
            <div className="flex justify-between"><dt className="text-stone">Subtotal</dt><dd>{naira(summary.subtotal)}</dd></div>
            {summary.discount > 0 && <div className="flex justify-between text-success"><dt>Discount{cart.promoCode ? ` (${cart.promoCode})` : ""}</dt><dd>−{naira(summary.discount)}</dd></div>}
            {cart.hasPhysical && <div className="flex justify-between"><dt className="text-stone">Delivery</dt><dd>{fulfilment === "PICKUP" ? "Free pickup" : zoneId ? (summary.deliveryFee ? naira(summary.deliveryFee) : "Free") : "—"}</dd></div>}
            <div className="flex justify-between border-t border-ink/10 pt-3 text-lg font-semibold"><dt>Total</dt><dd>{naira(summary.total)}</dd></div>
          </dl>
          {state?.error && <p className="rounded-xl bg-danger/10 p-3 text-sm text-danger">{state.error}</p>}
          <button className="btn-primary w-full py-3.5" disabled={pending || (fulfilment === "DELIVERY" && !zoneId)}>
            {pending ? <Loader2 className="h-4 w-4 animate-spin" /> : <Lock className="h-4 w-4" />}Pay {naira(summary.total)}
          </button>
          <p className="text-center text-xs text-stone">You’ll be taken to Paystack to pay by card, bank transfer or USSD. Items are reserved for 30 minutes.</p>
        </div>
      </aside>
    </form>
  );
}
