import Link from "next/link";
import { ShoppingBag, Truck } from "lucide-react";
import { getCart } from "@/lib/cart";
import { getFeaturedProducts } from "@/lib/catalog";
import { EmptyState } from "@/components/ui";
import { ProductCard } from "@/components/cards";
import CartLine from "@/components/shop/CartLine";
import PromoForm from "@/components/shop/PromoForm";
import { naira } from "@/lib/money";

export const dynamic = "force-dynamic";
export const metadata = { title: "Your bag", robots: { index: false } };

export default async function CartPage() {
  const cart = await getCart();
  if (!cart.items.length) {
    const featured = await getFeaturedProducts(4);
    return (
      <div className="container-page py-14">
        <EmptyState icon={ShoppingBag} title="Your bag is empty" action={<div className="flex flex-wrap justify-center gap-3"><Link href="/shop" className="btn-primary">Shop products</Link><Link href="/gift-cards" className="btn-outline">Send a gift card</Link></div>}>
          Skincare, candles, gift cards and treatment packages all live here.
        </EmptyState>
        <h2 className="mt-16 text-3xl text-forest">Our bestsellers</h2>
        <div className="mt-8 grid grid-cols-2 gap-x-5 gap-y-10 lg:grid-cols-4">{featured.map((p) => <ProductCard key={p.id} product={p} />)}</div>
      </div>
    );
  }
  const toFree = cart.hasPhysical ? cart.freeDeliveryOver - cart.productsSubtotal : 0;
  const blocked = cart.items.some((i) => !i.available);
  return (
    <div className="container-page py-12">
      <h1 className="display-lg text-forest">Your bag</h1>
      <div className="mt-8 grid gap-12 lg:grid-cols-[1fr_380px]">
        <div>
          {cart.hasPhysical && (
            <div className="rounded-2xl bg-mist/60 p-4 text-sm text-forest">
              <p className="flex items-center gap-2"><Truck className="h-4 w-4" />{toFree > 0 ? <>Add {naira(toFree)} more for <strong>free Lagos delivery</strong>.</> : <strong>You’ve unlocked free delivery.</strong>}</p>
              <div className="mt-2 h-1.5 overflow-hidden rounded-full bg-paper"><div className="h-full rounded-full bg-forest" style={{ width: `${Math.min(100, (cart.productsSubtotal / cart.freeDeliveryOver) * 100)}%` }} /></div>
            </div>
          )}
          <ul className="divide-y divide-ink/10 border-b border-ink/10">{cart.items.map((it) => <CartLine key={it.id} item={it} />)}</ul>
          <Link href="/shop" className="link mt-6 inline-block text-sm">← Continue shopping</Link>
        </div>
        <aside className="lg:sticky lg:top-28 lg:self-start">
          <div className="card space-y-5 p-6">
            <h2 className="text-2xl text-forest">Summary</h2>
            <PromoForm current={cart.promoCode} />
            <dl className="space-y-2 border-t border-ink/10 pt-4 text-sm">
              <div className="flex justify-between"><dt className="text-stone">Subtotal</dt><dd>{naira(cart.subtotal)}</dd></div>
              {cart.discount > 0 && <div className="flex justify-between text-success"><dt>Discount</dt><dd>−{naira(cart.discount)}</dd></div>}
              {cart.hasPhysical && <div className="flex justify-between"><dt className="text-stone">Delivery</dt><dd className="text-stone">Calculated at checkout</dd></div>}
              <div className="flex justify-between border-t border-ink/10 pt-3 text-base font-semibold"><dt>Total</dt><dd>{naira(cart.total)}</dd></div>
            </dl>
            {blocked ? <p className="field-error">Please adjust items that are low in stock.</p> : <Link href="/checkout" className="btn-primary w-full py-3.5">Checkout</Link>}
            <p className="text-center text-xs text-stone">Secure payment by Paystack · card, transfer, USSD</p>
          </div>
        </aside>
      </div>
    </div>
  );
}
