import Link from "next/link";
import { notFound } from "next/navigation";
import { db } from "@/lib/db";
import { fmtDateLong } from "@/lib/time";
import GiftCardVisual from "@/components/gifts/GiftCardVisual";

export const dynamic = "force-dynamic";
export const metadata = { title: "Your gift card", robots: { index: false } };

export default async function GiftCardView({ params }) {
  const { code } = await params;
  if (!/^[A-Z0-9]{4}-[A-Z0-9]{4}-[A-Z0-9]{4}$/.test(code)) notFound();
  const card = await db.giftCard.findUnique({ where: { code } });
  if (!card || !["ACTIVE", "REDEEMED", "EXPIRED"].includes(card.status) || card.deliverAt > new Date()) notFound();
  const expired = card.status === "EXPIRED" || card.expiresAt < new Date();
  return (
    <div className="container-page max-w-2xl py-14 text-center">
      <p className="eyebrow">A gift for you</p>
      <h1 className="mt-3 display-lg text-forest">{card.recipientName}, time to unwind</h1>
      <GiftCardVisual design={card.design} amount={card.initialValue} to={card.recipientName} from={card.buyerName} code={card.code} className="mt-10 text-left" />
      {card.message && <blockquote className="mx-auto mt-8 max-w-lg font-display text-2xl italic text-ink/80">“{card.message}”<span className="mt-2 block font-sans text-sm not-italic text-stone">From {card.buyerName}</span></blockquote>}
      <div className="card mt-10 grid gap-4 p-6 sm:grid-cols-2 sm:text-left">
        <div><p className="text-sm text-stone">Balance</p><p className="font-display text-4xl text-forest">₦{(expired ? 0 : card.balance).toLocaleString("en-NG")}</p></div>
        <div><p className="text-sm text-stone">{expired ? "Expired" : "Valid until"}</p><p className="text-lg font-semibold">{fmtDateLong(card.expiresAt)}</p></div>
      </div>
      {!expired && card.balance > 0 && (
        <div className="mt-8 flex flex-wrap justify-center gap-3">
          <Link href="/book" className="btn-primary">Book a treatment</Link>
          <Link href="/shop" className="btn-outline">Shop products</Link>
        </div>
      )}
      <p className="mt-6 text-sm text-stone">Enter the code at the payment step when you book, or at checkout. Prefer to call? We’ll book it for you.</p>
    </div>
  );
}
