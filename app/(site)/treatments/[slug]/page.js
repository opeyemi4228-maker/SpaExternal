import Link from "next/link";
import Image from "next/image";
import { notFound } from "next/navigation";
import { Check, Clock, CalendarCheck, Users } from "lucide-react";
import { db } from "@/lib/db";
import { getService, ratingSummary, getProducts } from "@/lib/catalog";
import { Breadcrumbs, Stars } from "@/components/ui";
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
    title: `${s.name}, ${fmtDuration(s.durationMin)}`,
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

  const bookHref = `/book?service=${service.slug}`;
  const forTwo = service.onlineBookable && service.roomTypes.includes("TREATMENT") && service.requiredSkill === "MASSAGE";
  const ritual = [
    service.whatToExpect && ["What to expect", service.whatToExpect],
    service.suitableFor && ["Who it’s for", service.suitableFor],
    service.avoidIf && ["Please avoid if", service.avoidIf, true],
  ].filter(Boolean);
  const gallery = service.images.slice(1, 3);

  return (
    <>
      {/* ── Hero ── */}
      <section data-hero className="relative isolate overflow-hidden bg-forest-deep text-cream">
        {service.images[0] && <Image src={service.images[0]} alt="" fill priority sizes="100vw" className="-z-10 animate-ken-burns object-cover opacity-60" />}
        <div className="absolute inset-0 -z-10 bg-gradient-to-t from-forest-deep via-forest-deep/40 to-forest-deep/55" />
        <div className="container-page flex min-h-[clamp(24rem,58svh,38rem)] flex-col justify-end pb-10 pt-10 sm:pb-12">
          <div className="animate-fade-in">
            <Breadcrumbs tone="light" items={[{ name: "Treatments", href: "/treatments" }, { name: service.category.name, href: `/treatments?category=${service.category.slug}` }, { name: service.name, href: `/treatments/${service.slug}` }]} />
          </div>
          <p className="eyebrow mt-7 animate-fade-up text-sand">{service.category.name}</p>
          <h1 className="display-lg mt-4 max-w-4xl animate-fade-up [animation-delay:120ms]">{service.name}</h1>
          {service.tagline && <p className="mt-5 max-w-xl animate-fade-up font-display text-2xl font-light italic text-cream/85 [animation-delay:200ms] sm:text-3xl">{service.tagline}</p>}

          <div className="mt-8 grid animate-fade-up grid-cols-2 border-t border-cream/20 [animation-delay:280ms] sm:flex sm:items-stretch">
            <div className="py-5 pr-6 sm:border-r sm:border-cream/20 sm:pr-10">
              <p className="text-[0.62rem] uppercase tracking-[0.22em] text-cream/60">Duration</p>
              <p className="mt-1.5 font-display text-2xl font-light">{fmtDuration(service.durationMin)}</p>
            </div>
            <div className="border-l border-cream/20 py-5 pl-6 sm:px-10">
              <p className="text-[0.62rem] uppercase tracking-[0.22em] text-cream/60">{rules.length > 0 ? "From" : "Price"}</p>
              <p className="mt-1.5 font-display text-2xl font-light tabular-nums">{naira(fromPrice(service))}</p>
            </div>
            {rating.count > 0 && (
              <a href="#reviews" className="col-span-2 border-t border-cream/20 py-5 sm:border-l sm:border-t-0 sm:px-10">
                <p className="text-[0.62rem] uppercase tracking-[0.22em] text-cream/60">Guests say</p>
                <p className="mt-2 flex items-center gap-2.5"><Stars value={rating.average} /><span className="text-sm text-cream/80">{rating.average.toFixed(1)} · {rating.count} reviews</span></p>
              </a>
            )}
            <div className="col-span-2 flex flex-wrap items-center gap-3 border-t border-cream/20 pt-6 sm:ml-auto sm:border-t-0 sm:pt-0">
              {service.onlineBookable ? (
                <>
                  <Link href={bookHref} className="btn-primary">Book this treatment</Link>
                  {forTwo && <Link href={`${bookHref}&guests=2`} className="btn-ghost-light"><Users className="h-4 w-4" strokeWidth={1.4} aria-hidden />For two</Link>}
                </>
              ) : (
                <Link href="/contact" className="btn-primary">Enquire</Link>
              )}
            </div>
          </div>
        </div>
      </section>

      {/* ── Story + reservation ── */}
      <section className="container-page grid gap-14 py-20 sm:py-28 lg:grid-cols-[1fr_360px] lg:gap-24">
        <div>
          <p className="eyebrow" data-reveal>The treatment</p>
          <p className="mt-8 font-display text-[1.7rem] font-light leading-[1.35] text-ink sm:text-[2.1rem]" data-reveal>{service.description}</p>

          {service.benefits.length > 0 && (
            <ul className="mt-14 grid border-t border-ink/10 sm:grid-cols-2" data-reveal>
              {service.benefits.map((b, i) => (
                <li key={b} className="flex items-baseline gap-5 border-b border-ink/10 py-5 sm:odd:pr-8 sm:even:border-l sm:even:pl-8">
                  <span className="font-display text-sm italic text-clay">{String(i + 1).padStart(2, "0")}</span>
                  <span className="text-[15px] text-ink/85">{b}</span>
                </li>
              ))}
            </ul>
          )}

          {gallery.length > 0 && (
            <div className={`mt-16 grid gap-4 ${gallery.length > 1 ? "grid-cols-[1.3fr_1fr] items-end" : ""}`}>
              {gallery.map((img, i) => (
                <div key={img} className={`zoom-frame relative overflow-hidden bg-linen ${i === 0 ? "aspect-[4/5]" : "aspect-[3/4]"}`} data-reveal="image">
                  <Image src={img} alt="" fill sizes="(min-width:1024px) 30vw, 50vw" className="object-cover" />
                </div>
              ))}
            </div>
          )}

          {ritual.length > 0 && (
            <dl className="mt-20 border-t border-ink/15">
              {ritual.map(([label, text, warn]) => (
                <div key={label} className="grid gap-3 border-b border-ink/10 py-8 sm:grid-cols-[220px_1fr] sm:gap-10" data-reveal="fade">
                  <dt className="font-display text-2xl font-light text-forest">{label}</dt>
                  <dd className="text-[15px] leading-relaxed text-stone">
                    {text}
                    {warn && <> <Link href="/policies/health-and-safety" className="link-line ml-1 mt-3 text-ink">Health &amp; safety</Link></>}
                  </dd>
                </div>
              ))}
            </dl>
          )}

          {service.addOns.length > 0 && (
            <div className="mt-20">
              <p className="eyebrow">Make it extra special</p>
              <p className="mt-4 text-stone">Add any of these when you book.</p>
              <ul className="mt-8 border-t border-ink/15">
                {service.addOns.map((a) => (
                  <li key={a.id} className="border-b border-ink/10 py-5">
                    <div className="flex items-baseline gap-3">
                      <span className="font-display text-xl text-ink">{a.name}</span>
                      <span className="mb-1.5 flex-1 border-b border-dotted border-ink/25" aria-hidden />
                      <span className="shrink-0 text-sm tabular-nums">+{naira(a.price)}</span>
                    </div>
                    {(a.description || a.durationMin > 0) && (
                      <p className="mt-1.5 text-sm text-stone">{a.description}{a.durationMin > 0 && <span className="text-stone/80">{a.description ? " · " : ""}+{a.durationMin} min</span>}</p>
                    )}
                  </li>
                ))}
              </ul>
            </div>
          )}
        </div>

        <aside className="lg:sticky lg:top-[calc(var(--header-h)+2rem)] lg:self-start">
          <div className="border border-ink/12 bg-paper p-8">
            <p className="eyebrow-plain">Reserve</p>
            <p className="mt-5 font-display text-4xl font-light tabular-nums text-forest">
              {rules.length > 0 && <span className="mr-2 align-middle font-sans text-[0.62rem] uppercase tracking-[0.22em] text-stone">from</span>}
              {naira(fromPrice(service))}
            </p>
            <p className="mt-2 inline-flex items-center gap-2 text-sm text-stone"><Clock className="h-4 w-4" strokeWidth={1.4} aria-hidden />{fmtDuration(service.durationMin)}</p>
            {priceNotes.length > 0 && (
              <ul className="mt-6 space-y-1.5 border-t border-ink/10 pt-5 text-xs text-stone">
                {priceNotes.map((n) => <li key={n}>{n}</li>)}
              </ul>
            )}
            <div className="mt-7 grid gap-2.5">
              {service.onlineBookable ? (
                <>
                  <Link href={bookHref} className="btn-primary w-full"><CalendarCheck className="h-4 w-4" strokeWidth={1.4} aria-hidden />Choose a time</Link>
                  {forTwo && <Link href={`${bookHref}&guests=2`} className="btn-outline w-full"><Users className="h-4 w-4" strokeWidth={1.4} aria-hidden />Book for two</Link>}
                </>
              ) : (
                <Link href="/contact" className="btn-primary w-full">Enquire</Link>
              )}
            </div>
            <ul className="mt-7 space-y-3 border-t border-ink/10 pt-6 text-[13px] text-stone">
              <li className="flex gap-3"><Check className="mt-0.5 h-4 w-4 shrink-0 text-forest" strokeWidth={1.4} aria-hidden />50% deposit to secure your time</li>
              <li className="flex gap-3"><Check className="mt-0.5 h-4 w-4 shrink-0 text-forest" strokeWidth={1.4} aria-hidden />Free cancellation up to 24 hours before</li>
              <li className="flex gap-3"><Check className="mt-0.5 h-4 w-4 shrink-0 text-forest" strokeWidth={1.4} aria-hidden />Gift cards &amp; credits accepted</li>
            </ul>
          </div>
          <p className="mt-5 text-center text-xs text-stone">Not sure it’s right for you? <Link href="/contact" className="link">Ask a therapist</Link></p>
        </aside>
      </section>

      {/* ── Reviews ── */}
      <section id="reviews" className="scroll-mt-28 border-t border-ink/10 bg-linen/50 py-20 sm:py-28">
        <div className="container-page">
          <div className="flex flex-wrap items-end justify-between gap-6">
            <div>
              <p className="eyebrow">Reviews</p>
              <h2 className="display-md mt-5 text-forest">In their <em>words</em></h2>
              <p className="mt-3 text-sm text-stone">Only guests who’ve had this treatment can leave a review.</p>
            </div>
            {rating.count > 0 && (
              <div className="flex items-center gap-5">
                <span className="font-display text-6xl font-light text-forest">{rating.average.toFixed(1)}</span>
                <span className="text-sm text-stone"><Stars value={rating.average} /><br />{rating.count} review{rating.count === 1 ? "" : "s"}</span>
              </div>
            )}
          </div>
          {service.reviews.length ? (
            <ul className="mt-14 grid gap-px bg-ink/10 md:grid-cols-2">
              {service.reviews.map((r) => (
                <li key={r.id} className="flex flex-col bg-cream p-8 sm:p-10">
                  <Stars value={r.rating} />
                  {r.title && <p className="mt-5 font-display text-2xl font-light text-ink">“{r.title}”</p>}
                  <p className="mt-3 flex-1 text-[15px] leading-relaxed text-ink/80">{r.comment}</p>
                  <p className="mt-6 flex flex-wrap items-center gap-x-3 gap-y-1 text-[0.7rem] uppercase tracking-[0.18em] text-stone">
                    <span className="text-ink">{r.authorName}</span>
                    <span>{fmtDateShort(r.createdAt)}</span>
                    {r.verified && <span className="inline-flex items-center gap-1 text-forest"><Check className="h-3 w-3" aria-hidden />Verified visit</span>}
                  </p>
                </li>
              ))}
            </ul>
          ) : (
            <p className="mt-10 border-t border-ink/10 pt-8 text-stone">No reviews yet. Be the first after your visit.</p>
          )}
        </div>
      </section>

      {products.length > 0 && (
        <section className="container-page py-20 sm:py-28">
          <div className="flex flex-wrap items-end justify-between gap-4">
            <div><p className="eyebrow">For home</p><h2 className="display-md mt-5 text-forest">Therapist <em>recommended</em></h2></div>
            <Link href="/shop?recommended=1" className="link-line">Shop all picks</Link>
          </div>
          <div className="mt-12 grid grid-cols-2 gap-x-4 gap-y-12 sm:gap-x-6 lg:grid-cols-4">{products.slice(0, 4).map((p) => <ProductCard key={p.id} product={p} />)}</div>
        </section>
      )}

      {service.blogPosts.length > 0 && (
        <section className="container-page border-t border-ink/10 py-20 sm:py-28">
          <p className="eyebrow">Journal</p>
          <h2 className="display-md mt-5 text-forest">Read <em>more</em></h2>
          <div className="mt-12 grid gap-10 md:grid-cols-3">{service.blogPosts.map((p) => <PostCard key={p.id} post={p} />)}</div>
        </section>
      )}

      {related.length > 0 && (
        <section className="container-page border-t border-ink/10 py-20 sm:py-28">
          <div className="flex flex-wrap items-end justify-between gap-4">
            <div><p className="eyebrow">{service.category.name}</p><h2 className="display-md mt-5 text-forest">You might <em>also like</em></h2></div>
            <Link href={`/treatments?category=${service.category.slug}`} className="link-line">All {service.category.name.toLowerCase()}</Link>
          </div>
          <div className="mt-12 grid gap-x-6 gap-y-12 sm:grid-cols-2 lg:grid-cols-3">{related.map((s) => <ServiceCard key={s.id} service={s} />)}</div>
        </section>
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
          areaServed: "Abuja",
          offers: { "@type": "Offer", price: fromPrice(service), priceCurrency: "NGN", url: abs(`/book?service=${service.slug}`), availability: "https://schema.org/InStock" },
          aggregateRating: rating.count ? { "@type": "AggregateRating", ratingValue: rating.average.toFixed(1), reviewCount: rating.count } : undefined,
        }}
      />
    </>
  );
}
