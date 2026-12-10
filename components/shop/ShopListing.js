import Link from "next/link";
import { getProducts, getProductCategories } from "@/lib/catalog";
import { ProductCard } from "@/components/cards";
import { EmptyState } from "@/components/ui";
import { PackageSearch } from "lucide-react";

const CONCERNS = [["hyperpigmentation", "Dark marks"], ["dryness", "Dryness"], ["acne", "Breakouts"], ["dullness", "Dullness"], ["ageing", "Ageing"], ["sensitivity", "Sensitivity"]];
const SORTS = [["featured", "Featured"], ["new", "Newest"], ["price-asc", "Price: low to high"], ["price-desc", "Price: high to low"]];

export default async function ShopListing({ category, searchParams }) {
  const { concern, sort = "featured", q, recommended } = searchParams;
  const [products, categories] = await Promise.all([getProducts({ category, concern, sort, q, recommended: recommended === "1" }), getProductCategories()]);
  const base = category ? `/shop/c/${category}` : "/shop";
  const href = (patch) => {
    const p = new URLSearchParams(Object.entries({ concern, sort, q, recommended, ...patch }).filter(([, v]) => v && v !== "featured"));
    const s = p.toString();
    return s ? `${base}?${s}` : base;
  };

  return (
    <div className="container-page grid gap-10 py-12 lg:grid-cols-[230px_1fr]">
      <aside className="space-y-8" aria-label="Filters">
        <form action={base} className="relative">
          <label htmlFor="shop-q" className="sr-only">Search products</label>
          <input id="shop-q" name="q" defaultValue={q} placeholder="Search products" className="field py-2.5" />
        </form>
        <nav aria-label="Categories">
          <p className="eyebrow mb-3">Category</p>
          <ul className="space-y-1 text-[15px]">
            <li><Link href="/shop" className={`block rounded-lg px-3 py-1.5 ${!category ? "bg-mist font-semibold text-forest" : "hover:bg-linen"}`}>All products</Link></li>
            {categories.map((c) => (
              <li key={c.slug}><Link href={`/shop/c/${c.slug}`} className={`flex justify-between rounded-lg px-3 py-1.5 ${category === c.slug ? "bg-mist font-semibold text-forest" : "hover:bg-linen"}`}>{c.name}<span className="text-xs text-stone">{c._count.products}</span></Link></li>
            ))}
          </ul>
        </nav>
        <div>
          <p className="eyebrow mb-3">Skin concern</p>
          <div className="flex flex-wrap gap-2">
            {CONCERNS.map(([v, label]) => (
              <Link key={v} href={href({ concern: concern === v ? undefined : v })} scroll={false} className={`chip text-xs ${concern === v ? "chip-active" : ""}`} aria-pressed={concern === v}>{label}</Link>
            ))}
          </div>
        </div>
        <Link href={href({ recommended: recommended === "1" ? undefined : "1" })} scroll={false} className={`chip text-xs ${recommended === "1" ? "chip-active" : ""}`}>Therapist picks only</Link>
      </aside>
      <div>
        <div className="mb-6 flex flex-wrap items-center justify-between gap-3">
          <p className="text-sm text-stone">{products.length} product{products.length === 1 ? "" : "s"}{q && <> for “{q}”</>}</p>
          <div className="flex flex-wrap gap-1.5" aria-label="Sort">
            {SORTS.map(([v, label]) => (
              <Link key={v} href={href({ sort: v })} scroll={false} className={`rounded-full px-3 py-1.5 text-xs font-medium ${sort === v ? "bg-forest text-cream" : "text-stone hover:bg-linen"}`}>{label}</Link>
            ))}
          </div>
        </div>
        {products.length ? (
          <div className="grid grid-cols-2 gap-x-5 gap-y-10 md:grid-cols-3">
            {products.map((p, i) => <ProductCard key={p.id} product={p} priority={i < 3} />)}
          </div>
        ) : (
          <EmptyState icon={PackageSearch} title="Nothing matches yet" action={<Link href="/shop" className="btn-outline">Clear filters</Link>}>Try a different concern or category.</EmptyState>
        )}
      </div>
    </div>
  );
}
