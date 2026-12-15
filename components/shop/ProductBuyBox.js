"use client";

import { useEffect, useRef, useState, useTransition } from "react";
import Image from "next/image";
import { Minus, Plus, Bell, Check, Loader2 } from "lucide-react";
import AddToCartButton from "@/components/cards/AddToCartButton";
import { notifyWhenInStock } from "@/app/actions/cart";
import { naira } from "@/lib/money";

export default function ProductBuyBox({ productId, inStock, onHand, name, price, image }) {
  const [qty, setQty] = useState(1);
  const [contact, setContact] = useState("");
  const [res, setRes] = useState(null);
  const [pending, start] = useTransition();
  const [showBar, setShowBar] = useState(false);
  const boxRef = useRef(null);

  // Mobile: once the main button scrolls away, keep "Add to bag" within thumb's reach.
  useEffect(() => {
    const el = boxRef.current;
    if (!el) return;
    const io = new IntersectionObserver(([e]) => setShowBar(!e.isIntersecting && e.boundingClientRect.top < 0), { threshold: 0 });
    io.observe(el);
    return () => io.disconnect();
  }, []);

  if (!inStock) {
    return (
      <div className="mt-8 border border-ink/10 bg-paper p-6">
        <p className="font-display text-2xl text-ink">Sold out, back soon</p>
        <p className="mt-2 text-sm text-stone">Leave your email or WhatsApp number and we’ll tell you the moment it’s back.</p>
        {res?.ok ? (
          <p className="mt-4 inline-flex items-center gap-2 text-sm font-medium text-success"><Check className="h-4 w-4" />We’ll let you know.</p>
        ) : (
          <form onSubmit={(e) => { e.preventDefault(); start(async () => setRes(await notifyWhenInStock(productId, contact))); }} className="mt-4 flex flex-col gap-2 sm:flex-row">
            <label htmlFor="notify" className="sr-only">Email or phone</label>
            <input id="notify" value={contact} onChange={(e) => setContact(e.target.value)} placeholder="Email or WhatsApp number" className="field py-3" required />
            <button className="btn-primary shrink-0" disabled={pending}>{pending ? <Loader2 className="h-4 w-4 animate-spin" /> : <Bell className="h-4 w-4" />}Notify me</button>
          </form>
        )}
        {res?.error && <p className="field-error">{res.error}</p>}
      </div>
    );
  }

  const low = onHand <= 5;
  return (
    <>
      <div ref={boxRef} className="mt-7">
        {low && (
          <p className="mb-4 inline-flex items-center gap-2 text-sm text-clay">
            <span className="h-1.5 w-1.5 animate-pulse rounded-full bg-clay" aria-hidden />Only {onHand} left, order soon
          </p>
        )}
        <div className="flex items-stretch gap-3">
          <div className="flex items-center border border-ink/20 bg-paper">
            <button type="button" onClick={() => setQty((q) => Math.max(1, q - 1))} disabled={qty <= 1} className="grid h-full w-11 place-items-center text-ink disabled:opacity-30" aria-label="Decrease quantity"><Minus className="h-3.5 w-3.5" /></button>
            <span className="w-7 text-center text-[15px] font-medium tabular-nums" aria-live="polite" aria-label={`Quantity ${qty}`}>{qty}</span>
            <button type="button" onClick={() => setQty((q) => Math.min(onHand, q + 1))} disabled={qty >= onHand} className="grid h-full w-11 place-items-center text-ink disabled:opacity-30" aria-label="Increase quantity"><Plus className="h-3.5 w-3.5" /></button>
          </div>
          <div className="flex-1">
            <AddToCartButton productId={productId} quantity={qty} label={`Add to bag · ${naira(price * qty)}`} className="btn-primary w-full py-[1.05rem]" />
          </div>
        </div>
      </div>

      <div className={`fixed inset-x-0 bottom-0 z-40 border-t border-ink/10 bg-cream/95 px-4 pb-[max(0.75rem,env(safe-area-inset-bottom))] pt-3 backdrop-blur-lg transition-transform duration-300 sm:hidden ${showBar ? "translate-y-0" : "translate-y-full"}`} aria-hidden={!showBar} inert={!showBar}>
        <div className="flex items-center gap-3">
          {image && <span className="relative h-11 w-11 shrink-0 overflow-hidden bg-linen"><Image src={image} alt="" fill sizes="44px" className="object-cover" /></span>}
          <span className="min-w-0 flex-1">
            <span className="block truncate font-display text-lg leading-tight text-ink">{name}</span>
            <span className="text-xs tabular-nums text-stone">{naira(price)}</span>
          </span>
          <div className="w-[9.5rem] shrink-0"><AddToCartButton productId={productId} quantity={qty} className="btn-primary btn-sm w-full py-3" /></div>
        </div>
      </div>
    </>
  );
}
