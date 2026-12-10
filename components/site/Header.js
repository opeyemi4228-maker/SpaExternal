import { getBanners, getSiteInfo } from "@/lib/site";
import { cartCount } from "@/lib/cart";
import { getCurrentClient } from "@/lib/session";
import { getServiceCategories } from "@/lib/catalog";
import HeaderClient from "./HeaderClient";

export default async function Header() {
  const [announcements, count, client, categories, site] = await Promise.all([
    getBanners("ANNOUNCEMENT"),
    cartCount(),
    getCurrentClient(),
    getServiceCategories(),
    getSiteInfo(),
  ]);
  return (
    <HeaderClient
      announcement={announcements[0] ? { title: announcements[0].title, href: announcements[0].ctaHref, cta: announcements[0].ctaLabel } : null}
      cartCount={count}
      clientName={client?.firstName ?? null}
      categories={categories.map((c) => ({ name: c.name, slug: c.slug, image: c.image, count: c.services.length }))}
      contact={{
        phone: site.branch.phone,
        phoneDisplay: site.phoneDisplay,
        whatsappUrl: site.whatsappUrl,
        address: `${site.branch.address}, ${site.branch.city}`,
        mapUrl: site.mapUrl,
        hoursRows: site.hoursRows,
        instagram: site.socials.instagram,
      }}
    />
  );
}
