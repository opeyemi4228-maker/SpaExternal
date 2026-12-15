import Link from "next/link";
import Image from "next/image";
import { notFound } from "next/navigation";
import { Check, Package, Truck, Store, Gift, Clock, MessageCircle } from "lucide-react";
import { getOrderByToken, ORDER_STATUS_LABEL } from "@/lib/orders";
import { getSiteInfo } from "@/lib/site";
import { naira } from "@/lib/money";
import { fmtDateTime, fmtDate } from "@/lib/time";
import { Notice } from "@/components/ui";
import SettleCart from "@/components/checkout/SettleCart";

export const dynamic = "force-dynamic";
export const metadata = { title: "Your order", robots: { index: false } };

export default async function OrderPage({ params, searchParams }) {
  const { token } = await params;
  const { new: isNew } = await searchParams;
  const order = await getOrderByToken(token);
  if (!order) notFound();
  const site = await getSiteInfo();

  const steps = order.fulfilment === "PICKUP"
    ? [["PAID", "Paid", Check], ["PACKED", "Packed", Package], ["READY_FOR_PICKUP", "Ready for pickup", Store], ["DELIVERED", "Collected", Check]]
    : order.fulfilment === "DELIVERY"
      ? [["PAID", "Paid", Check], ["PACKED", "Packed", Package], ["DISPATCHED", "On its way", Truck], ["DELIVERED", "Delivered", Check]]
      : [["PAID", "Paid", Check], ["DELIVERED", "Sent", Gift]];
  const reached = new Set(order.statusHistory.map((e) => e.status));
  if (order.status !== "PENDING_PAYMENT") reached.add("PAID");
  reached.add(order.status);
  const when = (s) => order.statusHistory.find((e) => e.status === s)?.createdAt;
  const closed = ["CANCELLED", "REFUNDED"].includes(order.status);

  return (
    <div className="container-page max-w-4xl py-12">
      {order.status !== "PENDING_PAYMENT" && order.status !== "CANCELLED" && <SettleCart token={token} />}
      {isNew && order.status !== "PENDING_PAYMENT" && (
        <div className="mb-10 bg-forest p-10 text-cream sm:p-14">
          <p className="eyebrow text-sage">Thank you</p>
          <h1 className="display-lg mt-5">Your order is <em>confirmed.</em></h1>
          <p className="mt-3 text-cream/80">We’ve sent a confirmation to {order.email}. Keep this page. It updates as your order moves.</p>
        </div>
      )}
      {!isNew && <h1 className="display-lg text-forest">Order {order.ref}</h1>}
      {isNew && <p className="text-sm text-stone">Order <strong className="text-ink">{order.ref}</strong> · placed {fmtDateTime(order.createdAt)}</p>}

      {order.status === "PENDING_PAYMENT" && (
        <Notice tone="warn" className="mt-6">
          We haven’t received payment for this order yet. {order.payments[0]?.status === "FAILED" ? "Your last payment attempt didn't go through." : "If you've just paid, refresh in a moment."}
          {order.holdExpiresAt && <> Items are reserved until {fmtDateTime(order.holdExpiresAt)}.</>}
        </Notice>
      )}
      {closed && <Notice tone="danger" className="mt-6">This order was {ORDER_STATUS_LABEL[order.status].toLowerCase()}. {order.status === "REFUNDED" && "Refunds reach your account in 3 to 10 working days."}</Notice>}

      {!closed && order.status !== "PENDING_PAYMENT" && (
        <ol className="mt-10 grid gap-4" style={{ gridTemplateColumns: `repeat(${steps.length}, minmax(0, 1fr))` }}>
          {steps.map(([s, label, Icon]) => {
            const done = reached.has(s);
            return (
              <li key={s} className="relative text-center">
                <span className={`mx-auto grid h-11 w-11 place-items-center rounded-full ${done ? "bg-forest text-cream" : "bg-linen text-stone"}`}><Icon className="h-5 w-5" /></span>
                <p className={`mt-2 text-sm font-semibold ${done ? "text-forest" : "text-stone"}`}>{label}</p>
                {when(s) && <p className="text-xs text-stone">{fmtDate(when(s))}</p>}
              </li>
            );
          })}
        </ol>
      )}
      {order.trackingUrl && <a href={order.trackingUrl} target="_blank" rel="noopener noreferrer" className="btn-outline mt-6">Track with the rider <Truck className="h-4 w-4" /></a>}

      <div className="mt-12 grid gap-10 md:grid-cols-[1fr_300px]">
        <section>
          <h2 className="text-2xl text-forest">Items</h2>
          <ul className="mt-4 divide-y divide-ink/10">
            {order.items.map((it) => (
              <li key={it.id} className="flex items-center gap-4 py-4">
                <div className="relative h-16 w-14 shrink-0 overflow-hidden rounded-lg bg-linen">
                  {it.product?.images?.[0] ? <Image src={it.product.images[0]} alt="" fill sizes="56px" className="object-cover" /> : <span className="grid h-full place-items-center text-forest"><Gift className="h-5 w-5" /></span>}
                </div>
                <div className="flex-1"><p className="font-medium">{it.name}</p><p className="text-sm text-stone">{naira(it.unitPrice)} × {it.quantity}</p></div>
                <p className="font-semibold">{naira(it.total)}</p>
              </li>
            ))}
          </ul>
          <dl className="mt-4 space-y-2 border-t border-ink/10 pt-4 text-sm">
            <div className="flex justify-between"><dt className="text-stone">Subtotal</dt><dd>{naira(order.subtotal)}</dd></div>
            {order.discount > 0 && <div className="flex justify-between text-success"><dt>Discount</dt><dd>−{naira(order.discount)}</dd></div>}
            {order.fulfilment === "DELIVERY" && <div className="flex justify-between"><dt className="text-stone">Delivery</dt><dd>{order.deliveryFee ? naira(order.deliveryFee) : "Free"}</dd></div>}
            <div className="flex justify-between text-base font-semibold"><dt>Total</dt><dd>{naira(order.total)}</dd></div>
          </dl>
          {order.giftCards.length > 0 && (
            <div className="mt-8 rounded-2xl bg-clay-light/60 p-5 text-sm">
              <p className="font-semibold text-ink">Gift cards</p>
              <ul className="mt-2 space-y-1">{order.giftCards.map((g) => <li key={g.id}>{naira(g.initialValue)} for {g.recipientName}, {new Date(g.deliverAt) > new Date() ? `sends ${fmtDate(g.deliverAt)}` : "sent"}</li>)}</ul>
            </div>
          )}
        </section>
        <aside className="space-y-6 text-sm">
          <div className="card p-5">
            <h3 className="text-xl text-forest">{order.fulfilment === "PICKUP" ? "Pickup" : order.fulfilment === "DELIVERY" ? "Delivery" : "Digital"}</h3>
            {order.fulfilment === "DELIVERY" && order.address && (
              <p className="mt-2 text-stone">{order.name}<br />{order.address.line1}<br />{[order.address.area, order.address.city].filter(Boolean).join(", ")}<br /><span className="inline-flex items-center gap-1"><Clock className="h-3.5 w-3.5" />{order.zone?.eta}</span></p>
            )}
            {order.fulfilment === "PICKUP" && <p className="mt-2 text-stone">{site.branch.address}<br />We’ll message you when it’s ready. Bring your order number.</p>}
            {order.fulfilment === "DIGITAL" && <p className="mt-2 text-stone">Gift cards and packages are delivered by email and WhatsApp.</p>}
          </div>
          <div className="card p-5">
            <h3 className="text-xl text-forest">Need help?</h3>
            <p className="mt-2 text-stone">Quote <strong className="text-ink">{order.ref}</strong> and we’ll sort it out.</p>
            <a href={site.whatsappUrl} target="_blank" rel="noopener noreferrer" className="btn-outline btn-sm mt-3"><MessageCircle className="h-4 w-4" />WhatsApp us</a>
          </div>
          <Link href="/shop" className="link inline-block">Continue shopping →</Link>
        </aside>
      </div>
    </div>
  );
}
