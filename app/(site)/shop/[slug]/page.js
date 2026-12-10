import Link from "next/link";
import { notFound } from "next/navigation";
import { Truck, Store, RotateCcw, Sparkles, Check } from "lucide-react";
import { getProduct, getRelatedProducts, ratingSummary } from "@/lib/catalog";
import { Breadcrumbs, Price, Stars, Badge } from "@/components/ui";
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
  const [related, rating] = await Promise.all([getRelatedProducts(product), ratingSummary({ productId: product.id })]);

  return (
    <>
      <div className="container-page pt-8">
        <Breadcrumbs items={[{ name: "Shop", href: "/shop" }, ...(product.category ? [{ name: product.category.name, href: `/shop/c/${product.category.slug}` }] : []), { name: product.name, href: `/shop/${product.slug}` }]} />
        <div className="mt-8 grid gap-10 lg:grid-cols-2 lg:gap-16">
          <ProductGallery images={product.images} name={product.name} />
          <div>
            <p className="text-xs font-semibold uppercase tracking-[0.2em] text-stone">{product.brand}</p>
            <h1 className="mt-2 display-lg text-forest">{product.name}</h1>
            {product.tagline && <p className="mt-2 text-lg text-stone">{product.tagline}</p>}
            <div className="mt-4 flex flex-wrap items-center gap-4">
              <Price amount={product.price} compareAt={product.compareAt} className="text-2xl" />
              {product.size && <span className="text-sm text-stone">{product.size}</span>}
              {rating.count > 0 && <a href="#reviews" className="inline-flex items-center gap-1.5 text-sm"><Stars value={rating.average} /><span className="text-stone underline underline-offset-4">{rating.count}</span></a>}
            </div>
            <div className="mt-4 flex flex-wrap gap-2">
              {product.therapistRecommended && <Badge tone="clay"><Sparkles className="h-3 w-3" />Therapist recommended</Badge>}
              {product.skinTypes.filter((s) => s !== "all").map((s) => <Badge key={s}>{s} skin</Badge>)}
              {product.skinTypes.includes("all") && <Badge>All skin types</Badge>}
            </div>
            <p className="mt-6 text-[17px] leading-relaxed text-ink/85">{product.description}</p>

            <ProductBuyBox productId={product.id} inStock={product.inStock} onHand={product.onHand} />

            <ul className="mt-8 grid gap-3 border-t border-ink/10 pt-6 text-sm sm:grid-cols-3">
              <li className="flex gap-2"><Truck className="h-5 w-5 shrink-0 text-sage-dark" />Lagos delivery in 1–2 days</li>
              <li className="flex gap-2"><Store className="h-5 w-5 shrink-0 text-sage-dark" />Free pickup at the spa</li>
              <li className="flex gap-2"><RotateCcw className="h-5 w-5 shrink-0 text-sage-dark" /><Link href="/policies/refund-policy" className="link">14-day returns</Link></li>
            </ul>

            <div className="mt-8 divide-y divide-ink/10 border-y border-ink/10">
              {[["How to use", product.howToUse], ["Ingredients", product.ingredients]].filter(([, v]) => v).map(([title, body], i) => (
                <details key={title} className="group py-4" open={i === 0}>
                  <summary className="flex cursor-pointer list-none items-center justify-between font-semibold">{title}<span className="text-xl text-stone transition group-open:rotate-45">+</span></summary>
                  <p className="mt-3 text-[15px] leading-relaxed text-stone">{body}</p>
                </details>
              ))}
            </div>
          </div>
        </div>
      </div>

      <section id="reviews" className="container-page mt-20 scroll-mt-28">
        <h2 className="text-4xl text-forest">Reviews</h2>
        {product.reviews.length ? (
          <ul className="mt-8 grid gap-5 md:grid-cols-2">
            {product.reviews.map((r) => (
              <li key={r.id} className="card p-6">
                <div className="flex items-center justify-between"><Stars value={r.rating} /><span className="text-xs text-stone">{fmtDateShort(r.createdAt)}</span></div>
                <p className="mt-3 text-[15px] leading-relaxed">{r.comment}</p>
                <p className="mt-4 text-sm text-stone">{r.authorName}{r.verified && <span className="ml-2 inline-flex items-center gap-1 text-xs text-success"><Check className="h-3 w-3" />Verified purchase</span>}</p>
              </li>
            ))}
          </ul>
        ) : <p className="mt-4 text-stone">No reviews yet.</p>}
      </section>

      {related.length > 0 && (
        <section className="container-page mt-20">
          <h2 className="text-3xl text-forest">Complete the routine</h2>
          <div className="mt-8 grid grid-cols-2 gap-x-5 gap-y-10 lg:grid-cols-4">{related.map((p) => <ProductCard key={p.id} product={p} />)}</div>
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
