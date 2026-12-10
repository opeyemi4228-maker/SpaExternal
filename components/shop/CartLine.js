"use client";

import Image from "next/image";
import Link from "next/link";
import { useTransition, useState } from "react";
import { Minus, Plus, Trash2, Gift, Sparkles, Loader2 } from "lucide-react";
import { updateCartItem, removeCartItem } from "@/app/actions/cart";

const naira = (n) => `₦${Math.round(n).toLocaleString("en-NG")}`;

export default function CartLine({ item }) {
  const [pending, start] = useTransition();
  const [error, setError] = useState(null);
  const change = (q) => start(async () => { const r = await updateCartItem(item.id, q); setError(r.ok ? null : r.error); });
  return (
    <li className={`flex gap-4 py-6 ${pending ? "opacity-60" : ""}`}>
      <div className="relative h-28 w-24 shrink-0 overflow-hidden rounded-xl bg-linen">
        {item.image ? <Image src={item.image} alt="" fill sizes="96px" className="object-cover" /> : (
          <span className="grid h-full w-full place-items-center bg-forest text-cream">{item.kind === "GIFT_CARD" ? <Gift className="h-8 w-8" /> : <Sparkles className="h-8 w-8" />}</span>
        )}
      </div>
      <div className="flex min-w-0 flex-1 flex-col">
        <div className="flex justify-between gap-4">
          <div className="min-w-0">
            <Link href={item.href} className="font-semibold hover:underline">{item.name}</Link>
            {item.subtitle && <p className="text-sm text-stone">{item.subtitle}</p>}
            {item.listPrice > item.unitPrice && <p className="text-xs font-medium text-success">Member price</p>}
          </div>
          <p className="shrink-0 font-semibold">{naira(item.total)}</p>
        </div>
        <div className="mt-auto flex items-center justify-between pt-3">
          {item.kind !== "GIFT_CARD" ? (
            <div className="flex items-center rounded-full border border-ink/15">
              <button type="button" onClick={() => change(item.quantity - 1)} className="p-2" aria-label="Decrease quantity"><Minus className="h-3.5 w-3.5" /></button>
              <span className="w-7 text-center text-sm font-semibold">{item.quantity}</span>
              <button type="button" onClick={() => change(item.quantity + 1)} className="p-2" aria-label="Increase quantity"><Plus className="h-3.5 w-3.5" /></button>
            </div>
          ) : <span />}
          <button type="button" onClick={() => start(async () => { await removeCartItem(item.id); })} className="inline-flex items-center gap-1 text-sm text-stone hover:text-danger">
            {pending ? <Loader2 className="h-4 w-4 animate-spin" /> : <Trash2 className="h-4 w-4" />}Remove
          </button>
        </div>
        {!item.available && <p className="field-error">Only {item.onHand} available — please reduce the quantity.</p>}
        {error && <p className="field-error">{error}</p>}
      </div>
    </li>
  );
}
