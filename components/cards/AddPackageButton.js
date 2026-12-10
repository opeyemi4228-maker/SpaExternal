"use client";

import { useState, useTransition } from "react";
import Link from "next/link";
import { Check, Loader2, ShoppingBag } from "lucide-react";
import { addPackageToCart } from "@/app/actions/cart";

export default function AddPackageButton({ id, label = "Add to bag" }) {
  const [pending, start] = useTransition();
  const [done, setDone] = useState(false);
  if (done) return <Link href="/cart" className="btn-outline"><Check className="h-4 w-4" />Added — view bag</Link>;
  return (
    <button type="button" className="btn-primary" disabled={pending}
      onClick={() => start(async () => { const r = await addPackageToCart(id); if (r.ok) { setDone(true); window.dispatchEvent(new CustomEvent("cart:added")); } })}>
      {pending ? <Loader2 className="h-4 w-4 animate-spin" /> : <ShoppingBag className="h-4 w-4" />}{label}
    </button>
  );
}
