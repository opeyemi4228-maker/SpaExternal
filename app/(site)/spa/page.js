import Link from "next/link";
import Image from "next/image";
import { ArrowUpRight, ArrowRight, ShieldCheck, CalendarCheck, Lock, UserRoundCheck, Plus, Gift } from "lucide-react";
import { db } from "@/lib/db";
import { IMG } from "@/lib/images";
import { getSiteInfo, getBanners } from "@/lib/site";
import { getServiceCategories, getFeaturedProducts, getMembershipPlans, getPackages, getServiceStats } from "@/lib/catalog";
import { ServiceSellCard, ProductCard } from "@/components/cards";
import { SectionHeading, Stars } from "@/components/ui";
import { naira } from "@/lib/money";
import { lagosParts, lagosDateKey, addDaysToKey, dowOfKey } from "@/lib/time";
import { fromPrice } from "@/lib/pricing";
import { getRules } from "@/lib/settings";
import CategoryIndex from "@/components/home/CategoryIndex";
import Carousel from "@/components/home/Carousel";
import TodayAvailability from "@/components/home/TodayAvailability";
import CopyButton from "@/components/account/CopyButton";

export const revalidate = 300;
export const metadata = {
  title: "Rejuvenating Spa & Aesthetics | Massage, Facials & Body Treatments in Abuja",
  description: "The ESB Brand day spa in Abuja. Massage, scrubs, steaming, facials, waxing and skin analysis, booked online in under two minutes.",
  alternates: { canonical: "/spa" },
};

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

const WEEKDAYS = ["Sunday", "Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday"];

function upcomingDays() {
  const today = lagosDateKey();
  return [0, 1, 2].map((i) => {
    const key = addDaysToKey(today, i);
    return { key, isToday: i === 0, label: i === 0 ? "Today" : i === 1 ? "Tomorrow" : WEEKDAYS[dowOfKey(key)] };
  });
}

export default async function HomePage() {
  const [site, categories, products, plans, offers, testimonials, packages, stats, rules, faqs, welcome] = await Promise.all([
    getSiteInfo(),
    getServiceCategories(),
    getFeaturedProducts(4),
    getMembershipPlans(),
    getBanners("HOME_OFFER"),
    db.testimonial.findMany({ where: { isActive: true }, orderBy: { sort: "asc" }, take: 6 }),
    getPackages(),
    getServiceStats(),
    getRules(),
    db.faq.findMany({ where: { isActive: true }, orderBy: { sort: "asc" }, take: 5 }),
    db.promotion.findFirst({
      where: { isActive: true, firstVisitOnly: true, OR: [{ endsAt: null }, { endsAt: { gt: new Date() } }] },
      orderBy: { createdAt: "asc" },
    }),
  ]);
  const status = openStatus(site.branch);
  const services = categories.flatMap((c) => c.services.map((s) => ({ ...s, category: { name: c.name, slug: c.slug } })));

  // Most booked first (real bookings, last 30 days), then the spa's own featured order.
  const ranked = services
    .filter((s) => s.onlineBookable)
    .sort((a, b) => (stats[b.id]?.booked30 ?? 0) - (stats[a.id]?.booked30 ?? 0) || Number(b.isFeatured) - Number(a.isFeatured) || a.sort - b.sort);
  const topBooked = ranked.slice(0, 8);
  const leader = topBooked[0] && (stats[topBooked[0].id]?.booked30 ?? 0) > 0 ? topBooked[0].id : null;
  const availabilityServices = ranked.slice(0, 10).map((s) => ({ slug: s.slug, name: s.name, durationMin: s.durationMin, from: fromPrice(s) }));
  const heroImages = [
    { src: IMG.oilMassage, position: "62% 40%" },
    { src: IMG.poolLounge, position: "center" },
    { src: IMG.hotStones2, position: "center" },
  ];
  const days = upcomingDays();

  // Membership value anchor: what the monthly included treatments would cost on their own.
  const priceOf = Object.fromEntries(services.map((s) => [s.id, fromPrice(s)]));
  const plan = plans.find((p) => p.isFeatured) ?? plans[0];
  const planValue = plan ? (Array.isArray(plan.includedCredits) ? plan.includedCredits : []).reduce((t, c) => t + (priceOf[c.serviceId] ?? 0) * (c.quantity ?? 1), 0) : 0;
  const lowestPlan = plans.reduce((m, p) => (p.price < m ? p.price : m), Infinity);

  const experiences = packages.filter((p) => p.isFeatured).slice(0, 3);
  const freeHours = rules.cancellation?.freeWindowHours ?? 24;
  const deposit = rules.deposit?.onlinePercent ?? 50;

  return (
    <>
      {/* ── 1. Hero: promise, proof, action ─────────────────────── */}
      <section data-hero data-home-hero className="relative isolate flex min-h-[calc(100svh-3.5rem)] flex-col overflow-hidden bg-forest-deep text-cream lg:min-h-[100svh]">
        {/* One still photograph: a calm, steady first impression. */}
        <Image src={heroImages[0].src} alt="" fill priority sizes="100vw" style={{ objectPosition: heroImages[0].position }} className="-z-20 object-cover" />
        {/* Legibility: dark where the words are, clear where the photograph is */}
        <div className="absolute inset-0 -z-10 bg-gradient-to-t from-forest-deep via-forest-deep/60 to-forest-deep/55 lg:via-forest-deep/10 lg:to-forest-deep/50" />
        <div className="absolute inset-0 -z-10 hidden bg-gradient-to-r from-forest-deep/85 via-forest-deep/35 to-transparent lg:block" />
        <div className="grain absolute inset-0 -z-10" />

        <div className="container-page flex flex-1 flex-col pb-20 pt-10 sm:pb-14 lg:pb-12 lg:pt-8">
          <div className="mt-auto grid items-end gap-10 lg:grid-cols-[minmax(0,1fr)_25rem] lg:gap-14 xl:grid-cols-[minmax(0,1fr)_27rem] xl:gap-20">
            <div className="max-w-[46rem]">
              <p className="eyebrow animate-fade-up text-[#e9c39e]">ESB Brand · Rejuvenating Spa &amp; Aesthetics</p>
              <h1 className="display-hero mt-5 animate-fade-up text-balance [animation-delay:120ms]">
                Leave lighter <span className="whitespace-nowrap">than <em className="text-[#f0d2b4]">you arrived.</em></span>
              </h1>
              <p className="mt-6 max-w-[34rem] animate-fade-up text-base leading-relaxed text-cream/85 [animation-delay:220ms] sm:text-[17px]">
                Massages, facials and body rituals by certified therapists. See real open times, choose your therapist and book in under two minutes.
              </p>
              <div className="mt-8 flex animate-fade-up flex-col gap-3 [animation-delay:320ms] sm:flex-row sm:flex-wrap sm:items-center">
                <Link href="/book" className="btn-primary px-8 py-4">Book a treatment <ArrowRight className="h-4 w-4" aria-hidden /></Link>
                <Link href="/treatments" className="btn-ghost-light px-7 py-4">Menu &amp; prices</Link>
              </div>
              <ul className="mt-8 flex animate-fade-up flex-wrap items-center gap-x-6 gap-y-2.5 text-[13px] text-cream/80 [animation-delay:420ms]">
                {site.rating && (
                  <li>
                    <a href="#kind-words" className="inline-flex items-center gap-2 transition-colors hover:text-cream">
                      <Stars value={site.rating} size={13} />
                      <span><span className="font-medium text-cream">{site.rating}</span> from {site.reviewCount} reviews</span>
                    </a>
                  </li>
                )}
                <li className="inline-flex items-center gap-2">
                  <span className={`h-1.5 w-1.5 rounded-full ${status.open ? "bg-emerald-300 shadow-[0_0_0_3px_rgb(110_231_183/0.2)]" : "bg-sand"}`} aria-hidden />
                  {status.text}
                </li>
                <li className="inline-flex items-center gap-2"><CalendarCheck className="h-3.5 w-3.5" strokeWidth={1.5} aria-hidden />Free cancellation up to {freeHours}h before</li>
              </ul>
            </div>

            <div className="hidden animate-fade-up border border-cream/15 bg-forest-deep/70 p-7 shadow-[0_30px_80px_-30px_rgb(0_0_0/0.6)] backdrop-blur-xl [animation-delay:500ms] lg:block xl:p-8">
              <div className="flex items-baseline justify-between gap-4">
                <p className="eyebrow text-[#e9c39e]">Open times</p>
                <span className="inline-flex items-center gap-1.5 text-[11px] uppercase tracking-[0.18em] text-cream/60"><span className="h-1.5 w-1.5 rounded-full bg-emerald-300" aria-hidden />Live</span>
              </div>
              <p className="mt-3 font-display text-[1.75rem] leading-tight">Book your <em>next hour of calm</em></p>
              <div className="mt-6">
                <TodayAvailability services={availabilityServices} days={days} tone="dark" idPrefix="hero-avail" note={`Free cancellation up to ${freeHours}h`} />
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Mobile and tablet: the open-times card sits right under the hero */}
      <section className="container-page relative z-10 -mt-10 lg:hidden" aria-labelledby="open-times">
        <div className="border border-ink/10 bg-paper p-5 shadow-[0_24px_60px_-30px_rgb(31_29_26/0.45)] sm:p-8">
          <div className="flex items-baseline justify-between gap-4">
            <p className="eyebrow">Open times</p>
            <span className="inline-flex items-center gap-1.5 text-[11px] uppercase tracking-[0.18em] text-stone"><span className="h-1.5 w-1.5 rounded-full bg-emerald-500" aria-hidden />Live</span>
          </div>
          <h2 id="open-times" className="mt-3 font-display text-[1.9rem] leading-tight text-ink">Book your <em>next hour of calm</em></h2>
          <div className="mt-5"><TodayAvailability services={availabilityServices} days={days} idPrefix="mobile-avail" note={`Free cancellation up to ${freeHours}h`} /></div>
        </div>
      </section>

      {/* ── 2. Reasons to trust, at a glance ────────────────────── */}
      <section className="border-b border-ink/10 bg-paper" aria-label="Why guests book with us">
        <ul className="container-page grid grid-cols-2 lg:grid-cols-4">
          {[
            [ShieldCheck, "Certified specialists", "Trained for every treatment they do"],
            [UserRoundCheck, "Choose your therapist", "By name, or female or male"],
            [CalendarCheck, "Free cancellation", `Up to ${freeHours} hours before`],
            [Lock, "Secure payment", `${deposit}% deposit via Paystack`],
          ].map(([Icon, title, text], i) => (
            <li key={title} className={`flex items-start gap-4 py-7 sm:py-9 ${i % 2 ? "pl-5 sm:pl-8" : "pr-5 sm:pr-8"} ${i < 2 ? "border-b border-ink/10 lg:border-b-0" : ""} ${i % 2 ? "border-l border-ink/10" : ""} ${i === 2 ? "lg:border-l lg:pl-8" : ""}`}>
              <Icon className="mt-0.5 h-5 w-5 shrink-0 text-clay" strokeWidth={1.3} aria-hidden />
              <span>
                <span className="block text-[0.95rem] font-medium text-ink">{title}</span>
                <span className="mt-0.5 block text-[13px] leading-snug text-stone">{text}</span>
              </span>
            </li>
          ))}
        </ul>
      </section>

      {/* ── 3. Most booked ──────────────────────────────────────── */}
      {topBooked.length > 0 && (
        <section className="container-page pt-24 sm:pt-32" aria-labelledby="popular">
          <SectionHeading
            eyebrow="Most booked"
            title={<span id="popular">Our guests’ <em>favourites</em></span>}
            intro="Not sure where to start? These are the treatments Abuja books most, each with a clear price and time."
            action={<Link href="/treatments" className="link-line shrink-0 text-ink">Full menu &amp; prices <ArrowRight className="h-3.5 w-3.5" aria-hidden /></Link>}
          />
          <div className="mt-12">
            <Carousel label="Most booked treatments" itemClass="w-[80%] sm:w-[45%] lg:w-[31%] xl:w-[23.5%]">
              {topBooked.map((s, i) => (
                <ServiceSellCard key={s.id} service={s} stats={stats[s.id]} flag={s.id === leader ? "Most booked" : null} priority={i < 2} />
              ))}
            </Carousel>
          </div>
        </section>
      )}

      {/* ── 5. First-visit offer (reciprocity) ──────────────────── */}
      {welcome && (
        <section className="container-page pt-24 sm:pt-32" aria-labelledby="welcome">
          <div className="grid overflow-hidden bg-forest text-cream lg:grid-cols-2">
            <div className="relative min-h-[300px] lg:min-h-[480px]" data-reveal="image">
              <Image src={IMG.flowerBath} alt="" fill sizes="(min-width:1024px) 50vw, 100vw" className="object-cover" />
            </div>
            <div className="flex flex-col justify-center p-8 sm:p-14">
              <p className="eyebrow text-[#e9c39e]">New here?</p>
              <h2 id="welcome" className="display-md mt-5">
                {welcome.type === "PERCENT" ? <>{welcome.value}% off</> : <>{naira(welcome.value)} off</>} <em className="text-[#f0d2b4]">your first treatment.</em>
              </h2>
              <p className="mt-5 max-w-md text-cream/80">A small welcome from us. Add the code when you pay. It works on any treatment for first time guests.</p>
              <div className="mt-8 flex flex-wrap items-center gap-x-6 gap-y-4">
                <span className="border border-dashed border-cream/40 px-5 py-3 font-mono text-lg tracking-[0.2em]">{welcome.code}</span>
                <span className="[&_button]:text-cream"><CopyButton text={welcome.code} label="Copy code" /></span>
              </div>
              <Link href="/book" className="btn-primary mt-9 self-start px-8 py-4">Book with {welcome.value}{welcome.type === "PERCENT" ? "%" : ""} off <ArrowRight className="h-4 w-4" aria-hidden /></Link>
              {welcome.endsAt && <p className="mt-4 text-xs text-cream/60">Offer ends {new Intl.DateTimeFormat("en-NG", { day: "numeric", month: "long", timeZone: "Africa/Lagos" }).format(welcome.endsAt)}.</p>}
            </div>
          </div>
        </section>
      )}

      {/* ── 6. Choose by how you want to feel ───────────────────── */}
      <section className="container-page pt-24 sm:pt-36" aria-labelledby="menu">
        <SectionHeading
          eyebrow="The menu"
          title={<span id="menu">How would you like <em>to feel?</em></span>}
          action={<Link href="/treatments" className="link-line shrink-0 text-ink">See every treatment</Link>}
        />
        <div className="mt-14">
          <CategoryIndex categories={categories.map((c) => ({ name: c.name, slug: c.slug, image: c.image, description: c.description, count: c.services.length }))} />
        </div>
      </section>

      {/* ── 7. Social proof ─────────────────────────────────────── */}
      {testimonials.length > 0 && (
        <section className="mt-24 bg-linen/70 py-24 sm:mt-36 sm:py-32" aria-labelledby="kind-words">
          <div className="container-page">
            <div className="grid gap-10 lg:grid-cols-[1fr_2fr] lg:gap-20">
              <div data-reveal>
                <p className="eyebrow">Reviews</p>
                <h2 id="kind-words" className="display-md mt-5 text-ink">Loved <em>in Abuja</em></h2>
                {site.rating && (
                  <div className="mt-10 border-t border-ink/15 pt-8">
                    <p className="font-display text-7xl leading-none text-ink">{site.rating}</p>
                    <p className="mt-3 flex items-center gap-3 text-sm text-stone"><Stars value={site.rating} />{site.reviewCount} reviews</p>
                    {site.googleReviewsUrl && (
                      <a href={site.googleReviewsUrl} target="_blank" rel="noopener noreferrer" className="link-line mt-8 text-ink">Read them on Google <ArrowUpRight className="h-3.5 w-3.5" aria-hidden /></a>
                    )}
                  </div>
                )}
              </div>
              <div className="min-w-0">
              <Carousel label="Guest reviews" itemClass="w-[88%] sm:w-[48%]">
                {testimonials.map((t) => (
                  <figure key={t.id} className="flex h-full flex-col bg-paper p-8 sm:p-10">
                    <Stars value={t.rating ?? 5} size={13} />
                    <blockquote className="mt-6 flex-1 font-display text-[1.6rem] leading-[1.3] text-ink">“{t.quote}”</blockquote>
                    <figcaption className="mt-8 flex items-center gap-3 border-t border-ink/10 pt-5">
                      <span className="grid h-10 w-10 place-items-center rounded-full bg-clay-light font-display text-lg text-clay" aria-hidden>{t.name[0]}</span>
                      <span className="text-sm"><span className="block font-medium text-ink">{t.name}</span>{t.detail && <span className="text-stone">{t.detail}</span>}</span>
                    </figcaption>
                  </figure>
                ))}
              </Carousel>
              </div>
            </div>
          </div>
        </section>
      )}

      {/* ── 8. Your first visit (removes uncertainty) ───────────── */}
      <section className="container-page pt-24 sm:pt-36" aria-labelledby="how">
        <SectionHeading eyebrow="Your first visit" title={<span id="how">Easy from the <em>first click</em></span>} align="center" />
        <ol className="mt-14 grid gap-px bg-ink/10 sm:grid-cols-2 lg:grid-cols-4">
          {[
            ["Book in two minutes", `Pick a treatment, a therapist and a time. Secure it with a ${deposit}% deposit.`],
            ["Tell us about you", "A short, private health form so your therapist can tailor the treatment safely."],
            ["Arrive a little early", "Ten minutes is perfect. Free, secure parking on site."],
            ["Plans change? No stress", `Reschedule or cancel free up to ${freeHours} hours before.`],
          ].map(([title, text], i) => (
            <li key={title} className="bg-cream p-8 sm:p-10" data-reveal data-reveal-delay={i * 100}>
              <span className="font-display text-5xl italic text-clay">{i + 1}</span>
              <p className="mt-6 font-display text-[1.6rem] leading-tight text-ink">{title}</p>
              <p className="mt-3 text-[15px] leading-relaxed text-stone">{text}</p>
            </li>
          ))}
        </ol>
        <div className="mt-12 text-center"><Link href="/book" className="btn-primary px-9 py-4">Start booking <ArrowRight className="h-4 w-4" aria-hidden /></Link></div>
      </section>

      {/* ── 9. Experiences & savings (anchoring) ────────────────── */}
      {experiences.length > 0 && (
        <section className="container-page pt-24 sm:pt-36" aria-labelledby="experiences">
          <SectionHeading
            eyebrow="Packages & experiences"
            title={<span id="experiences">More time, <em>better value</em></span>}
            intro="Treatments bundled into one seamless visit, or a series that rewards coming back, always for less than booking them separately."
            action={<Link href="/packages" className="link-line shrink-0 text-ink">All packages</Link>}
          />
          <div className="mt-12 grid gap-6 md:grid-cols-3">
            {experiences.map((p, i) => {
              const save = p.compareAt && p.compareAt > p.price ? p.compareAt - p.price : 0;
              const href = p.kind === "EXPERIENCE" ? `/book?package=${p.slug}` : "/packages";
              return (
                <Link key={p.id} href={href} className="group relative isolate flex min-h-[460px] flex-col justify-end overflow-hidden p-7 text-cream sm:p-9" data-reveal data-reveal-delay={i * 120}>
                  {p.image && <Image src={p.image} alt="" fill sizes="(min-width:768px) 33vw, 100vw" className="-z-10 object-cover transition duration-[1400ms] ease-[cubic-bezier(.22,1,.36,1)] group-hover:scale-105" />}
                  <div className="absolute inset-0 -z-10 bg-gradient-to-t from-forest-deep via-forest-deep/40 to-transparent" />
                  {save > 0 && <span className="absolute left-5 top-5 bg-clay px-3 py-1.5 text-[0.62rem] font-medium uppercase tracking-[0.18em] text-white">Save {naira(save)}</span>}
                  <p className="text-[0.66rem] uppercase tracking-[0.22em] text-cream/70">{p.guests > 1 ? `For ${p.guests}` : p.kind === "SERIES" ? "Series" : "Experience"}</p>
                  <h3 className="mt-3 font-display text-[2rem] leading-tight">{p.name}</h3>
                  {p.tagline && <p className="mt-2 text-sm text-cream/80">{p.tagline}</p>}
                  <p className="mt-6 flex items-baseline gap-3 border-t border-cream/20 pt-5">
                    <span className="text-lg font-medium tabular-nums">{naira(p.price)}</span>
                    {save > 0 && <s className="text-sm text-cream/60">{naira(p.compareAt)}</s>}
                    <span className="ml-auto inline-flex items-center gap-2 text-[0.68rem] uppercase tracking-[0.2em]">{p.kind === "EXPERIENCE" ? "Book" : "View"} <ArrowRight className="h-3.5 w-3.5 transition group-hover:translate-x-1" aria-hidden /></span>
                  </p>
                </Link>
              );
            })}
          </div>
        </section>
      )}

      {/* ── 10. Membership (value anchor) ───────────────────────── */}
      {plan && (
        <section className="container-page pt-24 sm:pt-36" aria-labelledby="membership">
          <div className="grid items-center gap-12 border-y border-ink/15 py-16 lg:grid-cols-[1.1fr_1fr] lg:gap-20 lg:py-20">
            <div>
              <p className="eyebrow" data-reveal>Membership</p>
              <h2 id="membership" className="display-md mt-5 text-ink" data-reveal>Make self care a <em>habit,</em> not a treat.</h2>
              <p className="mt-6 max-w-lg text-[17px] leading-relaxed text-stone" data-reveal>
                A treatment every month, member prices on everything else and first pick of weekend times, from <span className="font-medium text-ink">{naira(lowestPlan)}</span> a month.
              </p>
              <div className="mt-9 flex flex-wrap items-center gap-6" data-reveal>
                <Link href="/memberships" className="btn-primary px-8 py-4">Compare plans</Link>
                <span className="text-sm text-stone">Pause or cancel online, any time after {plan.minTermMonths} months.</span>
              </div>
            </div>
            <div className="bg-paper p-8 ring-1 ring-ink/[0.07] sm:p-10" data-reveal>
              <p className="flex items-baseline justify-between gap-4">
                <span className="font-display text-3xl text-ink">{plan.name}</span>
                {plan.isFeatured && <span className="bg-clay-light px-2.5 py-1 text-[0.6rem] font-medium uppercase tracking-[0.18em] text-clay">Most chosen</span>}
              </p>
              <p className="mt-4 font-display text-5xl tabular-nums text-ink">{naira(plan.price)}<span className="ml-2 font-sans text-sm text-stone">/ month</span></p>
              {planValue > plan.price && (
                <p className="mt-3 text-sm text-stone">Includes <span className="font-medium text-ink">{naira(planValue)}</span> of treatments every month. You save <span className="font-medium text-clay">{naira(planValue - plan.price)}</span> before member discounts.</p>
              )}
              <ul className="mt-7 space-y-3 border-t border-ink/10 pt-6 text-[15px]">
                {plan.perks.slice(0, 4).map((perk) => (
                  <li key={perk} className="flex gap-3"><Plus className="mt-1 h-3.5 w-3.5 shrink-0 text-clay" aria-hidden />{perk}</li>
                ))}
              </ul>
            </div>
          </div>
        </section>
      )}

      {/* ── 11. Gift cards ──────────────────────────────────────── */}
      <section className="container-page pt-24 sm:pt-36" aria-labelledby="gifts">
        <div className="grid items-center gap-10 lg:grid-cols-2 lg:gap-20">
          <div className="relative aspect-[4/3] overflow-hidden bg-linen lg:order-2" data-reveal="image">
            <Image src={IMG.candle} alt="" fill sizes="(min-width:1024px) 45vw, 100vw" className="object-cover" />
          </div>
          <div>
            <p className="eyebrow" data-reveal>Gift cards</p>
            <h2 id="gifts" className="display-md mt-5 text-ink" data-reveal>The gift they’ll <em>actually use.</em></h2>
            <p className="mt-6 max-w-md text-[17px] leading-relaxed text-stone" data-reveal>
              Choose an amount and a design, add a message, and we deliver it by WhatsApp or email, instantly or on the day you pick. Valid for {rules.giftCard?.validityMonths ?? 12} months on any treatment or product.
            </p>
            <div className="mt-9 flex flex-wrap items-center gap-6" data-reveal>
              <Link href="/gift-cards" className="btn-primary px-8 py-4"><Gift className="h-4 w-4" strokeWidth={1.5} aria-hidden />Send a gift card</Link>
              <Link href="/packages" className="link-line text-ink">Or gift an experience</Link>
            </div>
          </div>
        </div>
      </section>

      {/* ── 12. Shop ────────────────────────────────────────────── */}
      {products.length > 0 && (
        <section className="container-page pt-24 sm:pt-36" aria-labelledby="shop">
          <SectionHeading
            eyebrow="The ESB Brand shop"
            title={<span id="shop">Take the spa <em>home</em></span>}
            intro={`Skincare and body care chosen by our therapists. Delivered across Abuja in 1 to 2 days, free over ${naira(rules.order?.freeDeliveryOver ?? 100000)}.`}
            action={<Link href="/shop" className="link-line shrink-0 text-ink">Shop all</Link>}
          />
          <div className="mt-12 grid grid-cols-2 gap-x-4 gap-y-12 sm:gap-x-6 lg:grid-cols-4">
            {products.map((p, i) => <div key={p.id} data-reveal data-reveal-delay={i * 90}><ProductCard product={p} /></div>)}
          </div>
        </section>
      )}

      {/* ── 13. Questions (objections, answered) ────────────────── */}
      {faqs.length > 0 && (
        <section className="container-page pt-24 sm:pt-36" aria-labelledby="faq">
          <div className="grid gap-10 lg:grid-cols-[1fr_2fr] lg:gap-20">
            <div>
              <p className="eyebrow" data-reveal>Good to know</p>
              <h2 id="faq" className="display-md mt-5 text-ink" data-reveal>Before <em>you book</em></h2>
              <p className="mt-5 max-w-sm text-stone" data-reveal>Still unsure? Message us and a real person will reply.</p>
              <div className="mt-8 flex flex-wrap gap-6" data-reveal>
                <a href={site.whatsappUrl} target="_blank" rel="noopener noreferrer" className="btn-dark">WhatsApp us</a>
                <Link href="/faq" className="link-line self-center text-ink">All questions</Link>
              </div>
            </div>
            <div className="border-t border-ink/15">
              {faqs.map((f) => (
                <details key={f.id} className="group border-b border-ink/10">
                  <summary className="flex cursor-pointer list-none items-center justify-between gap-6 py-6 font-display text-[1.45rem] leading-snug text-ink [&::-webkit-details-marker]:hidden">
                    {f.question}
                    <Plus className="h-4 w-4 shrink-0 text-clay transition duration-300 group-open:rotate-45" aria-hidden />
                  </summary>
                  <p className="max-w-2xl pb-7 text-[15px] leading-relaxed text-stone">{f.answer}</p>
                </details>
              ))}
            </div>
          </div>
        </section>
      )}

      {/* ── 14. Visit ───────────────────────────────────────────── */}
      <section className="container-page py-24 sm:py-36" aria-labelledby="visit">
        <div className="grid gap-14 lg:grid-cols-2 lg:gap-20">
          <div>
            <p className="eyebrow" data-reveal>Visit</p>
            <h2 id="visit" className="display-md mt-5 text-ink" data-reveal>Find your calm <em>in Abuja.</em></h2>
            <dl className="mt-10 divide-y divide-ink/10 border-y border-ink/10 text-[15px]" data-reveal>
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
              <Link href="/book" className="btn-primary px-8 py-4">Book a treatment</Link>
              <a href={site.mapUrl} target="_blank" rel="noopener noreferrer" className="link-line text-ink">Directions <ArrowUpRight className="h-3.5 w-3.5" aria-hidden /></a>
            </div>
          </div>
          <div className="relative min-h-[420px] overflow-hidden bg-linen" data-reveal="image">
            <iframe title="Map showing ESB Brand in Abuja" src={site.mapEmbed} className="absolute inset-0 h-full w-full border-0 grayscale contrast-[0.9] sepia-[0.15]" loading="lazy" referrerPolicy="no-referrer-when-downgrade" />
          </div>
        </div>
      </section>
    </>
  );
}
