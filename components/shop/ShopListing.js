import Link from "next/link";
import { getProducts, getProductCategories } from "@/lib/catalog";
import { ProductCard } from "@/components/cards";
import { EmptyState } from "@/components/ui";
import { PackageSearch, SlidersHorizontal, Search } from "lucide-react";
import { PRODUCT_LINES } from "@/lib/branches";

const CONCERNS = [["hyperpigmentation", "Dark marks"], ["dryness", "Dryness"], ["acne", "Breakouts"], ["dullness", "Dullness"], ["ageing", "Ageing"], ["sensitivity", "Sensitivity"], ["skin-infections", "Scabs & infections"]];
const SORTS = [["featured", "Featured"], ["new", "Newest"], ["price-asc", "Price: low to high"], ["price-desc", "Price: high to low"]];

export default async function ShopListing({ category, searchParams }) {
  const { concern, sort = "featured", q, recommended } = searchParams;
  const line = PRODUCT_LINES.some((l) => l.slug === searchParams.line) ? searchParams.line : undefined;
  const [products, categories] = await Promise.all([getProducts({ category, concern, line, sort, q, recommended: recommended === "1" }), getProductCategories()]);
  const base = category ? `/shop/c/${category}` : "/shop";
  const href = (patch) => {
    const p = new URLSearchParams(Object.entries({ line, concern, sort, q, recommended, ...patch }).filter(([, v]) => v && v !== "featured"));
    const s = p.toString();
    return s ? `${base}?${s}` : base;
  };
  const activeCount = [line, concern, q, recommended === "1" ? 1 : null].filter(Boolean).length;
  const total = categories.reduce((n, c) => n + c._count.products, 0);

  const tab = (active) =>
    `relative flex shrink-0 items-baseline gap-1.5 whitespace-nowrap py-5 text-[0.72rem] font-medium uppercase tracking-[0.2em] transition ${
      active ? "text-ink after:absolute after:inset-x-0 after:bottom-0 after:h-px after:bg-ink" : "text-stone hover:text-ink"
    }`;

  return (
    <div className="container-page pb-24">
      <nav aria-label="Categories" className="-mx-5 overflow-x-auto border-b border-ink/10 px-5 [scrollbar-width:none] sm:mx-0 sm:px-0">
        <ul className="flex gap-8 sm:gap-10">
          <li><Link href="/shop" className={tab(!category)} aria-current={!category ? "page" : undefined}>All<sup className="text-[0.6rem] tracking-normal text-stone">{total}</sup></Link></li>
          {categories.map((c) => (
            <li key={c.slug}>
              <Link href={`/shop/c/${c.slug}`} className={tab(category === c.slug)} aria-current={category === c.slug ? "page" : undefined}>
                {c.name}<sup className="text-[0.6rem] tracking-normal text-stone">{c._count.products}</sup>
              </Link>
            </li>
          ))}
        </ul>
      </nav>

      <details className="group border-b border-ink/10" open={activeCount > 0 || undefined}>
        <summary className="flex cursor-pointer list-none items-center justify-between gap-4 py-4 [&::-webkit-details-marker]:hidden">
          <span className="text-sm text-stone">
            {products.length} product{products.length === 1 ? "" : "s"}
            {q && <> for “{q}”</>}
          </span>
          <span className="inline-flex items-center gap-2 text-[0.72rem] font-medium uppercase tracking-[0.2em] text-ink">
            <SlidersHorizontal className="h-4 w-4" strokeWidth={1.4} aria-hidden />
            Filter &amp; sort{activeCount > 0 && <span className="grid h-5 min-w-5 place-items-center bg-forest px-1 text-[0.6rem] tracking-normal text-cream">{activeCount}</span>}
          </span>
        </summary>
        <div className="grid gap-10 pb-10 pt-4 md:grid-cols-[1.2fr_1.4fr_1fr]">
          <div>
            <p className="eyebrow-plain mb-4">Search</p>
            <form action={base} className="relative">
              {sort !== "featured" && <input type="hidden" name="sort" value={sort} />}
              <label htmlFor="shop-q" className="sr-only">Search products</label>
              <input id="shop-q" name="q" defaultValue={q} placeholder="Serum, shea, candle…" className="w-full border-0 border-b border-ink/25 bg-transparent py-2.5 pr-9 text-[15px] placeholder:text-stone/60 focus:border-ink focus:outline-none" />
              <button type="submit" aria-label="Search" className="absolute right-0 top-1/2 -translate-y-1/2 p-1 text-stone hover:text-ink"><Search className="h-4 w-4" strokeWidth={1.4} /></button>
            </form>
            <Link href={href({ recommended: recommended === "1" ? undefined : "1" })} scroll={false} className={`chip mt-6 text-xs ${recommended === "1" ? "chip-active" : ""}`} aria-pressed={recommended === "1"}>Therapist picks only</Link>
            <p className="eyebrow-plain mb-4 mt-8">Made by</p>
            <div className="flex flex-wrap gap-2">
              {PRODUCT_LINES.map((l) => (
                <Link key={l.slug} href={href({ line: line === l.slug ? undefined : l.slug })} scroll={false} className={`chip text-xs ${line === l.slug ? "chip-active" : ""}`} aria-pressed={line === l.slug}>{l.label}</Link>
              ))}
            </div>
          </div>
          <div>
            <p className="eyebrow-plain mb-4">Skin concern</p>
            <div className="flex flex-wrap gap-2">
              {CONCERNS.map(([v, label]) => (
                <Link key={v} href={href({ concern: concern === v ? undefined : v })} scroll={false} className={`chip text-xs ${concern === v ? "chip-active" : ""}`} aria-pressed={concern === v}>{label}</Link>
              ))}
            </div>
          </div>
          <div>
            <p className="eyebrow-plain mb-4">Sort by</p>
            <ul className="space-y-2.5 text-[15px]">
              {SORTS.map(([v, label]) => (
                <li key={v}>
                  <Link href={href({ sort: v })} scroll={false} className={`inline-flex items-center gap-3 ${sort === v ? "text-ink" : "text-stone hover:text-ink"}`} aria-current={sort === v ? "true" : undefined}>
                    <span className={`h-1.5 w-1.5 rounded-full ${sort === v ? "bg-ink" : "bg-transparent ring-1 ring-ink/25"}`} aria-hidden />{label}
                  </Link>
                </li>
              ))}
            </ul>
            {activeCount > 0 && <Link href={base} className="link-line mt-7 text-stone">Clear all</Link>}
          </div>
        </div>
      </details>

      <div className="pt-12">
        {products.length ? (
          <div className="grid grid-cols-2 gap-x-4 gap-y-12 sm:gap-x-6 md:grid-cols-3 xl:grid-cols-4">
            {products.map((p, i) => <ProductCard key={p.id} product={p} priority={i < 4} />)}
          </div>
        ) : (
          <EmptyState icon={PackageSearch} title="Nothing matches yet" action={<Link href={base} className="btn-outline">Clear filters</Link>}>Try a different concern or category.</EmptyState>
        )}
      </div>
    </div>
  );
}
