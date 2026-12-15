import Link from "next/link";
import { getServiceCategories } from "@/lib/catalog";
import { PageHero } from "@/components/ui";
import { ServiceRow } from "@/components/cards";
import { IMG } from "@/lib/images";

export const revalidate = 300;

export async function generateMetadata({ searchParams }) {
  const { category } = await searchParams;
  const cats = await getServiceCategories();
  const cat = cats.find((c) => c.slug === category);
  return {
    title: cat ? `${cat.name} in Abuja` : "Treatments & prices",
    description: cat ? `${cat.description} Book ${cat.name.toLowerCase()} online at ESB Brand's Rejuvenating Spa & Aesthetics, Abuja.` : "Our full menu of massages, facials, body treatments, nails, waxing and men's grooming in Abuja, with prices and online booking.",
    alternates: { canonical: cat ? `/treatments?category=${cat.slug}` : "/treatments" },
  };
}

export default async function TreatmentsPage({ searchParams }) {
  const { category } = await searchParams;
  const categories = await getServiceCategories();
  const shown = category ? categories.filter((c) => c.slug === category) : categories;

  return (
    <>
      <PageHero
        image={IMG.bathView}
        crumbs={[{ name: "Treatments", href: "/treatments" }]}
        eyebrow="The menu"
        title="Treatments"
        intro="Every treatment begins with a short consultation and is tailored to you. Prices include VAT; weekend and senior-therapist prices may vary slightly and are shown before you pay."
      />
      <div className="sticky top-[var(--header-h)] z-30 border-b border-ink/[0.07] bg-cream/95 backdrop-blur">
        <nav aria-label="Treatment categories" className="container-page no-scrollbar flex gap-2 overflow-x-auto py-4">
          <Link href="/treatments" className={`chip shrink-0 ${!category ? "chip-active" : ""}`} aria-current={!category ? "page" : undefined}>All</Link>
          {categories.map((c) => (
            <Link key={c.slug} href={`/treatments?category=${c.slug}`} scroll={false} className={`chip shrink-0 ${category === c.slug ? "chip-active" : ""}`} aria-current={category === c.slug ? "page" : undefined}>
              {c.name}
            </Link>
          ))}
        </nav>
      </div>
      <div className="container-page grid gap-16 py-14 lg:grid-cols-[1fr_320px]">
        <div className="space-y-16">
          {shown.map((c) => (
            <section key={c.slug} id={c.slug} aria-labelledby={`h-${c.slug}`} className="scroll-mt-40">
              <h2 id={`h-${c.slug}`} className="text-4xl text-forest">{c.name}</h2>
              {c.description && <p className="mt-2 text-stone">{c.description}</p>}
              <div className="mt-4 divide-y divide-ink/10 border-t border-ink/10">
                {c.services.map((s) => <ServiceRow key={s.id} service={s} />)}
              </div>
            </section>
          ))}
        </div>
        <aside className="space-y-5 lg:sticky lg:top-44 lg:self-start">
          <div className="card p-6">
            <p className="font-display text-2xl text-forest">Not sure what to book?</p>
            <p className="mt-2 text-sm text-stone">Start with our Signature Glow Facial or a Swedish massage, or message us and we’ll recommend the right treatment.</p>
            <Link href="/contact" className="btn-outline btn-sm mt-4">Ask a therapist</Link>
          </div>
          <div className="card p-6">
            <p className="font-display text-2xl text-forest">Booking for two?</p>
            <p className="mt-2 text-sm text-stone">Most massages can be booked side by side in our couples suite. Choose 2 guests when you book.</p>
            <Link href="/packages#couples-retreat" className="btn-outline btn-sm mt-4">See the Couples Retreat</Link>
          </div>
          <div className="rounded-2xl bg-forest p-6 text-cream">
            <p className="font-display text-2xl">Good to know</p>
            <ul className="mt-3 space-y-2 text-sm text-cream/85">
              <li>· 50% deposit secures your booking</li>
              <li>· Free cancellation up to 24 h before</li>
              <li>· Weekday mornings are 10% off massages</li>
            </ul>
            <Link href="/policies/cancellation-policy" className="mt-4 inline-block text-sm font-semibold underline underline-offset-4">Booking policy</Link>
          </div>
        </aside>
      </div>
    </>
  );
}
