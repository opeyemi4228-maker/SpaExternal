import Link from "next/link";
import { ShoppingBag, Truck, Lock, RotateCcw, ArrowRight, ArrowLeft } from "lucide-react";
import { getCart } from "@/lib/cart";
import { getFeaturedProducts, getProducts } from "@/lib/catalog";
import { ProductCard } from "@/components/cards";
import CartLine from "@/components/shop/CartLine";
import PromoForm from "@/components/shop/PromoForm";
import { naira } from "@/lib/money";

export const dynamic = "force-dynamic";
export const metadata = { title: "Your bag", robots: { index: false } };

function Steps({ at }) {
  const steps = ["Bag", "Details", "Payment"];
  return (
    <ol className="flex items-center gap-3 text-[0.66rem] uppercase tracking-[0.2em]" aria-label="Checkout steps">
      {steps.map((s, i) => (
        <li key={s} className="flex items-center gap-3">
          {i > 0 && <span className="h-px w-6 bg-ink/20 sm:w-10" aria-hidden />}
          <span className={i === at ? "text-ink" : "text-stone/60"} aria-current={i === at ? "step" : undefined}>
            <span className="font-display text-sm normal-case italic tracking-normal">{i + 1}</span> {s}
          </span>
        </li>
      ))}
    </ol>
  );
}

export default async function CartPage() {
  const cart = await getCart();

  if (!cart.items.length) {
    const featured = await getFeaturedProducts(4);
    return (
      <div className="container-page py-16 sm:py-24">
        <div className="mx-auto max-w-xl text-center">
          <span className="mx-auto grid h-16 w-16 place-items-center rounded-full border border-ink/15 text-clay"><ShoppingBag className="h-6 w-6" strokeWidth={1.3} aria-hidden /></span>
          <h1 className="display-md mt-8 text-ink">Your bag is <em>empty</em></h1>
          <p className="mt-4 text-stone">Skincare, candles, gift cards and treatment packages all live here.</p>
          <div className="mt-9 flex flex-wrap justify-center gap-3">
            <Link href="/shop" className="btn-primary px-8 py-4">Shop products</Link>
            <Link href="/gift-cards" className="btn-outline px-7 py-4">Send a gift card</Link>
          </div>
        </div>
        {featured.length > 0 && (
          <section className="mt-24 border-t border-ink/10 pt-16">
            <p className="eyebrow">Bestsellers</p>
            <h2 className="display-md mt-5 text-ink">Loved by our <em>guests</em></h2>
            <div className="mt-12 grid grid-cols-2 gap-x-4 gap-y-12 sm:gap-x-6 lg:grid-cols-4">{featured.map((p) => <ProductCard key={p.id} product={p} />)}</div>
          </section>
        )}
      </div>
    );
  }

  const toFree = cart.hasPhysical ? Math.max(0, cart.freeDeliveryOver - cart.productsSubtotal) : 0;
  const pct = cart.hasPhysical ? Math.min(100, Math.round((cart.productsSubtotal / cart.freeDeliveryOver) * 100)) : 0;
  const blocked = cart.items.some((i) => !i.available);
  const inBag = new Set(cart.items.map((i) => i.productId).filter(Boolean));
  const picks = (await getProducts({ recommended: true })).filter((p) => !inBag.has(p.id) && p.inStock).slice(0, 4);

  return (
    <>
      <div data-checkout className="container-page pb-28 pt-10 sm:pt-14 lg:pb-24">
        <div className="flex flex-wrap items-end justify-between gap-6 border-b border-ink/10 pb-8">
          <h1 className="display-md text-ink">Your bag <span className="font-sans text-base text-stone">({cart.count})</span></h1>
          <Steps at={0} />
        </div>

        <div className="mt-10 grid gap-12 lg:grid-cols-[1fr_400px] lg:gap-16">
          <div className="min-w-0">
            {cart.hasPhysical && (
              <div className="border border-ink/10 bg-paper p-5">
                <p className="flex items-start gap-3 text-sm text-ink">
                  <Truck className="mt-0.5 h-4 w-4 shrink-0 text-clay" strokeWidth={1.4} aria-hidden />
                  <span>{toFree > 0 ? <>Add <strong className="font-medium">{naira(toFree)}</strong> more for <strong className="font-medium">free Abuja delivery</strong>.</> : <>You’ve unlocked <strong className="font-medium">free Abuja delivery</strong>.</>}</span>
                </p>
                <div className="mt-3 h-1 bg-ink/10" role="progressbar" aria-valuenow={pct} aria-valuemin={0} aria-valuemax={100} aria-label="Progress to free delivery">
                  <div className="h-full bg-clay transition-[width] duration-700" style={{ width: `${pct}%` }} />
                </div>
              </div>
            )}
            <ul className="divide-y divide-ink/10 border-b border-ink/10">{cart.items.map((it) => <CartLine key={it.id} item={it} />)}</ul>
            <Link href="/shop" className="link-line mt-8 text-ink"><ArrowLeft className="h-3.5 w-3.5" aria-hidden />Continue shopping</Link>
          </div>

          <aside className="lg:sticky lg:top-[calc(var(--header-h)+1.5rem)] lg:self-start">
            <div className="bg-paper p-7 ring-1 ring-ink/[0.07] sm:p-8">
              <h2 className="font-display text-[1.7rem] text-ink">Order summary</h2>
              <div className="mt-6"><PromoForm current={cart.promoCode} /></div>
              <dl className="mt-6 space-y-3 border-t border-ink/10 pt-5 text-sm">
                <div className="flex justify-between"><dt className="text-stone">Subtotal</dt><dd className="tabular-nums">{naira(cart.subtotal)}</dd></div>
                {cart.discount > 0 && <div className="flex justify-between text-success"><dt>Discount{cart.promoCode ? ` (${cart.promoCode})` : ""}</dt><dd className="tabular-nums">−{naira(cart.discount)}</dd></div>}
                {cart.hasPhysical && <div className="flex justify-between"><dt className="text-stone">Delivery</dt><dd className="text-stone">{toFree === 0 ? "Free" : "From checkout · or free pickup"}</dd></div>}
                <div className="flex items-baseline justify-between border-t border-ink/10 pt-4"><dt className="text-base text-ink">Total</dt><dd className="font-display text-3xl tabular-nums text-ink">{naira(cart.total)}</dd></div>
              </dl>
              {blocked ? (
                <p className="field-error mt-6">Please adjust items that are low in stock.</p>
              ) : (
                <Link href="/checkout" className="btn-primary mt-7 w-full py-4">Checkout securely <ArrowRight className="h-4 w-4" aria-hidden /></Link>
              )}
              <ul className="mt-6 space-y-2.5 text-[13px] text-stone">
                <li className="flex items-center gap-2.5"><Lock className="h-3.5 w-3.5 text-clay" strokeWidth={1.5} aria-hidden />Secure payment by Paystack: card, transfer or USSD</li>
                <li className="flex items-center gap-2.5"><RotateCcw className="h-3.5 w-3.5 text-clay" strokeWidth={1.5} aria-hidden />14 day returns on unopened products</li>
              </ul>
            </div>
          </aside>
        </div>

        {picks.length > 0 && (
          <section className="mt-24 border-t border-ink/10 pt-16">
            <p className="eyebrow">Therapist picks</p>
            <h2 className="display-md mt-5 text-ink">Complete your <em>routine</em></h2>
            <div className="mt-12 grid grid-cols-2 gap-x-4 gap-y-12 sm:gap-x-6 lg:grid-cols-4">{picks.map((p) => <ProductCard key={p.id} product={p} />)}</div>
          </section>
        )}
      </div>

      {/* Mobile: total and checkout always within reach. */}
      {!blocked && (
        <div className="fixed inset-x-0 bottom-0 z-40 flex items-center gap-4 border-t border-ink/10 bg-cream/95 px-4 pb-[max(0.75rem,env(safe-area-inset-bottom))] pt-3 backdrop-blur-lg lg:hidden">
          <span className="min-w-0 flex-1">
            <span className="block text-[0.62rem] uppercase tracking-[0.2em] text-stone">Total</span>
            <span className="font-display text-2xl tabular-nums text-ink">{naira(cart.total)}</span>
          </span>
          <Link href="/checkout" className="btn-primary px-6 py-3.5">Checkout <ArrowRight className="h-4 w-4" aria-hidden /></Link>
        </div>
      )}
    </>
  );
}
