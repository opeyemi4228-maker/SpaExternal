import Link from "next/link";
import Image from "next/image";
import { notFound } from "next/navigation";
import { Check, Clock, AlertTriangle, Sparkles, CalendarCheck, Users } from "lucide-react";
import { db } from "@/lib/db";
import { getService, ratingSummary, getProducts } from "@/lib/catalog";
import { Breadcrumbs, Price, Stars, Badge } from "@/components/ui";
import { ServiceCard, ProductCard, PostCard } from "@/components/cards";
import { fmtDuration, fmtDateShort } from "@/lib/time";
import { fromPrice } from "@/lib/pricing";
import { naira } from "@/lib/money";
import { JsonLd, abs } from "@/lib/seo";

export const revalidate = 300;

export async function generateStaticParams() {
  const services = await db.service.findMany({ where: { isActive: true }, select: { slug: true } });
  return services.map((s) => ({ slug: s.slug }));
}

export async function generateMetadata({ params }) {
  const { slug } = await params;
  const s = await getService(slug);
  if (!s) return {};
  return {
    title: `${s.name} — ${fmtDuration(s.durationMin)}`,
    description: `${s.tagline ?? ""} ${s.description}`.slice(0, 158),
    alternates: { canonical: `/treatments/${s.slug}` },
    openGraph: { images: s.images[0] ? [{ url: s.images[0] }] : undefined },
  };
}

export default async function ServicePage({ params }) {
  const { slug } = await params;
  const service = await getService(slug);
  if (!service || !service.isActive) notFound();

  const [rating, related, products] = await Promise.all([
    ratingSummary({ serviceId: service.id }),
    db.service.findMany({ where: { isActive: true, categoryId: service.categoryId, id: { not: service.id } }, include: { category: true }, take: 3 }),
    getProducts({ recommended: true }),
  ]);
  const rules = Array.isArray(service.priceRules) ? service.priceRules : [];
  const priceNotes = rules.map((r) =>
    r.type === "WEEKEND" ? `+${r.pct}% on weekends` : r.type === "OFF_PEAK" ? `${Math.abs(r.pct)}% off weekday mornings` : r.type === "SENIOR" ? `+${r.pct}% with a senior therapist` : null
  ).filter(Boolean);

  return (
    <>
      <section className="container-page pt-8">
        <Breadcrumbs items={[{ name: "Treatments", href: "/treatments" }, { name: service.category.name, href: `/treatments?category=${service.category.slug}` }, { name: service.name, href: `/treatments/${service.slug}` }]} />
        <div className="mt-8 grid gap-10 lg:grid-cols-2 lg:gap-16">
          <div className="grid gap-3">
            <div className="relative aspect-[4/3] overflow-hidden bg-linen">
              {service.images[0] && <Image src={service.images[0]} alt={service.name} fill priority sizes="(min-width:1024px) 50vw, 100vw" className="object-cover" />}
            </div>
            {service.images.length > 1 && (
              <div className="grid grid-cols-3 gap-3">
                {service.images.slice(1, 4).map((img) => (
                  <div key={img} className="relative aspect-[4/3] overflow-hidden rounded-2xl bg-linen"><Image src={img} alt="" fill sizes="16vw" className="object-cover" /></div>
                ))}
              </div>
            )}
          </div>
          <div className="lg:pt-4">
            <Badge>{service.category.name}</Badge>
            <h1 className="mt-4 display-lg text-forest">{service.name}</h1>
            {service.tagline && <p className="mt-3 text-xl text-stone">{service.tagline}</p>}
            {rating.count > 0 && (
              <a href="#reviews" className="mt-4 inline-flex items-center gap-2 text-sm"><Stars value={rating.average} /> <span className="font-semibold">{rating.average.toFixed(1)}</span> <span className="text-stone underline underline-offset-4">{rating.count} verified reviews</span></a>
            )}
            <div className="mt-7 flex flex-wrap items-center gap-x-8 gap-y-3 border-y border-ink/10 py-5">
              <span className="inline-flex items-center gap-2 text-[15px]"><Clock className="h-5 w-5 text-sage-dark" aria-hidden />{fmtDuration(service.durationMin)}</span>
              <Price amount={fromPrice(service)} from={rules.length > 0} className="text-2xl" />
              {priceNotes.length > 0 && <span className="text-xs text-stone">{priceNotes.join(" · ")}</span>}
            </div>
            <p className="mt-6 text-[17px] leading-relaxed text-ink/85">{service.description}</p>
            {service.benefits.length > 0 && (
              <ul className="mt-6 grid gap-2.5 sm:grid-cols-2">
                {service.benefits.map((b) => <li key={b} className="flex gap-2.5 text-[15px]"><Check className="mt-0.5 h-5 w-5 shrink-0 text-sage-dark" aria-hidden />{b}</li>)}
              </ul>
            )}
            <div className="mt-8 flex flex-wrap gap-3">
              {service.onlineBookable ? (
                <>
                  <Link href={`/book?service=${service.slug}`} className="btn-accent px-8 py-4 text-[15px]"><CalendarCheck className="h-5 w-5" aria-hidden />Book this treatment</Link>
                  {service.roomTypes.includes("TREATMENT") && service.requiredSkill === "MASSAGE" && (
                    <Link href={`/book?service=${service.slug}&guests=2`} className="btn-outline px-6 py-4"><Users className="h-5 w-5" aria-hidden />Book for two</Link>
                  )}
                </>
              ) : (
                <Link href="/contact" className="btn-primary px-8 py-4">Enquire</Link>
              )}
            </div>
            <p className="mt-4 text-xs text-stone">50% deposit to secure · Free cancellation up to 24 hours before · Gift cards & credits accepted</p>
          </div>
        </div>
      </section>

      <section className="container-page mt-20 grid gap-6 md:grid-cols-3">
        {service.whatToExpect && (
          <div className="card p-7"><Sparkles className="h-6 w-6 text-clay" aria-hidden /><h2 className="mt-4 text-2xl text-forest">What to expect</h2><p className="mt-2 text-[15px] leading-relaxed text-stone">{service.whatToExpect}</p></div>
        )}
        {service.suitableFor && (
          <div className="card p-7"><Check className="h-6 w-6 text-clay" aria-hidden /><h2 className="mt-4 text-2xl text-forest">Who it’s for</h2><p className="mt-2 text-[15px] leading-relaxed text-stone">{service.suitableFor}</p></div>
        )}
        {service.avoidIf && (
          <div className="card p-7"><AlertTriangle className="h-6 w-6 text-clay" aria-hidden /><h2 className="mt-4 text-2xl text-forest">Please avoid if</h2><p className="mt-2 text-[15px] leading-relaxed text-stone">{service.avoidIf}</p><Link href="/policies/health-and-safety" className="link mt-3 inline-block text-sm">Health & safety</Link></div>
        )}
      </section>

      {service.addOns.length > 0 && (
        <section className="container-page mt-16">
          <h2 className="text-3xl text-forest">Make it extra special</h2>
          <p className="mt-1 text-stone">Add any of these when you book.</p>
          <ul className="mt-6 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {service.addOns.map((a) => (
              <li key={a.id} className="flex items-start justify-between gap-4 rounded-2xl border border-ink/10 bg-paper p-5">
                <div><p className="font-semibold">{a.name}</p><p className="mt-1 text-sm text-stone">{a.description}</p>{a.durationMin > 0 && <p className="mt-1 text-xs text-stone">+{a.durationMin} min</p>}</div>
                <span className="shrink-0 font-semibold">+{naira(a.price)}</span>
              </li>
            ))}
          </ul>
        </section>
      )}

      <section id="reviews" className="container-page mt-20 scroll-mt-28">
        <div className="flex flex-wrap items-end justify-between gap-4">
          <div>
            <h2 className="text-4xl text-forest">Reviews</h2>
            <p className="mt-1 text-sm text-stone">Only guests who’ve had this treatment can leave a review.</p>
          </div>
          {rating.count > 0 && <p className="flex items-center gap-3"><span className="font-display text-5xl text-forest">{rating.average.toFixed(1)}</span><span><Stars value={rating.average} /><br /><span className="text-sm text-stone">{rating.count} reviews</span></span></p>}
        </div>
        {service.reviews.length ? (
          <ul className="mt-8 grid gap-5 md:grid-cols-2">
            {service.reviews.map((r) => (
              <li key={r.id} className="card p-6">
                <div className="flex items-center justify-between"><Stars value={r.rating} /><span className="text-xs text-stone">{fmtDateShort(r.createdAt)}</span></div>
                {r.title && <p className="mt-3 font-semibold">{r.title}</p>}
                <p className="mt-1.5 text-[15px] leading-relaxed text-ink/85">{r.comment}</p>
                <p className="mt-4 text-sm text-stone">{r.authorName}{r.verified && <span className="ml-2 inline-flex items-center gap-1 text-xs text-success"><Check className="h-3 w-3" />Verified visit</span>}</p>
              </li>
            ))}
          </ul>
        ) : (
          <p className="mt-6 text-stone">No reviews yet — be the first after your visit.</p>
        )}
      </section>

      {products.length > 0 && (
        <section className="container-page mt-20">
          <h2 className="text-3xl text-forest">Therapist-recommended for home</h2>
          <div className="mt-8 grid grid-cols-2 gap-x-5 gap-y-10 lg:grid-cols-4">{products.slice(0, 4).map((p) => <ProductCard key={p.id} product={p} />)}</div>
        </section>
      )}

      {service.blogPosts.length > 0 && (
        <section className="container-page mt-20">
          <h2 className="text-3xl text-forest">Read more</h2>
          <div className="mt-8 grid gap-10 md:grid-cols-3">{service.blogPosts.map((p) => <PostCard key={p.id} post={p} />)}</div>
        </section>
      )}

      {related.length > 0 && (
        <section className="container-page mt-20">
          <h2 className="text-3xl text-forest">You might also like</h2>
          <div className="mt-8 grid gap-6 sm:grid-cols-2 lg:grid-cols-3">{related.map((s) => <ServiceCard key={s.id} service={s} />)}</div>
        </section>
      )}

      {/* Sticky mobile CTA */}
      {service.onlineBookable && (
        <div className="fixed inset-x-0 bottom-0 z-30 border-t border-ink/10 bg-cream/95 p-3 backdrop-blur lg:hidden">
          <Link href={`/book?service=${service.slug}`} className="btn-accent w-full py-3.5">Book · from {naira(fromPrice(service))}</Link>
        </div>
      )}

      <JsonLd
        data={{
          "@context": "https://schema.org",
          "@type": "Service",
          name: service.name,
          description: service.description,
          serviceType: service.category.name,
          image: service.images[0],
          provider: { "@id": abs("/#spa") },
          areaServed: "Lagos",
          offers: { "@type": "Offer", price: fromPrice(service), priceCurrency: "NGN", url: abs(`/book?service=${service.slug}`), availability: "https://schema.org/InStock" },
          aggregateRating: rating.count ? { "@type": "AggregateRating", ratingValue: rating.average.toFixed(1), reviewCount: rating.count } : undefined,
        }}
      />
    </>
  );
}
