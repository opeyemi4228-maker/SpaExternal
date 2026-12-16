import { db } from "@/lib/db";
import { SITE_URL } from "@/lib/seo";
import { BRANCHES } from "@/lib/branches";

export const revalidate = 3600;

const STATIC = ["", "/treatments", "/packages", "/memberships", "/gift-cards", "/shop", "/blog", "/about", "/about/team", "/about/gallery", "/contact", "/faq", "/book"];
const POLICIES = ["cancellation-policy", "refund-policy", "privacy-policy", "terms", "health-and-safety"];

export default async function sitemap() {
  const now = new Date();
  const [services, products, productCats, posts, pages, courses] = await Promise.all([
    db.service.findMany({ where: { isActive: true }, select: { slug: true } }),
    db.product.findMany({ where: { isPublished: true, type: "RETAIL" }, select: { slug: true, updatedAt: true } }),
    db.productCategory.findMany({ select: { slug: true } }),
    db.blogPost.findMany({ where: { status: "PUBLISHED", publishAt: { lte: now } }, select: { slug: true, updatedAt: true } }),
    db.page.findMany({ where: { slug: { in: POLICIES } }, select: { slug: true, updatedAt: true } }),
    db.course.findMany({ where: { isPublished: true }, select: { slug: true, updatedAt: true } }),
  ]);
  const u = (path, lastModified = now, priority = 0.6) => ({ url: `${SITE_URL}${path}`, lastModified, priority });
  return [
    ...STATIC.map((p) => u(p, now, p === "" ? 1 : 0.8)),
    ...BRANCHES.map((b) => u(b.href, now, 0.9)),
    ...courses.map((c) => u(`/institute/${c.slug}`, c.updatedAt, 0.7)),
    ...services.map((s) => u(`/treatments/${s.slug}`, now, 0.8)),
    ...productCats.map((c) => u(`/shop/c/${c.slug}`)),
    ...products.map((p) => u(`/shop/${p.slug}`, p.updatedAt)),
    ...posts.map((p) => u(`/blog/${p.slug}`, p.updatedAt, 0.5)),
    ...pages.map((p) => u(`/policies/${p.slug}`, p.updatedAt, 0.3)),
  ];
}
