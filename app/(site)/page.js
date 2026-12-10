import Link from "next/link";
import Image from "next/image";
import { ArrowUpRight } from "lucide-react";
import { Instagram } from "@/components/ui/brand-icons";
import { db } from "@/lib/db";
import { IMG } from "@/lib/images";
import { getSiteInfo, getBanners } from "@/lib/site";
import { getFeaturedServices, getServiceCategories, getFeaturedProducts, getPosts, getMembershipPlans } from "@/lib/catalog";
import { ServiceCard, ProductCard, PostCard } from "@/components/cards";
import { SectionHeading, Stars } from "@/components/ui";
import { naira } from "@/lib/money";
import { lagosParts, lagosDateKey } from "@/lib/time";
import HeroSlideshow from "@/components/home/HeroSlideshow";
import HeroBooking from "@/components/home/HeroBooking";
import CategoryIndex from "@/components/home/CategoryIndex";
import Carousel from "@/components/home/Carousel";

export const revalidate = 300;

function openStatus(branch) {
  const p = lagosParts(new Date());
  const today = branch.hours.find((h) => h.day === p.dow);
  const now = `${String(p.hour).padStart(2, "0")}:${String(p.minute).padStart(2, "0")}`;
  const fmt = (t) => {
    const [h, m] = t.split(":").map(Number);
    return `${h % 12 || 12}${m ? `:${String(m).padStart(2, "0")}` : ""}${h >= 12 ? "pm" : "am"}`;
  };
  if (today && now >= today.open && now < today.close) return { open: true, text: `Open today until ${fmt(today.close)}` };
  if (today && now < today.open) return { open: false, text: `Opens today at ${fmt(today.open)}` };
  const tomorrow = branch.hours.find((h) => h.day === (p.dow + 1) % 7);
  return { open: false, text: tomorrow ? `Opens tomorrow at ${fmt(tomorrow.open)}` : "Closed today" };
}

const PROMISES = [
  ["Specialists, by name", "Every therapist is trained in what they do — and you can choose yours when you book."],
  ["Made for our skin", "Treatments and our own botanicals developed for melanin-rich skin and Lagos weather."],
  ["Your health, considered", "A private health form before your visit, so every treatment is safe and tailored."],
  ["Never rushed", "Fresh linen for every guest, and quiet time built around every appointment."],
];

export default async function HomePage() {
  const [site, featured, categories, products, posts, plans, offers, testimonials, gallery] = await Promise.all([
    getSiteInfo(),
    getFeaturedServices(),
    getServiceCategories(),
    getFeaturedProducts(4),
    getPosts({ take: 3 }),
    getMembershipPlans(),
    getBanners("HOME_OFFER"),
    db.testimonial.findMany({ where: { isActive: true }, orderBy: { sort: "asc" }, take: 6 }),
    db.galleryImage.findMany({ orderBy: { sort: "asc" }, take: 6 }),
  ]);
  const status = openStatus(site.branch);
  const lowestPlan = plans.reduce((m, p) => (p.price < m ? p.price : m), Infinity);
  const bookable = categories
    .map((c) => ({ name: c.name, slug: c.slug, services: c.services.filter((s) => s.onlineBookable).map((s) => ({ name: s.name, slug: s.slug })) }))
    .filter((c) => c.services.length);

  return (
    <>
      {/* ── 1. Hero ─────────────────────────────────────────────── */}
      <section data-hero className="relative isolate flex min-h-[100svh] flex-col overflow-hidden bg-forest-deep text-cream">
        <HeroSlideshow
          images={[
            { src: IMG.poolLounge },
            { src: IMG.oilMassage },
            { src: IMG.bathView },
          ]}
        />
        <div className="absolute inset-0 -z-10 bg-gradient-to-b from-forest-deep/55 via-forest-deep/20 to-forest-deep/85" />
        <div className="grain absolute inset-0 -z-10" />

        <div className="container-page flex flex-1 flex-col justify-end pb-24 pt-24 sm:pb-14">
          <p className="eyebrow animate-fade-up text-sand">Day spa · Lekki, Lagos</p>
          <h1 className="display-xl mt-6 max-w-5xl animate-fade-up [animation-delay:150ms]">
            Your place to <em className="text-sand">slow down.</em>
          </h1>
          <div className="mt-8 flex animate-fade-up flex-wrap items-center gap-x-8 gap-y-3 text-[0.7rem] uppercase tracking-[0.22em] text-cream/75 [animation-delay:300ms]">
            <span className="inline-flex items-center gap-2.5">
              <span className={`h-1.5 w-1.5 rounded-full ${status.open ? "bg-emerald-300" : "bg-sand"}`} aria-hidden />{status.text}
            </span>
            {site.rating && (
              <span className="inline-flex items-center gap-2.5"><Stars value={site.rating} size={12} />{site.rating} · {site.reviewCount} reviews</span>
            )}
            <span>Free parking</span>
          </div>
          <div className="mt-12 hidden animate-fade-up [animation-delay:450ms] sm:block">
            <HeroBooking categories={bookable} today={lagosDateKey()} />
          </div>
        </div>
      </section>

      {/* ── 2. Introduction ─────────────────────────────────────── */}
      <section className="container-page py-28 sm:py-40" aria-labelledby="intro">
        <div className="grid gap-12 lg:grid-cols-12">
          <p className="eyebrow lg:col-span-3" data-reveal>Welcome</p>
          <div className="lg:col-span-8">
            <h2 id="intro" className="lede" data-reveal>
              A calm, unhurried day spa in the heart of Lekki — where specialist therapists, honest products and a little extra time come together. <em className="text-clay">Leave the city at the door.</em>
            </h2>
            <div className="mt-12 flex flex-wrap gap-x-10 gap-y-4" data-reveal data-reveal-delay="150">
              <Link href="/about" className="link-line text-forest">Our story</Link>
              <Link href="/treatments" className="link-line text-forest">The treatment menu</Link>
            </div>
          </div>
        </div>
      </section>

      {/* ── 3. Image pair, offset ───────────────────────────────── */}
      <section className="container-page" aria-hidden>
        <div className="grid grid-cols-12 items-end gap-4 sm:gap-8">
          <div className="relative col-span-7 aspect-[4/5] overflow-hidden bg-linen" data-reveal="image">
            <Image src={IMG.hotStones} alt="" fill sizes="58vw" className="object-cover" />
          </div>
          <div className="col-span-5 flex flex-col gap-6 sm:gap-10">
            <p className="font-display text-xl font-light italic leading-snug text-stone sm:text-3xl" data-reveal>
              “Linger a little longer.”
            </p>
            <div className="relative aspect-[3/4] overflow-hidden bg-linen" data-reveal="image" data-reveal-delay="200">
              <Image src={IMG.facialMask} alt="" fill sizes="40vw" className="object-cover" />
            </div>
          </div>
        </div>
      </section>

      {/* ── 4. The menu, as an index ────────────────────────────── */}
      <section className="container-page pt-32 sm:pt-44" aria-labelledby="menu">
        <SectionHeading
          eyebrow="The menu"
          title={<span id="menu">What would you like <em>today?</em></span>}
          action={<Link href="/treatments" className="link-line shrink-0 text-forest">Full menu & prices</Link>}
        />
        <div className="mt-16">
          <CategoryIndex categories={categories.map((c) => ({ name: c.name, slug: c.slug, image: c.image, description: c.description, count: c.services.length }))} />
        </div>
      </section>

      {/* ── 5. Signature treatments ─────────────────────────────── */}
      {featured.length > 0 && (
        <section className="container-page pt-32 sm:pt-44" aria-labelledby="signature">
          <SectionHeading
            eyebrow="Signature treatments"
            title={<span id="signature">Our most-loved <em>rituals</em></span>}
            intro="Every treatment begins with a conversation — about your body, your skin, and how you'd like to feel when you leave."
          />
          <div className="mt-16">
            <Carousel label="Signature treatments">
              {featured.slice(0, 8).map((s, i) => <ServiceCard key={s.id} service={s} priority={i < 2} />)}
            </Carousel>
          </div>
        </section>
      )}

      {/* ── 6. Full-bleed pause ─────────────────────────────────── */}
      <section className="relative isolate mt-32 flex min-h-[85svh] items-end overflow-hidden bg-forest-deep text-cream sm:mt-44">
        <Image src={IMG.sauna} alt="Our cedar sauna" fill sizes="100vw" className="-z-10 object-cover opacity-80" />
        <div className="absolute inset-0 -z-10 bg-gradient-to-t from-forest-deep/80 via-transparent to-transparent" />
        <div className="container-page pb-16 sm:pb-24">
          <p className="display-lg max-w-3xl" data-reveal>Time stands <em>still here.</em></p>
          <p className="mt-6 max-w-md text-lg text-cream/80" data-reveal data-reveal-delay="150">Arrive a little early, settle in, and take your time afterwards. Nobody here will hurry you out.</p>
        </div>
      </section>

      {/* ── 7. The Rejuvenating way ─────────────────────────────── */}
      <section className="container-page pt-32 sm:pt-44" aria-labelledby="way">
        <div className="grid gap-16 lg:grid-cols-12">
          <div className="lg:col-span-5">
            <p className="eyebrow" data-reveal>The Rejuvenating way</p>
            <h2 id="way" className="display-md mt-6 text-forest" data-reveal>A sanctuary, <em>run by specialists.</em></h2>
            <p className="mt-6 max-w-md text-[17px] leading-relaxed text-stone" data-reveal>
              We built the spa we wanted to visit: warm, quiet, spotless — and run by therapists who are very good at what they do. No upselling, no rushing.
            </p>
            <Link href="/about/team" className="link-line mt-10 text-forest" data-reveal>Meet the team</Link>
          </div>
          <ol className="grid gap-x-12 gap-y-14 sm:grid-cols-2 lg:col-span-7">
            {PROMISES.map(([title, text], i) => (
              <li key={title} className="border-t border-ink/15 pt-7" data-reveal data-reveal-delay={i * 100}>
                <span className="font-display text-5xl font-light text-clay">0{i + 1}</span>
                <p className="mt-6 font-display text-[1.75rem] leading-tight text-forest">{title}</p>
                <p className="mt-3 text-[15px] leading-relaxed text-stone">{text}</p>
              </li>
            ))}
          </ol>
        </div>
      </section>

      {/* ── 8. Offers ───────────────────────────────────────────── */}
      {offers.length > 0 && (
        <section className="container-page pt-32 sm:pt-44" aria-label="Offers">
          <div className="grid gap-6 lg:grid-cols-2">
            {offers.map((o, i) => (
              <Link key={o.id} href={o.ctaHref ?? "/book"} className="group relative isolate flex min-h-[520px] flex-col justify-end overflow-hidden p-8 text-cream sm:p-12" data-reveal data-reveal-delay={i * 150}>
                {o.image && <Image src={o.image} alt="" fill sizes="(min-width:1024px) 50vw, 100vw" className="-z-10 object-cover transition duration-[1400ms] ease-[cubic-bezier(.22,1,.36,1)] group-hover:scale-105" />}
                <div className="absolute inset-0 -z-10 bg-gradient-to-t from-forest-deep/90 via-forest-deep/20 to-transparent" />
                <h3 className="display-md font-light">{o.title}</h3>
                {o.subtitle && <p className="mt-4 max-w-md text-cream/80">{o.subtitle}</p>}
                {o.ctaLabel && <span className="link-line mt-8 self-start">{o.ctaLabel}</span>}
              </Link>
            ))}
          </div>
        </section>
      )}

      {/* ── 9. Membership ───────────────────────────────────────── */}
      {plans.length > 0 && (
        <section className="mt-32 bg-linen sm:mt-44">
          <div className="container-page grid items-center gap-14 py-24 sm:py-32 lg:grid-cols-2">
            <div className="relative aspect-[5/4] overflow-hidden bg-sand" data-reveal="image">
              <Image src={IMG.yogaSunset} alt="" fill sizes="(min-width:1024px) 45vw, 100vw" className="object-cover" />
            </div>
            <div className="lg:pl-10">
              <p className="eyebrow" data-reveal>Memberships</p>
              <h2 className="display-md mt-6 text-forest" data-reveal>Make self-care a <em>habit,</em> not a treat.</h2>
              <p className="mt-6 max-w-md text-[17px] leading-relaxed text-stone" data-reveal>
                A treatment every month, member prices on everything else and priority booking — from <span className="text-ink">{naira(lowestPlan)}</span> a month.
              </p>
              <div className="mt-10 flex flex-wrap items-center gap-8" data-reveal>
                <Link href="/memberships" className="btn-primary">Compare plans</Link>
                <Link href="/gift-cards" className="link-line text-forest">Or give a gift card</Link>
              </div>
            </div>
          </div>
        </section>
      )}

      {/* ── 10. Shop ────────────────────────────────────────────── */}
      {products.length > 0 && (
        <section className="container-page pt-32 sm:pt-44" aria-labelledby="shop">
          <SectionHeading
            eyebrow="Rejuvenating Botanicals"
            title={<span id="shop">Take the spa <em>home</em></span>}
            intro="Small-batch skincare and body care with shea, baobab and moringa — chosen by our therapists, delivered across Nigeria."
            action={<Link href="/shop" className="link-line shrink-0 text-forest">Visit the shop</Link>}
          />
          <div className="mt-16 grid grid-cols-2 gap-x-5 gap-y-14 lg:grid-cols-4 lg:gap-x-8">
            {products.map((p, i) => <div key={p.id} data-reveal data-reveal-delay={i * 90}><ProductCard product={p} /></div>)}
          </div>
        </section>
      )}

      {/* ── 11. Kind words ──────────────────────────────────────── */}
      {testimonials.length > 0 && (
        <section className="container-page pt-32 sm:pt-44" aria-labelledby="kind-words">
          <SectionHeading eyebrow="Kind words" title={<span id="kind-words">From our <em>guests</em></span>} />
          <div className="mt-16">
            <Carousel label="Guest reviews" itemClass="w-[88%] sm:w-[60%] lg:w-[40%]">
              {testimonials.map((t) => (
                <figure key={t.id} className="flex h-full flex-col border-t border-ink/15 pt-8">
                  <Stars value={t.rating ?? 5} size={12} />
                  <blockquote className="mt-6 flex-1 font-display text-[1.75rem] font-light leading-[1.3] text-forest">“{t.quote}”</blockquote>
                  <figcaption className="mt-8 text-[0.7rem] uppercase tracking-[0.22em] text-stone">
                    <span className="text-ink">{t.name}</span>{t.detail && <> · {t.detail}</>}
                  </figcaption>
                </figure>
              ))}
            </Carousel>
          </div>
        </section>
      )}

      {/* ── 12. Journal ─────────────────────────────────────────── */}
      {posts.length > 0 && (
        <section className="container-page pt-32 sm:pt-44" aria-labelledby="journal">
          <SectionHeading
            eyebrow="The journal"
            title={<span id="journal">Notes on skin, rest <em>& wellbeing</em></span>}
            action={<Link href="/blog" className="link-line shrink-0 text-forest">All articles</Link>}
          />
          <div className="mt-16 grid gap-14 md:grid-cols-3 md:gap-8">
            {posts.map((p, i) => <div key={p.id} className="flex" data-reveal data-reveal-delay={i * 120}><PostCard post={p} /></div>)}
          </div>
        </section>
      )}

      {/* ── 13. Inside the spa ──────────────────────────────────── */}
      {gallery.length > 0 && (
        <section className="pt-32 sm:pt-44" aria-labelledby="inside">
          <div className="container-page flex flex-wrap items-end justify-between gap-6">
            <h2 id="inside" className="display-md text-forest" data-reveal>Inside <em>the spa</em></h2>
            <div className="flex gap-8" data-reveal>
              <Link href="/about/gallery" className="link-line text-forest">Gallery</Link>
              {site.socials.instagram && (
                <a href={site.socials.instagram} target="_blank" rel="noopener noreferrer" className="link-line text-forest"><Instagram className="h-3.5 w-3.5" aria-hidden />Instagram</a>
              )}
            </div>
          </div>
          <ul className="no-scrollbar mt-12 flex gap-3 overflow-x-auto px-5 sm:gap-4 sm:px-8 lg:px-12">
            {gallery.map((g, i) => (
              <li key={g.id} className={`zoom-frame relative shrink-0 overflow-hidden bg-linen ${i % 2 ? "aspect-[3/4] w-[58vw] sm:w-[26vw] lg:w-[19vw]" : "aspect-[4/5] w-[66vw] sm:w-[30vw] lg:w-[22vw]"} ${i % 3 === 1 ? "mt-12" : ""}`} data-reveal="fade" data-reveal-delay={i * 80}>
                <Image src={g.src} alt={g.alt} fill sizes="(min-width:1024px) 22vw, 60vw" className="object-cover" />
              </li>
            ))}
          </ul>
        </section>
      )}

      {/* ── 14. Visit ───────────────────────────────────────────── */}
      <section className="container-page pt-32 sm:pt-44" aria-labelledby="visit">
        <div className="grid gap-14 lg:grid-cols-2 lg:gap-20">
          <div>
            <p className="eyebrow" data-reveal>Visit</p>
            <h2 id="visit" className="display-md mt-6 text-forest" data-reveal>Find your calm <em>in Lekki.</em></h2>
            <dl className="mt-12 divide-y divide-ink/10 border-y border-ink/10 text-[15px]" data-reveal>
              <div className="grid gap-2 py-5 sm:grid-cols-[10rem_1fr]">
                <dt className="eyebrow-plain">Address</dt>
                <dd>{site.branch.address}, {site.branch.city}<br /><span className="text-stone">Free, secure parking on site</span></dd>
              </div>
              <div className="grid gap-2 py-5 sm:grid-cols-[10rem_1fr]">
                <dt className="eyebrow-plain">Hours</dt>
                <dd className="space-y-1">{site.hoursRows.map((r) => <p key={r.days} className="flex justify-between gap-6"><span className="text-stone">{r.days}</span><span>{r.hours}</span></p>)}</dd>
              </div>
              <div className="grid gap-2 py-5 sm:grid-cols-[10rem_1fr]">
                <dt className="eyebrow-plain">Contact</dt>
                <dd><a href={`tel:${site.branch.phone}`} className="hover:text-clay">{site.phoneDisplay}</a><br /><a href={site.whatsappUrl} target="_blank" rel="noopener noreferrer" className="hover:text-clay">WhatsApp us</a></dd>
              </div>
            </dl>
            <div className="mt-10 flex flex-wrap items-center gap-8" data-reveal>
              <Link href="/book" className="btn-primary">Book a treatment</Link>
              <a href={site.mapUrl} target="_blank" rel="noopener noreferrer" className="link-line text-forest">Directions <ArrowUpRight className="h-3.5 w-3.5" aria-hidden /></a>
            </div>
          </div>
          <div className="relative min-h-[420px] overflow-hidden bg-linen" data-reveal="image">
            <iframe title="Map showing Rejuvenating Spa in Lekki Phase 1" src={site.mapEmbed} className="absolute inset-0 h-full w-full border-0 grayscale contrast-[0.9] sepia-[0.15]" loading="lazy" referrerPolicy="no-referrer-when-downgrade" />
          </div>
        </div>
      </section>
    </>
  );
}
