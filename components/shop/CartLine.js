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
    <li className={`flex gap-5 py-7 transition-opacity ${pending ? "opacity-50" : ""}`}>
      <div className="relative h-32 w-24 shrink-0 overflow-hidden bg-linen sm:h-36 sm:w-28">
        {item.image ? <Image src={item.image} alt="" fill sizes="96px" className="object-cover" /> : (
          <span className="grid h-full w-full place-items-center bg-forest text-cream">{item.kind === "GIFT_CARD" ? <Gift className="h-8 w-8" /> : <Sparkles className="h-8 w-8" />}</span>
        )}
      </div>
      <div className="flex min-w-0 flex-1 flex-col">
        <div className="flex justify-between gap-4">
          <div className="min-w-0">
            <Link href={item.href} className="font-display text-[1.35rem] leading-tight text-ink hover:text-clay">{item.name}</Link>
            {item.subtitle && <p className="mt-1 text-[13px] text-stone">{item.subtitle}</p>}
            {item.listPrice > item.unitPrice && <p className="text-xs font-medium text-success">Member price</p>}
          </div>
          <p className="shrink-0 text-[15px] font-medium tabular-nums">{naira(item.total)}</p>
        </div>
        <div className="mt-auto flex items-center justify-between pt-3">
          {item.kind !== "GIFT_CARD" ? (
            <div className="flex items-center border border-ink/20">
              <button type="button" onClick={() => change(item.quantity - 1)} className="p-2.5" aria-label="Decrease quantity"><Minus className="h-3.5 w-3.5" /></button>
              <span className="w-7 text-center text-sm font-medium tabular-nums">{item.quantity}</span>
              <button type="button" onClick={() => change(item.quantity + 1)} className="p-2.5" aria-label="Increase quantity"><Plus className="h-3.5 w-3.5" /></button>
            </div>
          ) : <span />}
          <button type="button" onClick={() => start(async () => { await removeCartItem(item.id); })} className="inline-flex items-center gap-1.5 text-[0.68rem] uppercase tracking-[0.18em] text-stone hover:text-danger">
            {pending ? <Loader2 className="h-3.5 w-3.5 animate-spin" /> : <Trash2 className="h-3.5 w-3.5" strokeWidth={1.5} />}Remove
          </button>
        </div>
        {!item.available && <p className="field-error">Only {item.onHand} available. Please reduce the quantity.</p>}
        {error && <p className="field-error">{error}</p>}
      </div>
    </li>
  );
}
