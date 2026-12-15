"use client";

import { useActionState, useEffect, useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import Image from "next/image";
import { Loader2, Lock, Truck, Store, Gift, ChevronDown, ShoppingBag } from "lucide-react";
import { checkoutAction, cartSummaryFor } from "@/app/actions/checkout";

const naira = (n) => `₦${Math.round(n).toLocaleString("en-NG")}`;

function H({ n, children }) {
  return (
    <h2 className="flex items-baseline gap-4 border-b border-ink/10 pb-4 font-display text-[1.7rem] text-ink">
      <span className="font-display text-lg italic text-clay">{n}</span>{children}
    </h2>
  );
}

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

  const lines = (
    <ul className="space-y-4">
      {cart.items.map((i) => (
        <li key={i.id} className="flex items-center gap-4 text-sm">
          <span className="relative h-16 w-14 shrink-0 overflow-hidden bg-linen">
            {i.image ? <Image src={i.image} alt="" fill sizes="56px" className="object-cover" /> : <ShoppingBag className="m-auto mt-5 h-5 w-5 text-stone" strokeWidth={1.4} />}
            {i.quantity > 1 && <span className="absolute right-0.5 top-0.5 grid h-5 min-w-5 place-items-center rounded-full bg-ink px-1 text-[10px] text-white">{i.quantity}</span>}
          </span>
          <span className="min-w-0 flex-1"><span className="line-clamp-2 text-ink">{i.name}</span>{i.subtitle && <span className="block truncate text-xs text-stone">{i.subtitle}</span>}</span>
          <span className="shrink-0 tabular-nums">{naira(i.total)}</span>
        </li>
      ))}
    </ul>
  );

  return (
    <form action={action} className="grid gap-12 lg:grid-cols-[1fr_420px] lg:gap-16" noValidate>
      <div className="min-w-0 space-y-12">
        <details className="group border-y border-ink/10 lg:hidden">
          <summary className="flex cursor-pointer list-none items-center justify-between py-4 text-sm [&::-webkit-details-marker]:hidden">
            <span className="inline-flex items-center gap-2 text-ink">Show order summary <ChevronDown className="h-4 w-4 transition group-open:rotate-180" aria-hidden /></span>
            <span className="font-display text-xl tabular-nums">{naira(summary.total)}</span>
          </summary>
          <div className="pb-5">{lines}</div>
        </details>

        <section>
          <H n="1">Contact</H>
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
            <H n="2">Delivery</H>
            <input type="hidden" name="fulfilment" value={fulfilment ?? ""} />
            <div className="mt-6 grid gap-3 sm:grid-cols-2">
              {[
                { v: "DELIVERY", icon: Truck, t: "Deliver to me", d: "Across Abuja, by dispatch rider" },
                { v: "PICKUP", icon: Store, t: "Pick up at the spa", d: `Free · ${branch.name.replace(/^Rejuvenating Spa\s*[—–,-]\s*/, "")}, usually same day` },
              ].map((o) => (
                <button type="button" key={o.v} onClick={() => setFulfilment(o.v)} aria-pressed={fulfilment === o.v}
                  className={`flex items-start gap-3.5 border p-5 text-left transition ${fulfilment === o.v ? "border-ink bg-paper shadow-[inset_0_0_0_1px_var(--color-ink)]" : "border-ink/15 bg-paper hover:border-ink/40"}`}>
                  <o.icon className="mt-0.5 h-5 w-5 text-clay" strokeWidth={1.4} />
                  <span><span className="block font-medium text-ink">{o.t}</span><span className="text-sm text-stone">{o.d}</span></span>
                </button>
              ))}
            </div>
            {fulfilment === "DELIVERY" && (
              <div className="mt-5 grid gap-4 sm:grid-cols-2">
                <div className="sm:col-span-2">
                  <label className="field-label" htmlFor="zoneId">Delivery area</label>
                  <select id="zoneId" name="zoneId" className="field" value={zoneId} onChange={(e) => setZoneId(e.target.value)} required>
                    <option value="">Choose your area…</option>
                    {zones.map((z) => <option key={z.id} value={z.id}>{z.name}: {z.fee ? naira(z.fee) : "Free"} · {z.eta}</option>)}
                  </select>
                  {zone && <p className="field-hint">Covers {zone.areas.join(", ")}.</p>}
                </div>
                <div className="sm:col-span-2">
                  <label className="field-label" htmlFor="line1">Street address</label>
                  <input id="line1" name="line1" className="field" autoComplete="street-address" placeholder="House number, street, estate" defaultValue={defaults.line1} />
                </div>
                <div>
                  <label className="field-label" htmlFor="area">Area / landmark</label>
                  <input id="area" name="area" className="field" placeholder="For example, your estate or nearest landmark" defaultValue={defaults.area} />
                </div>
                <div>
                  <label className="field-label" htmlFor="city">City</label>
                  <input id="city" name="city" className="field" defaultValue={defaults.city ?? "Abuja"} />
                </div>
              </div>
            )}
          </section>
        )}

        <details className="group">
          <summary className="flex cursor-pointer list-none items-center justify-between border-b border-ink/10 pb-4 [&::-webkit-details-marker]:hidden">
            <span className="flex items-baseline gap-4 font-display text-[1.7rem] text-ink"><span className="text-lg italic text-clay">{cart.hasPhysical ? 3 : 2}</span>Gift note &amp; notes <span className="font-sans text-sm text-stone">optional</span></span>
            <ChevronDown className="h-4 w-4 text-stone transition group-open:rotate-180" aria-hidden />
          </summary>
          <label className="field-label mt-6 inline-flex items-center gap-2" htmlFor="giftMessage"><Gift className="h-3.5 w-3.5" aria-hidden />Gift note</label>
          <textarea id="giftMessage" name="giftMessage" rows={3} maxLength={500} className="field" placeholder={hasGift ? "Gift card messages were added with each card. Anything else?" : "We'll handwrite it on a card and leave prices out."} />
          <label className="field-label mt-4" htmlFor="notes">Delivery notes</label>
          <input id="notes" name="notes" className="field" maxLength={1000} placeholder="Gate code, best time to call…" />
        </details>

        <section className="space-y-3 text-sm">
          <label className="flex items-start gap-3"><input type="checkbox" name="marketingConsent" className="mt-1 h-4 w-4 accent-[#9a5a34]" />Send me offers and skincare tips by email and WhatsApp. Unsubscribe anytime.</label>
          <label className="flex items-start gap-3"><input type="checkbox" name="acceptTerms" className="mt-1 h-4 w-4 accent-[#9a5a34]" required />
            <span>I agree to the <a href="/policies/terms" className="link" target="_blank">terms</a> and <a href="/policies/refund-policy" className="link" target="_blank">refund policy</a>.</span></label>
          {err("acceptTerms") && <p className="field-error">{err("acceptTerms")}</p>}
        </section>
      </div>

      <aside className="lg:sticky lg:top-[calc(var(--header-h)+1.5rem)] lg:self-start">
        <div className="space-y-6 bg-paper p-7 ring-1 ring-ink/[0.07] sm:p-8">
          <h2 className="hidden font-display text-[1.7rem] text-ink lg:block">Order summary</h2>
          <div className="hidden lg:block">{lines}</div>
          <dl className="space-y-3 border-ink/10 pt-1 text-sm lg:border-t lg:pt-5">
            <div className="flex justify-between"><dt className="text-stone">Subtotal</dt><dd>{naira(summary.subtotal)}</dd></div>
            {summary.discount > 0 && <div className="flex justify-between text-success"><dt>Discount{cart.promoCode ? ` (${cart.promoCode})` : ""}</dt><dd>−{naira(summary.discount)}</dd></div>}
            {cart.hasPhysical && <div className="flex justify-between"><dt className="text-stone">Delivery</dt><dd>{fulfilment === "PICKUP" ? "Free pickup" : zoneId ? (summary.deliveryFee ? naira(summary.deliveryFee) : "Free") : "Choose an area"}</dd></div>}
            <div className="flex items-baseline justify-between border-t border-ink/10 pt-4"><dt className="text-base">Total</dt><dd className="font-display text-3xl tabular-nums">{naira(summary.total)}</dd></div>
          </dl>
          {state?.error && <p className="border-l-2 border-danger bg-danger/5 p-3 text-sm text-danger" role="alert">{state.error}</p>}
          <button className="btn-primary w-full py-4" disabled={pending || (fulfilment === "DELIVERY" && !zoneId)}>
            {pending ? <Loader2 className="h-4 w-4 animate-spin" /> : <Lock className="h-4 w-4" />}Pay {naira(summary.total)}
          </button>
          <p className="text-center text-xs text-stone">You’ll be taken to Paystack to pay by card, bank transfer or USSD. Items are reserved for 30 minutes.</p>
        </div>
      </aside>
    </form>
  );
}
