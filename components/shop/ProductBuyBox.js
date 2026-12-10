"use client";

import { useState, useTransition } from "react";
import Link from "next/link";
import { Minus, Plus, Bell, Check, Loader2 } from "lucide-react";
import AddToCartButton from "@/components/cards/AddToCartButton";
import { notifyWhenInStock } from "@/app/actions/cart";

export default function ProductBuyBox({ productId, inStock, onHand }) {
  const [qty, setQty] = useState(1);
  const [contact, setContact] = useState("");
  const [res, setRes] = useState(null);
  const [pending, start] = useTransition();
  const [added, setAdded] = useState(false);

  if (!inStock) {
    return (
      <div className="mt-8 rounded-2xl border border-ink/10 bg-paper p-5">
        <p className="font-semibold">Sold out — back soon</p>
        <p className="mt-1 text-sm text-stone">Leave your email or WhatsApp number and we’ll tell you the moment it’s back.</p>
        {res?.ok ? (
          <p className="mt-3 inline-flex items-center gap-2 text-sm font-medium text-success"><Check className="h-4 w-4" />We’ll let you know.</p>
        ) : (
          <form onSubmit={(e) => { e.preventDefault(); start(async () => setRes(await notifyWhenInStock(productId, contact))); }} className="mt-3 flex gap-2">
            <label htmlFor="notify" className="sr-only">Email or phone</label>
            <input id="notify" value={contact} onChange={(e) => setContact(e.target.value)} placeholder="Email or WhatsApp number" className="field py-2.5" required />
            <button className="btn-primary shrink-0" disabled={pending}>{pending ? <Loader2 className="h-4 w-4 animate-spin" /> : <Bell className="h-4 w-4" />}Notify me</button>
          </form>
        )}
        {res?.error && <p className="field-error">{res.error}</p>}
      </div>
    );
  }

  return (
    <div className="mt-8" onClickCapture={() => setTimeout(() => setAdded(true), 600)}>
      <div className="flex items-center gap-3">
        <div className="flex items-center rounded-full border border-ink/15 bg-paper">
          <button type="button" onClick={() => setQty((q) => Math.max(1, q - 1))} className="p-3" aria-label="Decrease quantity"><Minus className="h-4 w-4" /></button>
          <span className="w-8 text-center font-semibold" aria-live="polite" aria-label={`Quantity ${qty}`}>{qty}</span>
          <button type="button" onClick={() => setQty((q) => Math.min(onHand, q + 1))} className="p-3" aria-label="Increase quantity"><Plus className="h-4 w-4" /></button>
        </div>
        <div className="flex-1"><AddToCartButton productId={productId} quantity={qty} className="btn-primary w-full py-3.5" /></div>
      </div>
      {onHand <= 5 && <p className="mt-2 text-sm font-medium text-clay">Only {onHand} left in stock</p>}
      {added && <Link href="/cart" className="link mt-3 inline-block text-sm">View bag & checkout →</Link>}
    </div>
  );
}
