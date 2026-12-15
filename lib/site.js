import "server-only";
import { cache } from "react";
import { db } from "./db";
import { getBranch, getSetting } from "./settings";
import { displayPhone } from "./phone";

const DAYS = ["Sunday", "Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday"];

function to12h(t) {
  const [h, m] = t.split(":").map(Number);
  const suffix = h >= 12 ? "pm" : "am";
  const hh = h % 12 || 12;
  return m ? `${hh}:${String(m).padStart(2, "0")}${suffix}` : `${hh}${suffix}`;
}

/** Everything the header, footer, contact page and JSON-LD need about the business. */
export const getSiteInfo = cache(async () => {
  const [branch, site] = await Promise.all([getBranch(), getSetting("site", {})]);
  // Opening hours collapsed into readable rows: "Monday – Thursday 9am – 8pm".
  const ordered = [1, 2, 3, 4, 5, 6, 0].map((d) => ({ day: d, h: branch.hours.find((x) => x.day === d) }));
  const rows = [];
  for (const { day, h } of ordered) {
    const label = h ? `${to12h(h.open)} to ${to12h(h.close)}` : "Closed";
    const last = rows.at(-1);
    if (last && last.label === label) last.to = day;
    else rows.push({ from: day, to: day, label });
  }
  const hoursRows = rows.map((r) => ({ days: r.from === r.to ? DAYS[r.from] : `${DAYS[r.from]} to ${DAYS[r.to]}`, hours: r.label }));
  const wa = branch.whatsapp.replace(/\D/g, "");
  return {
    name: "ESB Brand",
    // The spa is one ESB branch; its own name is kept for the spa pages and structured data.
    spaName: "Rejuvenating Spa & Aesthetics",
    tagline: site.tagline ?? "Rest, restore, rejuvenate.",
    branch,
    phoneDisplay: displayPhone(branch.phone),
    whatsappUrl: `https://wa.me/${wa}?text=${encodeURIComponent("Hello ESB Brand, I'd like to make an enquiry.")}`,
    mapUrl: `https://maps.google.com/?q=${encodeURIComponent(`${branch.address}, ${branch.city}`)}`,
    mapEmbed: `https://maps.google.com/maps?q=${encodeURIComponent(`${branch.address}, ${branch.city}`)}&z=15&output=embed`,
    hoursRows,
    socials: { instagram: site.instagram, facebook: site.facebook, tiktok: site.tiktok },
    rating: site.rating,
    reviewCount: site.reviewCount,
    googleReviewsUrl: site.googleReviewsUrl,
  };
});

/** Active banners for a placement, respecting their schedule. */
export const getBanners = cache(async (placement) => {
  const now = new Date();
  return db.banner.findMany({
    where: {
      placement,
      isActive: true,
      AND: [{ OR: [{ startsAt: null }, { startsAt: { lte: now } }] }, { OR: [{ endsAt: null }, { endsAt: { gte: now } }] }],
    },
    orderBy: { sort: "asc" },
  });
});
