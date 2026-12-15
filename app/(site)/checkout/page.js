import Link from "next/link";
import { redirect } from "next/navigation";
import { db } from "@/lib/db";
import { getCart } from "@/lib/cart";
import { getBranch } from "@/lib/settings";
import { getCurrentClient } from "@/lib/session";
import CheckoutForm from "@/components/checkout/CheckoutForm";

export const dynamic = "force-dynamic";
export const metadata = { title: "Checkout", robots: { index: false } };

export default async function CheckoutPage() {
  const cart = await getCart();
  if (!cart.items.length) redirect("/cart");
  if (cart.items.some((i) => !i.available)) redirect("/cart");
  const [zones, branch, client] = await Promise.all([
    db.deliveryZone.findMany({ where: { isActive: true }, orderBy: { sort: "asc" } }),
    getBranch(),
    getCurrentClient(),
  ]);
  const address = client ? await db.address.findFirst({ where: { clientId: client.id }, orderBy: { isDefault: "desc" } }).catch(() => null) : null;
  const plain = JSON.parse(JSON.stringify({ ...cart, promotion: null }));
  return (
    <div data-checkout className="container-page pb-24 pt-10 sm:pt-14">
      <div className="flex flex-wrap items-end justify-between gap-6 border-b border-ink/10 pb-8">
        <div>
          <Link href="/cart" className="link-line text-stone">← Back to bag</Link>
          <h1 className="display-md mt-5 text-ink">Checkout</h1>
        </div>
        <ol className="flex items-center gap-3 text-[0.66rem] uppercase tracking-[0.2em]" aria-label="Checkout steps">
          <li className="text-stone/70"><span className="font-display text-sm normal-case italic tracking-normal">✓</span> Bag</li>
          <li aria-hidden className="h-px w-6 bg-ink/20 sm:w-10" />
          <li className="text-ink" aria-current="step"><span className="font-display text-sm normal-case italic tracking-normal">2</span> Details</li>
          <li aria-hidden className="h-px w-6 bg-ink/20 sm:w-10" />
          <li className="text-stone/60"><span className="font-display text-sm normal-case italic tracking-normal">3</span> Payment</li>
        </ol>
      </div>
      {!client && <p className="mt-6 text-sm text-stone">Been here before? <Link href="/login?next=/checkout" className="link">Sign in</Link> for member prices and a faster checkout, or just continue as a guest.</p>}
      <div className="mt-10">
        <CheckoutForm cart={plain} zones={zones.map(({ id, name, fee, eta, areas }) => ({ id, name, fee, eta, areas }))} branch={{ name: branch.name }}
          defaults={{ name: client ? `${client.firstName} ${client.lastName}`.trim() : "", email: client?.email ?? "", phone: client?.phone ?? "", line1: address?.line1 ?? "", area: address?.area ?? "", city: address?.city ?? "Abuja" }} />
      </div>
    </div>
  );
}
