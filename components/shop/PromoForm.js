"use client";

import { useState, useTransition } from "react";
import { Loader2 } from "lucide-react";
import { applyPromoCode } from "@/app/actions/cart";

export default function PromoForm({ current }) {
  const [code, setCode] = useState(current ?? "");
  const [error, setError] = useState(null);
  const [pending, start] = useTransition();
  return (
    <form onSubmit={(e) => { e.preventDefault(); start(async () => { const r = await applyPromoCode(code); setError(r.ok ? null : r.error); }); }}>
      <label htmlFor="promo" className="field-label text-xs">Promo code</label>
      <div className="flex gap-2">
        <input id="promo" value={code} onChange={(e) => setCode(e.target.value)} className="field py-2 uppercase" placeholder="For example GLOW5K" />
        {current ? (
          <button type="button" onClick={() => start(async () => { await applyPromoCode(""); setCode(""); })} className="btn-outline btn-sm shrink-0">Remove</button>
        ) : (
          <button className="btn-outline btn-sm shrink-0" disabled={!code.trim() || pending}>{pending ? <Loader2 className="h-4 w-4 animate-spin" /> : "Apply"}</button>
        )}
      </div>
      {error && <p className="field-error">{error}</p>}
      {current && !error && <p className="mt-1.5 text-xs font-medium text-success">{current} applied</p>}
    </form>
  );
}
