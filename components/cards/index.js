import Link from "next/link";
import Image from "next/image";
import { ArrowUpRight, Clock, Sparkles, Star } from "lucide-react";
import { Badge, Price } from "@/components/ui";
import { fmtDuration, fmtDateShort } from "@/lib/time";
import { fromPrice } from "@/lib/pricing";
import AddToCartButton from "./AddToCartButton";

export function ServiceCard({ service, priority = false }) {
  return (
    <article className="group relative flex flex-col">
      <div className="zoom-frame relative aspect-[4/5] overflow-hidden bg-linen">
        {service.images?.[0] && (
          <Image src={service.images[0]} alt="" fill priority={priority} sizes="(min-width:1024px) 25vw, (min-width:640px) 50vw, 100vw" className="object-cover" />
        )}
        <div className="absolute inset-0 bg-forest-deep/0 transition duration-700 group-hover:bg-forest-deep/10" />
      </div>
      <div className="flex flex-1 flex-col pt-6">
        {service.category && <p className="eyebrow-plain">{service.category.name}</p>}
        <h3 className="mt-3 text-[1.75rem] font-light leading-[1.1] text-forest">
          <Link href={`/treatments/${service.slug}`} className="after:absolute after:inset-0">{service.name}</Link>
        </h3>
        {service.tagline && <p className="mt-2 line-clamp-2 text-[15px] text-stone">{service.tagline}</p>}
        <div className="mt-auto flex items-center justify-between border-t border-ink/10 pt-4 text-sm">
          <span className="inline-flex items-center gap-1.5 text-stone"><Clock className="h-3.5 w-3.5" strokeWidth={1.4} aria-hidden />{fmtDuration(service.durationMin)}</span>
          <Price amount={fromPrice(service)} from={Array.isArray(service.priceRules) && service.priceRules.length > 0} />
        </div>
      </div>
    </article>
  );
}

/**
 * A treatment card built to convert: real rating and real popularity on the
 * photo, price and time up front, and a one-tap Book next to Details.
 */
export function ServiceSellCard({ service, stats, flag, priority = false }) {
  const rated = stats?.reviews >= 3;
  const booked = stats?.booked30 >= 5 ? stats.booked30 : null;
  const hasRules = Array.isArray(service.priceRules) && service.priceRules.length > 0;
  return (
    <article className="group relative flex h-full flex-col bg-paper ring-1 ring-ink/[0.06] transition duration-500 hover:shadow-lift">
      <div className="zoom-frame relative aspect-[4/5] overflow-hidden bg-linen">
        {service.images?.[0] && (
          <Image src={service.images[0]} alt="" fill priority={priority} sizes="(min-width:1024px) 25vw, (min-width:640px) 45vw, 85vw" className="object-cover" />
        )}
        <div className="absolute inset-x-0 top-0 flex flex-wrap gap-1.5 p-3">
          {flag && <span className="bg-clay px-2.5 py-1 text-[0.6rem] font-medium uppercase tracking-[0.18em] text-white">{flag}</span>}
          {booked && <span className="bg-paper/95 px-2.5 py-1 text-[0.6rem] font-medium uppercase tracking-[0.18em] text-ink backdrop-blur">Booked {booked}× this month</span>}
        </div>
        {rated && (
          <span className="absolute bottom-3 left-3 inline-flex items-center gap-1.5 bg-ink/70 px-2.5 py-1 text-xs text-white backdrop-blur">
            <Star className="h-3 w-3 fill-[#e2b66b] text-[#e2b66b]" aria-hidden />{stats.rating.toFixed(1)}<span className="text-white/70">({stats.reviews})</span>
          </span>
        )}
      </div>
      <div className="flex flex-1 flex-col p-5 sm:p-6">
        {service.category && <p className="eyebrow-plain text-[0.62rem]">{service.category.name}</p>}
        <h3 className="mt-2 text-[1.6rem] leading-[1.1] text-ink">
          <Link href={`/treatments/${service.slug}`} className="after:absolute after:inset-0">{service.name}</Link>
        </h3>
        {service.tagline && <p className="mt-2 line-clamp-2 text-[14px] leading-snug text-stone">{service.tagline}</p>}
        <div className="mt-auto pt-5">
          <div className="flex items-baseline justify-between gap-3 border-t border-ink/10 pt-4 text-sm">
            <span className="inline-flex items-center gap-1.5 text-stone"><Clock className="h-3.5 w-3.5" strokeWidth={1.4} aria-hidden />{fmtDuration(service.durationMin)}</span>
            <Price amount={fromPrice(service)} from={hasRules} className="text-[15px]" />
          </div>
          {service.onlineBookable !== false && (
            <Link href={`/book?service=${service.slug}`} className="btn-primary btn-sm relative z-10 mt-4 w-full">Book now</Link>
          )}
        </div>
      </div>
    </article>
  );
}

/** A line on the treatment menu: name, a dotted leader, the price. */
export function ServiceRow({ service }) {
  return (
    <div className="group grid gap-5 py-8 sm:grid-cols-[128px_1fr] sm:gap-8" data-reveal>
      <Link href={`/treatments/${service.slug}`} className="zoom-frame relative hidden aspect-[4/5] overflow-hidden bg-linen sm:block" tabIndex={-1} aria-hidden>
        {service.images?.[0] && <Image src={service.images[0]} alt="" fill sizes="128px" className="object-cover" />}
      </Link>
      <div className="flex min-w-0 flex-col">
        <div className="flex items-baseline gap-4">
          <h3 className="text-[1.75rem] font-light leading-tight text-forest sm:text-[2rem]"><Link href={`/treatments/${service.slug}`} className="transition group-hover:italic">{service.name}</Link></h3>
          <span className="mb-2 hidden flex-1 border-b border-dotted border-ink/25 sm:block" aria-hidden />
          <span className="ml-auto shrink-0 sm:ml-0"><Price amount={fromPrice(service)} from={Array.isArray(service.priceRules) && service.priceRules.length > 0} /></span>
        </div>
        <p className="mt-2 max-w-2xl text-[15px] leading-relaxed text-stone">{service.tagline ?? service.description}</p>
        <div className="mt-5 flex flex-wrap items-center gap-x-7 gap-y-3">
          <span className="inline-flex items-center gap-1.5 text-[0.7rem] uppercase tracking-[0.2em] text-stone"><Clock className="h-3.5 w-3.5" strokeWidth={1.4} aria-hidden />{fmtDuration(service.durationMin)}</span>
          {service.onlineBookable ? (
            <Link href={`/book?service=${service.slug}`} className="link-line text-forest">Book</Link>
          ) : (
            <Link href="/contact" className="link-line text-forest">Enquire</Link>
          )}
          <Link href={`/treatments/${service.slug}`} className="link-line text-stone">Details</Link>
        </div>
      </div>
    </div>
  );
}

export function ProductCard({ product, priority = false }) {
  return (
    <article className="group relative flex flex-col">
      <div className="zoom-frame relative aspect-[4/5] overflow-hidden bg-linen">
        {product.images?.[0] && (
          <Image src={product.images[0]} alt={product.name} fill priority={priority} sizes="(min-width:1024px) 25vw, 50vw" className={`object-cover ${product.inStock === false ? "opacity-70 grayscale-[30%]" : ""}`} />
        )}
        <div className="absolute left-3 top-3 flex flex-col items-start gap-1.5">
          {product.therapistRecommended && <Badge tone="light"><Sparkles className="h-3 w-3" aria-hidden />Therapist pick</Badge>}
          {product.inStock === false && <Badge tone="dark">Sold out</Badge>}
          {product.lowStock && <Badge tone="clay">Only {product.onHand} left</Badge>}
        </div>
        {product.inStock !== false && (
          <div className="absolute inset-x-3 bottom-3 translate-y-2 opacity-0 transition duration-300 group-hover:translate-y-0 group-hover:opacity-100 group-focus-within:translate-y-0 group-focus-within:opacity-100 max-md:hidden">
            <AddToCartButton productId={product.id} className="btn-light w-full shadow-soft relative z-10" />
          </div>
        )}
      </div>
      <div className="mt-5 flex flex-1 flex-col">
        <p className="eyebrow-plain hidden truncate text-stone sm:block">{product.brand}</p>
        <h3 className="mt-2 text-[1.45rem] font-light leading-[1.15] text-forest">
          <Link href={`/shop/${product.slug}`} className="after:absolute after:inset-0">{product.name}</Link>
        </h3>
        <div className="mt-1.5 flex items-center gap-2 text-sm">
          <Price amount={product.price} compareAt={product.compareAt} />
          {product.size && <span className="text-xs text-stone">· {product.size}</span>}
        </div>
      </div>
    </article>
  );
}

export function PackageCard({ pkg, action }) {
  return (
    <article id={pkg.slug} className="group flex scroll-mt-28 flex-col gap-8 md:flex-row md:gap-14" data-reveal>
      <div className="zoom-frame relative aspect-[4/5] overflow-hidden bg-linen md:w-[42%]">
        {pkg.image && <Image src={pkg.image} alt="" fill sizes="(min-width:768px) 40vw, 100vw" className="object-cover" />}
        <Badge tone="light" className="absolute left-4 top-4">{pkg.kind === "SERIES" ? "Treatment series" : pkg.guests > 1 ? `Experience for ${pkg.guests}` : "Experience"}</Badge>
      </div>
      <div className="flex flex-1 flex-col md:py-6">
        <h3 className="display-md font-light text-forest">{pkg.name}</h3>
        {pkg.tagline && <p className="mt-3 font-display text-xl italic text-stone">{pkg.tagline}</p>}
        <p className="mt-4 text-[15px] leading-relaxed text-ink/85">{pkg.description}</p>
        <ul className="mt-5 space-y-2 text-sm">
          {pkg.inclusions.map((inc) => (
            <li key={inc} className="flex gap-3 border-b border-ink/10 pb-2"><span className="mt-2.5 h-px w-4 shrink-0 bg-clay" aria-hidden />{inc}</li>
          ))}
        </ul>
        <div className="mt-auto flex flex-wrap items-center justify-between gap-4 pt-7">
          <div>
            <Price amount={pkg.price} compareAt={pkg.compareAt} className="text-xl" />
            {pkg.compareAt > pkg.price && <p className="mt-1 text-[0.66rem] uppercase tracking-[0.18em] text-clay">Save ₦{(pkg.compareAt - pkg.price).toLocaleString()}</p>}
          </div>
          {action}
        </div>
      </div>
    </article>
  );
}

export function PostCard({ post, large = false }) {
  return (
    <article className="group relative flex flex-col">
      <div className={`zoom-frame relative overflow-hidden bg-linen ${large ? "aspect-[16/10]" : "aspect-[4/3]"}`}>
        {post.coverImage && <Image src={post.coverImage} alt={post.coverAlt ?? ""} fill sizes={large ? "(min-width:1024px) 50vw, 100vw" : "(min-width:1024px) 33vw, 100vw"} className="object-cover" />}
      </div>
      <div className="mt-6 flex items-center gap-3 text-[0.66rem] uppercase tracking-[0.2em] text-stone">
        {post.category && <span className="text-sage-dark">{post.category.name}</span>}
        <span aria-hidden>·</span>
        <span>{post.readingMinutes} min read</span>
      </div>
      <h3 className={`mt-3 font-light text-forest ${large ? "text-[2.6rem] leading-[1.05]" : "text-[1.8rem] leading-[1.1]"}`}>
        <Link href={`/blog/${post.slug}`} className="after:absolute after:inset-0">{post.title}</Link>
      </h3>
      <p className="mt-2 line-clamp-2 text-[15px] text-stone">{post.excerpt}</p>
      <p className="link-line mt-5 self-start text-forest">
        Read <ArrowUpRight className="h-4 w-4 transition group-hover:-translate-y-0.5 group-hover:translate-x-0.5" aria-hidden />
      </p>
      {post.publishAt && <span className="sr-only">Published {fmtDateShort(post.publishAt)}</span>}
    </article>
  );
}
