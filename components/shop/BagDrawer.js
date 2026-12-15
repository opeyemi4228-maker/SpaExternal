"use client";

import Link from "next/link";
import Image from "next/image";
import { usePathname } from "next/navigation";
import { useCallback, useEffect, useRef, useState } from "react";
import { X, Check, Truck, ShoppingBag } from "lucide-react";
import { getBagSummary } from "@/app/actions/cart";
import { naira } from "@/lib/money";

/**
 * Slides in whenever something is added to the bag: confirms the add, shows
 * the bag total, how close the guest is to free delivery, and a direct route
 * to checkout. Never shown on the bag or checkout pages themselves.
 */
export default function BagDrawer() {
  const pathname = usePathname();
  const [open, setOpen] = useState(false);
  const [bag, setBag] = useState(null);
  const [addedId, setAddedId] = useState(null);
  const closeRef = useRef(null);
  const lastFocus = useRef(null);

  const close = useCallback(() => {
    setOpen(false);
    lastFocus.current?.focus?.();
  }, []);

  useEffect(() => {
    const onAdded = async (e) => {
      if (/^\/(cart|checkout|pay)/.test(window.location.pathname)) return;
      lastFocus.current = document.activeElement;
      setAddedId(e.detail?.productId ?? null);
      try {
        setBag(await getBagSummary());
        setOpen(true);
      } catch {}
    };
    window.addEventListener("cart:added", onAdded);
    return () => window.removeEventListener("cart:added", onAdded);
  }, []);

  useEffect(() => {
    if (!open) return;
    closeRef.current?.focus();
    const onKey = (e) => e.key === "Escape" && close();
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [open, close]);

  // Close on navigation.
  const [lastPath, setLastPath] = useState(pathname);
  if (pathname !== lastPath) {
    setLastPath(pathname);
    if (open) setOpen(false);
  }

  const free = bag?.freeDeliveryOver;
  const showFree = bag?.hasPhysical && free > 0;
  const left = showFree ? Math.max(0, free - bag.productsSubtotal) : 0;
  const pct = showFree ? Math.min(100, Math.round((bag.productsSubtotal / free) * 100)) : 0;
  const added = bag?.items.find((i) => addedId && i.productId === addedId) ?? bag?.items.at(-1);

  return (
    <div className={`fixed inset-0 z-[70] ${open ? "" : "pointer-events-none"}`} aria-hidden={!open} inert={!open}>
      <div onClick={close} className={`absolute inset-0 bg-ink/40 transition-opacity duration-500 ${open ? "opacity-100" : "opacity-0"}`} />
      <aside
        role="dialog"
        aria-modal="true"
        aria-label="Added to your bag"
        className={`absolute inset-y-0 right-0 flex w-full max-w-[26rem] flex-col bg-cream shadow-lift transition-transform duration-300 ease-[cubic-bezier(.22,1,.36,1)] ${open ? "translate-x-0" : "translate-x-full"}`}
      >
        <div className="flex items-center justify-between border-b border-ink/10 px-6 py-5">
          <p className="inline-flex items-center gap-2.5 text-[0.72rem] font-medium uppercase tracking-[0.2em] text-ink">
            <span className="grid h-5 w-5 place-items-center rounded-full bg-success text-white"><Check className="h-3 w-3" aria-hidden /></span>
            Added to your bag
          </p>
          <button ref={closeRef} type="button" onClick={close} className="-mr-2 p-2 text-stone hover:text-ink" aria-label="Close"><X className="h-5 w-5" strokeWidth={1.4} /></button>
        </div>

        {bag && (
          <>
            <div className="flex-1 overflow-y-auto px-6 py-6">
              {added && (
                <div className="flex gap-4">
                  <div className="relative h-24 w-20 shrink-0 overflow-hidden bg-linen">
                    {added.image ? <Image src={added.image} alt="" fill sizes="80px" className="object-cover" /> : <ShoppingBag className="m-auto h-6 w-6 text-stone" />}
                  </div>
                  <div className="min-w-0 flex-1">
                    <p className="font-display text-xl leading-tight text-ink">{added.name}</p>
                    {added.subtitle && <p className="mt-1 text-xs text-stone">{added.subtitle}</p>}
                    <p className="mt-2 text-sm tabular-nums">Qty {added.quantity} · {naira(added.total)}</p>
                  </div>
                </div>
              )}

              {showFree && (
                <div className="mt-8 border-t border-ink/10 pt-6">
                  <p className="flex items-start gap-2.5 text-sm text-ink">
                    <Truck className="h-4 w-4 text-clay" strokeWidth={1.4} aria-hidden />
                    <span>{left > 0 ? <>You’re <strong className="font-medium">{naira(left)}</strong> away from free Abuja delivery</> : <>You’ve unlocked <strong className="font-medium">free Abuja delivery</strong></>}</span>
                  </p>
                  <div className="mt-3 h-1 bg-ink/10" role="progressbar" aria-valuenow={pct} aria-valuemin={0} aria-valuemax={100} aria-label="Progress to free delivery">
                    <div className="h-full bg-clay transition-[width] duration-700" style={{ width: `${pct}%` }} />
                  </div>
                  {left > 0 && <Link href="/shop?recommended=1" className="link-line mt-4 text-ink">Add a therapist pick</Link>}
                </div>
              )}

              {bag.items.length > 1 && (
                <div className="mt-8 border-t border-ink/10 pt-6">
                  <p className="eyebrow-plain">Also in your bag</p>
                  <ul className="mt-4 space-y-3 text-sm">
                    {bag.items.filter((i) => i !== added).map((i) => (
                      <li key={i.id} className="flex justify-between gap-4"><span className="truncate">{i.quantity > 1 && `${i.quantity} × `}{i.name}</span><span className="shrink-0 tabular-nums text-stone">{naira(i.total)}</span></li>
                    ))}
                  </ul>
                </div>
              )}
            </div>

            <div className="border-t border-ink/10 bg-paper px-6 pb-[max(1.5rem,env(safe-area-inset-bottom))] pt-5">
              <p className="flex items-baseline justify-between text-sm">
                <span className="text-stone">Bag subtotal · {bag.count} item{bag.count === 1 ? "" : "s"}</span>
                <span className="font-display text-2xl tabular-nums text-ink">{naira(bag.subtotal)}</span>
              </p>
              <Link href="/checkout" className="btn-primary mt-5 w-full py-4">Checkout securely</Link>
              <div className="mt-3 grid grid-cols-2 gap-3">
                <Link href="/cart" className="btn-outline btn-sm">View bag</Link>
                <button type="button" onClick={close} className="btn-outline btn-sm">Keep shopping</button>
              </div>
              <p className="mt-4 text-center text-[11px] text-stone">Secure payment by Paystack · 14 day returns</p>
            </div>
          </>
        )}
      </aside>
    </div>
  );
}
