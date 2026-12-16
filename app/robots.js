import { SITE_URL } from "@/lib/seo";

export default function robots() {
  return {
    rules: [{ userAgent: "*", allow: "/", disallow: ["/account", "/cart", "/checkout", "/orders/", "/booking/", "/pay/", "/payments/", "/api/", "/admin", "/login", "/r/", "/institute/application/"] }],
    sitemap: `${SITE_URL}/sitemap.xml`,
    host: SITE_URL,
  };
}
