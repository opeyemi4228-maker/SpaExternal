import "server-only";
import { cache } from "react";
import { db } from "./db";
import { getBranch } from "./settings";

export const getServiceCategories = cache(async () =>
  db.serviceCategory.findMany({
    orderBy: { sort: "asc" },
    include: { services: { where: { isActive: true }, orderBy: { sort: "asc" } } },
  })
);

export const getServices = cache(async ({ category } = {}) =>
  db.service.findMany({
    where: { isActive: true, ...(category ? { category: { slug: category } } : {}) },
    include: { category: true },
    orderBy: [{ category: { sort: "asc" } }, { sort: "asc" }],
  })
);

export const getFeaturedServices = cache(async () =>
  db.service.findMany({ where: { isActive: true, isFeatured: true }, include: { category: true }, orderBy: { sort: "asc" }, take: 8 })
);

export const getService = cache(async (slug) =>
  db.service.findUnique({
    where: { slug },
    include: {
      category: true,
      addOns: { where: { isActive: true } },
      reviews: { where: { status: "PUBLISHED" }, orderBy: { createdAt: "desc" }, take: 12 },
      blogPosts: { where: { status: "PUBLISHED", publishAt: { lte: new Date() } }, take: 3 },
    },
  })
);

/**
 * Real popularity signals per service: bookings in the last 30 days and the
 * published review average. Used for "most booked" ordering and social proof;
 * nothing here is estimated or padded.
 */
export const getServiceStats = cache(async () => {
  const since = new Date(Date.now() - 30 * 864e5);
  const [bookings, reviews] = await Promise.all([
    db.bookingItem.groupBy({
      by: ["serviceId"],
      where: { booking: { createdAt: { gte: since }, status: { in: ["BOOKED", "CONFIRMED", "CHECKED_IN", "IN_TREATMENT", "COMPLETED"] } } },
      _count: { _all: true },
    }),
    db.review.groupBy({ by: ["serviceId"], where: { status: "PUBLISHED", serviceId: { not: null } }, _avg: { rating: true }, _count: { _all: true } }),
  ]);
  const stats = {};
  for (const b of bookings) stats[b.serviceId] = { ...stats[b.serviceId], booked30: b._count._all };
  for (const r of reviews) stats[r.serviceId] = { ...stats[r.serviceId], rating: r._avg.rating, reviews: r._count._all };
  return stats;
});

/** Rating summary per service/product id. */
export async function ratingSummary(where) {
  const agg = await db.review.aggregate({ where: { ...where, status: "PUBLISHED" }, _avg: { rating: true }, _count: true });
  return { average: agg._avg.rating ?? 0, count: agg._count };
}

export const getPackages = cache(async () =>
  db.package.findMany({
    where: { isActive: true },
    include: { items: { include: { service: true }, orderBy: { sort: "asc" } } },
    orderBy: { sort: "asc" },
  })
);

export const getMembershipPlans = cache(async () => db.membershipPlan.findMany({ where: { isActive: true }, orderBy: { sort: "asc" } }));

export const getTherapists = cache(async () =>
  db.staff.findMany({ where: { isActive: true, showOnWebsite: true, role: "THERAPIST" }, orderBy: { sort: "asc" } })
);

// ─── Shop ───

function withStock(products, branchId) {
  return products.map((p) => {
    const onHand = p.stock?.find((s) => s.branchId === branchId)?.onHand ?? 0;
    return { ...p, onHand, inStock: onHand > 0, lowStock: onHand > 0 && onHand <= 3 };
  });
}

export const getProductCategories = cache(async () =>
  db.productCategory.findMany({ orderBy: { sort: "asc" }, include: { _count: { select: { products: { where: { isPublished: true, type: "RETAIL" } } } } } })
);

export async function getProducts({ category, concern, concerns, line, skinType, sort = "featured", q, recommended, take } = {}) {
  const branch = await getBranch();
  const orderBy =
    sort === "price-asc" ? { price: "asc" } : sort === "price-desc" ? { price: "desc" } : sort === "new" ? { createdAt: "desc" } : [{ isFeatured: "desc" }, { createdAt: "asc" }];
  const products = await db.product.findMany({
    where: {
      isPublished: true,
      type: "RETAIL",
      ...(category ? { category: { slug: category } } : {}),
      ...(concern ? { concerns: { has: concern } } : {}),
      ...(concerns?.length ? { concerns: { hasSome: concerns } } : {}),
      ...(line ? { line } : {}),
      ...(skinType ? { OR: [{ skinTypes: { has: skinType } }, { skinTypes: { has: "all" } }] } : {}),
      ...(recommended ? { therapistRecommended: true } : {}),
      ...(q ? { OR: [{ name: { contains: q, mode: "insensitive" } }, { description: { contains: q, mode: "insensitive" } }] } : {}),
    },
    include: { stock: true, category: true },
    orderBy,
    ...(take ? { take } : {}),
  });
  return withStock(products, branch.id);
}

export async function getProduct(slug) {
  const branch = await getBranch();
  const p = await db.product.findUnique({
    where: { slug },
    include: {
      stock: true,
      category: true,
      reviews: { where: { status: "PUBLISHED" }, orderBy: { createdAt: "desc" }, take: 12 },
    },
  });
  if (!p || !p.isPublished || p.type !== "RETAIL") return null;
  return withStock([p], branch.id)[0];
}

export async function getProductsByIds(ids) {
  const branch = await getBranch();
  const products = await db.product.findMany({ where: { id: { in: ids }, isPublished: true }, include: { stock: true } });
  return withStock(products, branch.id);
}

export async function getRelatedProducts(product, take = 4) {
  const branch = await getBranch();
  const products = await db.product.findMany({
    where: { isPublished: true, type: "RETAIL", id: { not: product.id }, categoryId: product.categoryId },
    include: { stock: true },
    take,
  });
  if (products.length < take) {
    products.push(...(await db.product.findMany({
      where: { isPublished: true, type: "RETAIL", id: { notIn: [product.id, ...products.map((p) => p.id)] }, isFeatured: true },
      include: { stock: true },
      take: take - products.length,
    })));
  }
  return withStock(products, branch.id);
}

export async function getFeaturedProducts(take = 8) {
  const branch = await getBranch();
  const products = await db.product.findMany({ where: { isPublished: true, type: "RETAIL", isFeatured: true }, include: { stock: true }, take });
  return withStock(products, branch.id);
}

// ─── Blog ───

const published = () => ({ status: "PUBLISHED", publishAt: { lte: new Date() } });

export async function getPosts({ category, take, skip } = {}) {
  return db.blogPost.findMany({
    where: { ...published(), ...(category ? { category: { slug: category } } : {}) },
    include: { category: true, author: true },
    orderBy: { publishAt: "desc" },
    take,
    skip,
  });
}

export async function getPost(slug) {
  const post = await db.blogPost.findUnique({
    where: { slug },
    include: { category: true, author: true, services: true, products: { include: { stock: true } } },
  });
  if (!post || post.status !== "PUBLISHED" || !post.publishAt || post.publishAt > new Date()) return null;
  const branch = await getBranch();
  return { ...post, products: withStock(post.products, branch.id) };
}

export const getBlogCategories = cache(async () => db.blogCategory.findMany({ orderBy: { sort: "asc" } }));
