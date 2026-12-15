import Link from "next/link";
import { notFound } from "next/navigation";
import { Truck, Store, RotateCcw, Sparkles, Check, Lock } from "lucide-react";
import { getProduct, getRelatedProducts, ratingSummary } from "@/lib/catalog";
import { getRules } from "@/lib/settings";
import { naira } from "@/lib/money";
import { Breadcrumbs, Stars } from "@/components/ui";
import { ProductCard } from "@/components/cards";
import ProductGallery from "@/components/shop/ProductGallery";
import ProductBuyBox from "@/components/shop/ProductBuyBox";
import { fmtDateShort } from "@/lib/time";
import { JsonLd, abs } from "@/lib/seo";

export const revalidate = 120;

export async function generateMetadata({ params }) {
  const { slug } = await params;
  const p = await getProduct(slug);
  if (!p) return {};
  return {
    title: `${p.name}${p.size ? ` (${p.size})` : ""}`,
    description: `${p.tagline ?? ""} ${p.description}`.slice(0, 158),
    alternates: { canonical: `/shop/${p.slug}` },
    openGraph: { images: p.images[0] ? [{ url: p.images[0] }] : undefined },
  };
}

export default async function ProductPage({ params }) {
  const { slug } = await params;
  const product = await getProduct(slug);
  if (!product) notFound();
  const [related, rating, rules] = await Promise.all([getRelatedProducts(product), ratingSummary({ productId: product.id }), getRules()]);
  const save = product.compareAt > product.price ? product.compareAt - product.price : 0;
  const savePct = save ? Math.round((save / product.compareAt) * 100) : 0;
  const freeOver = rules.order?.freeDeliveryOver ?? 0;
  const skin = product.skinTypes.includes("all") ? ["All skin types"] : product.skinTypes.map((s) => `${s[0].toUpperCase()}${s.slice(1)} skin`);
  const details = [["Why you’ll love it", product.description], ["How to use", product.howToUse], ["Ingredients", product.ingredients]].filter(([, v]) => v);

  return (
    <>
      <div className="container-page pt-8 sm:pt-10">
        <Breadcrumbs items={[{ name: "Shop", href: "/shop" }, ...(product.category ? [{ name: product.category.name, href: `/shop/c/${product.category.slug}` }] : []), { name: product.name, href: `/shop/${product.slug}` }]} />
        <div className="mt-6 grid gap-10 sm:mt-8 lg:grid-cols-[1.1fr_1fr] lg:gap-20">
          <ProductGallery images={product.images} name={product.name} />
          <div className="lg:pt-2">
            <p className="eyebrow-plain">{product.brand}</p>
            <h1 className="mt-3 font-display text-[2.4rem] leading-[1.02] text-ink sm:text-[3.2rem]">{product.name}</h1>
            {product.tagline && <p className="mt-3 text-lg text-stone">{product.tagline}</p>}

            <div className="mt-5 flex flex-wrap items-center gap-x-5 gap-y-2 text-sm">
              {rating.count > 0 ? (
                <a href="#reviews" className="inline-flex items-center gap-2"><Stars value={rating.average} /><span className="font-medium">{rating.average.toFixed(1)}</span><span className="text-stone underline underline-offset-4">{rating.count} review{rating.count === 1 ? "" : "s"}</span></a>
              ) : null}
              {product.therapistRecommended && <span className="inline-flex items-center gap-1.5 text-clay"><Sparkles className="h-3.5 w-3.5" aria-hidden />Therapist recommended</span>}
            </div>

            <div className="mt-7 flex flex-wrap items-baseline gap-x-4 gap-y-2 border-t border-ink/10 pt-6">
              <span className="font-display text-[2.6rem] leading-none tabular-nums text-ink">{naira(product.price)}</span>
              {save > 0 && (
                <>
                  <s className="text-lg text-stone">{naira(product.compareAt)}</s>
                  <span className="bg-clay px-2.5 py-1 text-[0.62rem] font-medium uppercase tracking-[0.16em] text-white">Save {savePct}%</span>
                </>
              )}
              {product.size && <span className="text-sm text-stone">· {product.size}</span>}
            </div>

            <ul className="mt-5 flex flex-wrap gap-2">
              {skin.map((s) => <li key={s} className="border border-ink/15 px-3 py-1.5 text-xs text-ink/80">{s}</li>)}
            </ul>

            <ProductBuyBox productId={product.id} inStock={product.inStock} onHand={product.onHand} name={product.name} price={product.price} image={product.images[0]} />

            <ul className="mt-8 divide-y divide-ink/10 border-y border-ink/10 text-sm">
              <li className="flex items-start gap-4 py-4"><Truck className="mt-0.5 h-5 w-5 shrink-0 text-clay" strokeWidth={1.3} aria-hidden /><span><span className="font-medium text-ink">Abuja delivery in 1 to 2 days</span><br /><span className="text-stone">{freeOver ? `Free on orders over ${naira(freeOver)}` : "Delivery fee shown at checkout"}</span></span></li>
              <li className="flex items-start gap-4 py-4"><Store className="mt-0.5 h-5 w-5 shrink-0 text-clay" strokeWidth={1.3} aria-hidden /><span><span className="font-medium text-ink">Free pickup at the spa</span><br /><span className="text-stone">Collect from the spa in Abuja</span></span></li>
              <li className="flex items-start gap-4 py-4"><RotateCcw className="mt-0.5 h-5 w-5 shrink-0 text-clay" strokeWidth={1.3} aria-hidden /><span><span className="font-medium text-ink">14 day returns</span><br /><Link href="/policies/refund-policy" className="text-stone underline underline-offset-4">Unopened items, see the policy</Link></span></li>
              <li className="flex items-start gap-4 py-4"><Lock className="mt-0.5 h-5 w-5 shrink-0 text-clay" strokeWidth={1.3} aria-hidden /><span><span className="font-medium text-ink">Secure checkout</span><br /><span className="text-stone">Cards, bank transfer and USSD via Paystack</span></span></li>
            </ul>

            <div className="mt-8 border-b border-ink/10">
              {details.map(([title, body], i) => (
                <details key={title} className="group border-t border-ink/10" open={i === 0}>
                  <summary className="flex cursor-pointer list-none items-center justify-between py-5 font-display text-[1.35rem] text-ink [&::-webkit-details-marker]:hidden">
                    {title}<span className="text-xl font-light text-clay transition duration-300 group-open:rotate-45" aria-hidden>+</span>
                  </summary>
                  <p className="pb-6 text-[15px] leading-relaxed text-stone">{body}</p>
                </details>
              ))}
            </div>
          </div>
        </div>
      </div>

      <section id="reviews" className="mt-24 scroll-mt-28 bg-linen/60 py-20 sm:mt-32 sm:py-28">
        <div className="container-page">
          <div className="flex flex-wrap items-end justify-between gap-6">
            <div>
              <p className="eyebrow">Reviews</p>
              <h2 className="display-md mt-5 text-ink">What customers <em>say</em></h2>
            </div>
            {rating.count > 0 && (
              <div className="flex items-center gap-5">
                <span className="font-display text-6xl text-ink">{rating.average.toFixed(1)}</span>
                <span className="text-sm text-stone"><Stars value={rating.average} /><br />{rating.count} review{rating.count === 1 ? "" : "s"}</span>
              </div>
            )}
          </div>
          {product.reviews.length ? (
            <ul className="mt-12 grid gap-px bg-ink/10 md:grid-cols-2">
              {product.reviews.map((r) => (
                <li key={r.id} className="flex flex-col bg-cream p-8 sm:p-10">
                  <Stars value={r.rating} />
                  <p className="mt-4 flex-1 text-[15px] leading-relaxed text-ink/85">{r.comment}</p>
                  <p className="mt-6 flex flex-wrap items-center gap-x-3 gap-y-1 text-[0.7rem] uppercase tracking-[0.18em] text-stone">
                    <span className="text-ink">{r.authorName}</span><span>{fmtDateShort(r.createdAt)}</span>
                    {r.verified && <span className="inline-flex items-center gap-1 text-success"><Check className="h-3 w-3" aria-hidden />Verified purchase</span>}
                  </p>
                </li>
              ))}
            </ul>
          ) : (
            <p className="mt-10 border-t border-ink/10 pt-8 text-stone">No reviews yet. Bought it? We’d love to hear how you get on.</p>
          )}
        </div>
      </section>

      {related.length > 0 && (
        <section className="container-page py-20 sm:py-28">
          <div className="flex flex-wrap items-end justify-between gap-4">
            <div><p className="eyebrow">Pairs well with</p><h2 className="display-md mt-5 text-ink">Complete the <em>routine</em></h2></div>
            <Link href="/shop" className="link-line text-ink">Shop all</Link>
          </div>
          <div className="mt-12 grid grid-cols-2 gap-x-4 gap-y-12 sm:gap-x-6 lg:grid-cols-4">{related.map((p) => <ProductCard key={p.id} product={p} />)}</div>
        </section>
      )}

      <JsonLd
        data={{
          "@context": "https://schema.org",
          "@type": "Product",
          name: product.name,
          description: product.description,
          image: product.images,
          sku: product.sku,
          brand: { "@type": "Brand", name: product.brand },
          offers: {
            "@type": "Offer",
            price: product.price,
            priceCurrency: "NGN",
            availability: product.inStock ? "https://schema.org/InStock" : "https://schema.org/OutOfStock",
            url: abs(`/shop/${product.slug}`),
          },
          aggregateRating: rating.count ? { "@type": "AggregateRating", ratingValue: rating.average.toFixed(1), reviewCount: rating.count } : undefined,
        }}
      />
    </>
  );
}
