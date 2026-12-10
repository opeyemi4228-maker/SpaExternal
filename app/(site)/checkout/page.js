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
    <div className="container-page py-12">
      <Link href="/cart" className="link text-sm">← Back to bag</Link>
      <h1 className="mt-3 display-lg text-forest">Checkout</h1>
      {!client && <p className="mt-2 text-stone">Have an account? <Link href="/login?next=/checkout" className="link">Sign in</Link> for member pricing and faster checkout.</p>}
      <div className="mt-10">
        <CheckoutForm cart={plain} zones={zones.map(({ id, name, fee, eta, areas }) => ({ id, name, fee, eta, areas }))} branch={{ name: branch.name }}
          defaults={{ name: client ? `${client.firstName} ${client.lastName}`.trim() : "", email: client?.email ?? "", phone: client?.phone ?? "", line1: address?.line1 ?? "", area: address?.area ?? "", city: address?.city ?? "Lagos" }} />
      </div>
    </div>
  );
}
