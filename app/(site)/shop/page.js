import { PageHero } from "@/components/ui";
import ShopListing from "@/components/shop/ShopListing";
import { IMG } from "@/lib/images";

export const metadata = {
  title: "Shop skincare, body care & gifts",
  description: "ESB Brand skincare, body care, aromatherapy, candles and gift sets, chosen by our therapists and delivered across Nigeria, or pick up at the spa.",
  alternates: { canonical: "/shop" },
};

export default async function ShopPage({ searchParams }) {
  return (
    <>
      <PageHero image={IMG.apothecary} crumbs={[{ name: "Shop", href: "/shop" }]} eyebrow="The ESB Brand shop" title="Take the spa home" intro="Small batch skincare and body care made with shea, baobab and moringa, delivered across Abuja in 1 to 2 days, or pick up free at the spa." />
      <ShopListing searchParams={await searchParams} />
    </>
  );
}
