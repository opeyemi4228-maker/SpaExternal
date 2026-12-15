import { IMG } from "./images.js";

/**
 * ESB Brand and its five branches, from the founder's voice notes (14 Dec 2026).
 * Only facts she gave are listed: no prices, dates or services beyond these.
 * Official branch names are still to be confirmed; change them here only.
 */
export const BRAND = {
  name: "ESB Brand",
  promise: "Skin, body and smile, cared for under one name.",
};

export const BRANCHES = [
  {
    slug: "spa",
    href: "/spa",
    name: "Rejuvenating Spa & Aesthetics",
    short: "Spa",
    open: true,
    image: IMG.oilMassage,
    line: "Massage, scrubs, steaming, facials, waxing and skin analysis.",
    offers: ["Body massage, in several styles", "Body scrub", "Body steaming", "Facials", "Waxing", "Skin analysis"],
    cta: { label: "Book a treatment", href: "/book" },
  },
  {
    slug: "derma",
    href: "/derma",
    name: "Derma Aesthetics & Pharmaceuticals",
    short: "Derma",
    open: true,
    image: IMG.serumStand,
    line: "Our product line, weight loss support and IV skin treatments.",
    offers: ["The ESB product line", "Weight loss products", "Weight loss injections", "IV treatment for skin whitening", "IV treatment for skin glow", "IV treatment for skin brightening"],
    enquiry: "DERMA",
  },
  {
    slug: "skincare-kitchen",
    href: "/skincare-kitchen",
    name: "Skincare Kitchen",
    short: "Skincare Kitchen",
    open: true,
    image: IMG.facialCream,
    line: "Creams we make by hand for acne, infections and discolouration.",
    offers: ["Acne and pimples", "Body scabs and other skin infections", "Skin discolouration", "Other skin conditions"],
    enquiry: "SKINCARE",
  },
  {
    slug: "institute",
    href: "/institute",
    name: "Skin Institute",
    short: "Institute",
    open: true,
    image: IMG.facialTools,
    line: "Hands on training for anyone who wants to learn about skin.",
    offers: ["Training in skin and skin care", "Taught by the founder", "Open to anyone who wants to learn"],
    enquiry: "INSTITUTE",
  },
  {
    slug: "dental",
    href: "/dental",
    name: "Dental Clinic",
    short: "Dental",
    open: false,
    image: null, // no dental photography yet: shown as a typographic panel
    line: "Our dental clinic is equipped and opening soon.",
    offers: ["Dental procedures", "Patient care"],
    enquiry: "DENTAL",
  },
];

export const branchBySlug = (slug) => BRANCHES.find((b) => b.slug === slug);
