import { notFound } from "next/navigation";
import { db } from "@/lib/db";
import { PageHero } from "@/components/ui";
import ShopListing from "@/components/shop/ShopListing";

export async function generateMetadata({ params }) {
  const { category } = await params;
  const c = await db.productCategory.findUnique({ where: { slug: category } });
  return c ? { title: `${c.name} — Shop`, description: c.description, alternates: { canonical: `/shop/c/${c.slug}` } } : {};
}

export default async function CategoryPage({ params, searchParams }) {
  const { category } = await params;
  const c = await db.productCategory.findUnique({ where: { slug: category } });
  if (!c) notFound();
  return (
    <>
      <PageHero image={c.image} crumbs={[{ name: "Shop", href: "/shop" }, { name: c.name, href: `/shop/c/${c.slug}` }]} eyebrow="Shop" title={c.name} intro={c.description} />
      <ShopListing category={c.slug} searchParams={await searchParams} />
    </>
  );
}
