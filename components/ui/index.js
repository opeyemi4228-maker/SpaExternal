import Link from "next/link";
import Image from "next/image";
import { ChevronRight, Star } from "lucide-react";
import { naira } from "@/lib/money";
import { JsonLd, breadcrumbLd } from "@/lib/seo";

export function Stars({ value = 5, size = 14, className = "" }) {
  return (
    <span className={`inline-flex items-center gap-0.5 text-gold ${className}`} aria-label={`${value.toFixed ? value.toFixed(1) : value} out of 5 stars`} role="img">
      {[1, 2, 3, 4, 5].map((i) => (
        <Star key={i} width={size} height={size} strokeWidth={1.5} className={i <= Math.round(value) ? "fill-current" : "fill-transparent opacity-40"} />
      ))}
    </span>
  );
}

export function Price({ amount, compareAt, from = false, className = "" }) {
  return (
    <span className={`inline-flex items-baseline gap-2 ${className}`}>
      {from && <span className="text-xs font-medium uppercase tracking-wider text-stone">from</span>}
      <span className="font-medium tabular-nums text-ink">{naira(amount)}</span>
      {compareAt > amount && <s className="text-sm text-stone">{naira(compareAt)}</s>}
    </span>
  );
}

export function SectionHeading({ eyebrow, title, intro, align = "left", action, className = "" }) {
  const center = align === "center";
  return (
    <div className={`flex flex-col gap-8 ${center ? "items-center text-center" : "md:flex-row md:items-end md:justify-between"} ${className}`} data-reveal>
      <div className="max-w-3xl">
        {eyebrow && <p className={`eyebrow mb-5 ${center ? "before:hidden" : ""}`}>{eyebrow}</p>}
        <h2 className="display-md text-forest">{title}</h2>
        {intro && <p className={`mt-5 max-w-xl text-[17px] leading-relaxed text-stone ${center ? "mx-auto" : ""}`}>{intro}</p>}
      </div>
      {action}
    </div>
  );
}

export function Breadcrumbs({ items, tone = "dark" }) {
  const all = [{ name: "Home", href: "/" }, ...items];
  return (
    <>
      <nav aria-label="Breadcrumb" className={`text-[0.66rem] uppercase tracking-[0.2em] ${tone === "light" ? "text-cream/70" : "text-stone"}`}>
        <ol className="flex flex-wrap items-center gap-1.5">
          {all.map((it, i) => (
            <li key={it.href ?? it.name} className={`items-center gap-1.5 ${i === all.length - 1 && all.length > 2 ? "hidden sm:flex" : "flex"}`}>
              {i > 0 && <ChevronRight className="h-3 w-3 opacity-60" aria-hidden />}
              {i < all.length - 1 ? (
                <Link href={it.href} className="hover:underline">{it.name}</Link>
              ) : (
                <span aria-current="page" className="font-medium">{it.name}</span>
              )}
            </li>
          ))}
        </ol>
      </nav>
      <JsonLd data={breadcrumbLd(all)} />
    </>
  );
}

/**
 * Interior page header. With `image`: a full-bleed photographic hero that the
 * header floats over (data-hero). Without: a quiet typographic band.
 */
export function PageHero({ eyebrow, title, intro, image, crumbs = [], children }) {
  if (image) {
    return (
      <section data-hero className="relative isolate overflow-hidden bg-forest-deep text-cream">
        <Image src={image} alt="" fill priority sizes="100vw" className="-z-10 animate-ken-burns object-cover opacity-60" />
        <div className="absolute inset-0 -z-10 bg-gradient-to-t from-forest-deep via-forest-deep/35 to-forest-deep/50" />
        {/* Compact: a banner, not a second home page — the content starts near the fold. */}
        <div className="container-page flex min-h-[clamp(18rem,40svh,26rem)] flex-col justify-end pb-10 pt-10 sm:pb-14">
          {crumbs.length > 0 && <div className="animate-fade-in"><Breadcrumbs items={crumbs} tone="light" /></div>}
          {eyebrow && <p className="eyebrow mt-7 animate-fade-up text-sand">{eyebrow}</p>}
          <h1 className="display-lg mt-4 max-w-4xl animate-fade-up [animation-delay:120ms]">{title}</h1>
          {intro && <p className="mt-5 max-w-xl animate-fade-up text-base leading-relaxed text-cream/80 [animation-delay:240ms] sm:text-lg">{intro}</p>}
          {children}
        </div>
      </section>
    );
  }
  return (
    <section className="border-b border-ink/[0.07]">
      <div className="container-page pb-16 pt-12 sm:pb-20 sm:pt-16">
        {crumbs.length > 0 && <Breadcrumbs items={crumbs} />}
        {eyebrow && <p className="eyebrow mt-10">{eyebrow}</p>}
        <h1 className="display-lg mt-5 max-w-4xl animate-fade-up text-forest">{title}</h1>
        {intro && <p className="mt-7 max-w-xl animate-fade-up text-lg leading-relaxed text-stone [animation-delay:120ms]">{intro}</p>}
        {children}
      </div>
    </section>
  );
}

export function EmptyState({ icon: Icon, title, children, action }) {
  return (
    <div className="flex flex-col items-center border-y border-ink/10 px-6 py-20 text-center">
      {Icon && (
        <span className="mb-6 grid h-16 w-16 place-items-center rounded-full border border-ink/15 text-forest">
          <Icon className="h-6 w-6" strokeWidth={1.3} aria-hidden />
        </span>
      )}
      <h2 className="display-md text-forest">{title}</h2>
      {children && <div className="mt-3 max-w-md text-stone">{children}</div>}
      {action && <div className="mt-6">{action}</div>}
    </div>
  );
}

export function Badge({ children, tone = "sage", className = "" }) {
  const tones = {
    sage: "bg-mist text-forest",
    clay: "bg-clay-light text-clay",
    dark: "bg-forest text-cream",
    light: "bg-paper/90 text-forest backdrop-blur",
    warn: "bg-amber-100 text-amber-900",
    danger: "bg-red-50 text-danger",
    success: "bg-emerald-50 text-success",
  };
  return <span className={`inline-flex items-center gap-1 px-2.5 py-1 text-[0.62rem] font-medium uppercase tracking-[0.18em] ${tones[tone]} ${className}`}>{children}</span>;
}

export function Notice({ tone = "info", title, children, className = "" }) {
  const tones = {
    info: "border-forest/15 bg-mist/60 text-forest",
    warn: "border-amber-300/60 bg-amber-50 text-amber-950",
    danger: "border-danger/20 bg-red-50 text-danger",
    success: "border-success/20 bg-emerald-50 text-success",
  };
  return (
    <div role={tone === "danger" ? "alert" : "status"} className={`border-l-2 px-5 py-4 text-sm ${tones[tone]} ${className}`}>
      {title && <p className="font-semibold">{title}</p>}
      {children && <div className={title ? "mt-1 opacity-90" : ""}>{children}</div>}
    </div>
  );
}
