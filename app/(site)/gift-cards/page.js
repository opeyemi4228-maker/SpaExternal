import Link from "next/link";
import { Gift, CalendarHeart, Sparkles, ShieldCheck } from "lucide-react";
import { getRules } from "@/lib/settings";
import { lagosDateKey } from "@/lib/time";
import { getPackages } from "@/lib/catalog";
import { PageHero, SectionHeading } from "@/components/ui";
import GiftCardForm from "@/components/gifts/GiftCardForm";
import { IMG } from "@/lib/images";

export const metadata = {
  title: "Spa gift cards",
  description: "Send a Rejuvenating Spa gift card in minutes — delivered by WhatsApp or email, today or on the day you choose. Valid for 12 months on any treatment or product.",
};

export default async function GiftCardsPage() {
  const rules = await getRules();
  const packages = (await getPackages()).filter((p) => p.kind === "EXPERIENCE").slice(0, 3);
  return (
    <>
      <PageHero eyebrow="Gift cards" title="The gift of an unhurried afternoon" image={IMG.flowerBath} intro="Delivered instantly or on the day you choose, by WhatsApp or email. No wrapping, no stress." />
      <section className="container-page py-16">
        <GiftCardForm presets={rules.giftCard.presets} min={rules.giftCard.minAmount} max={rules.giftCard.maxAmount} today={lagosDateKey()} />
      </section>
      <section className="bg-linen/60 py-16">
        <div className="container-page grid gap-8 md:grid-cols-4">
          {[
            [Gift, "Any amount", `From ₦${rules.giftCard.minAmount.toLocaleString()} — spend it on treatments, packages or the shop.`],
            [CalendarHeart, "Perfectly timed", "Schedule it for a birthday morning or anniversary."],
            [Sparkles, "Balance carries over", "Unused value stays on the card for next time."],
            [ShieldCheck, `Valid ${rules.giftCard.validityMonths} months`, "Check the balance anytime with the code."],
          ].map(([Icon, t, d]) => (
            <div key={t}><Icon className="h-6 w-6 text-clay" /><h3 className="mt-3 text-2xl text-forest">{t}</h3><p className="mt-1 text-sm text-stone">{d}</p></div>
          ))}
        </div>
      </section>
      {packages.length > 0 && (
        <section className="container-page py-16">
          <SectionHeading eyebrow="Or gift an experience" title="Packages make memorable gifts" action={<Link href="/packages" className="link">See all packages</Link>} />
          <ul className="mt-8 grid gap-4 md:grid-cols-3">
            {packages.map((p) => (
              <li key={p.id} className="card p-6"><h3 className="text-2xl text-forest">{p.name}</h3><p className="mt-1 text-sm text-stone">{p.tagline}</p><Link href={`/packages#${p.slug}`} className="link mt-4 inline-block text-sm">View package →</Link></li>
            ))}
          </ul>
        </section>
      )}
      <section className="container-page pb-16 text-center text-sm text-stone">
        Got a gift card? <Link href="/gift-cards/balance" className="link">Check your balance</Link>.
      </section>
    </>
  );
}
