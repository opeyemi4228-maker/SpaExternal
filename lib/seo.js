/** Structured data (schema.org JSON-LD) helpers — spec §6.6 SEO. */
export const SITE_URL = (process.env.NEXT_PUBLIC_SITE_URL ?? "http://localhost:3000").replace(/\/$/, "");
export const abs = (path) => (path?.startsWith("http") ? path : `${SITE_URL}${path}`);

const DAY_NAMES = ["Sunday", "Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday"];

export function localBusinessLd(site) {
  const b = site.branch;
  return {
    "@context": "https://schema.org",
    "@type": "DaySpa",
    "@id": `${SITE_URL}/#spa`,
    name: site.spaName ?? site.name,
    parentOrganization: { "@type": "Organization", name: site.name, url: SITE_URL },
    url: SITE_URL,
    image: abs("/opengraph-image"),
    telephone: b.phone,
    email: b.email,
    priceRange: "₦₦₦",
    currenciesAccepted: "NGN",
    paymentAccepted: "Cash, Credit Card, Debit Card, Bank Transfer, USSD",
    address: { "@type": "PostalAddress", streetAddress: b.address, addressLocality: b.city, addressRegion: "FCT", addressCountry: "NG" },
    geo: b.latitude ? { "@type": "GeoCoordinates", latitude: b.latitude, longitude: b.longitude } : undefined,
    openingHoursSpecification: b.hours.map((h) => ({ "@type": "OpeningHoursSpecification", dayOfWeek: DAY_NAMES[h.day], opens: h.open, closes: h.close })),
    aggregateRating: site.rating ? { "@type": "AggregateRating", ratingValue: site.rating, reviewCount: site.reviewCount } : undefined,
    sameAs: Object.values(site.socials ?? {}).filter(Boolean),
  };
}

export function breadcrumbLd(items) {
  return {
    "@context": "https://schema.org",
    "@type": "BreadcrumbList",
    itemListElement: items.map((it, i) => ({ "@type": "ListItem", position: i + 1, name: it.name, item: abs(it.href) })),
  };
}

export function JsonLd({ data }) {
  const list = Array.isArray(data) ? data : [data];
  return list.filter(Boolean).map((d, i) => (
    <script key={i} type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(d).replace(/</g, "\\u003c") }} />
  ));
}
