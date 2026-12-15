"use client";

import { useState, useTransition } from "react";
import { Check, Loader2, ShoppingBag } from "lucide-react";
import { addProductToCart } from "@/app/actions/cart";

export default function AddToCartButton({ productId, quantity = 1, className = "btn-primary w-full", label = "Add to bag", compact = false }) {
  const [pending, start] = useTransition();
  const [state, setState] = useState(null);

  function add() {
    start(async () => {
      const res = await addProductToCart(productId, quantity);
      setState(res);
      if (res.ok) {
        window.dispatchEvent(new CustomEvent("cart:added", { detail: { ...res, productId } }));
        setTimeout(() => setState(null), 2200);
      }
    });
  }

  return (
    <div className="w-full">
      <button type="button" onClick={add} disabled={pending} className={className} aria-live="polite">
        {pending ? <Loader2 className="h-4 w-4 animate-spin" aria-hidden /> : state?.ok ? <Check className="h-4 w-4" aria-hidden /> : <ShoppingBag className="h-4 w-4" aria-hidden />}
        {compact ? <span className="sr-only">{label}</span> : state?.ok ? "Added" : label}
      </button>
      {state && !state.ok && <p className="field-error" role="alert">{state.error}</p>}
    </div>
  );
}
