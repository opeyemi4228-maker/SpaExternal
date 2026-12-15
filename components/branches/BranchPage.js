import Link from "next/link";
import { ArrowRight, Check, MessageCircle } from "lucide-react";
import { PageHero } from "@/components/ui";
import EnquiryForm from "@/components/forms/EnquiryForm";
import { getSiteInfo } from "@/lib/site";
import { BRAND, BRANCHES, branchBySlug } from "@/lib/branches";

/** What each branch asks visitors for, and how. Facts stay in lib/branches.js. */
const COPY = {
  derma: {
    offersTitle: "What we offer",
    formTitle: "Book a consultation",
    formIntro: "Tell us what you would like help with and we will get back to you to arrange a time.",
    placeholder: "Products, weight loss or an IV treatment? Tell us what you have in mind.",
    shop: true,
  },
  "skincare-kitchen": {
    offersTitle: "Creams we make for",
    formTitle: "Tell us about your skin",
    formIntro: "Describe what you are dealing with and we will recommend the right product for you.",
    placeholder: "For example acne, discolouration or a skin infection, and how long you have had it.",
    shop: true,
  },
  institute: {
    offersTitle: "Learn with us",
    formTitle: "Ask about training",
    formIntro: "Tell us a little about yourself and we will share how training works.",
    placeholder: "What would you like to learn, and have you worked with skin before?",
  },
  dental: {
    offersTitle: "What the clinic will offer",
    formTitle: "Register your interest",
    formIntro: "Leave your details and we will let you know as soon as the clinic opens.",
    placeholder: "Anything you would like us to know, such as the care you are looking for.",
  },
};

export default async function BranchPage({ slug }) {
  const b = branchBySlug(slug);
  const c = COPY[slug];
  const site = await getSiteInfo();
  const wa = `${site.whatsappUrl.split("?")[0]}?text=${encodeURIComponent(`Hello ${BRAND.name}, I'd like to ask about ${b.name}.`)}`;
  const others = BRANCHES.filter((x) => x.slug !== slug);

  return (
    <>
      <PageHero
        image={b.image ?? undefined}
        crumbs={[{ name: "Our branches", href: "/#branches" }, { name: b.name, href: b.href }]}
        eyebrow={b.open ? BRAND.name : `${BRAND.name} · Opening soon`}
        title={b.name}
        intro={b.line}
      />

      <section className="container-page grid gap-14 py-16 sm:py-20 lg:grid-cols-[1fr_1.15fr] lg:gap-20">
        <div>
          <h2 className="display-md text-ink">{c.offersTitle}</h2>
          <ul className="mt-8 divide-y divide-ink/10 border-y border-ink/10">
            {b.offers.map((o) => (
              <li key={o} className="flex items-start gap-4 py-4 text-[16px] text-ink">
                <Check className="mt-1 h-4 w-4 shrink-0 text-clay" strokeWidth={1.6} aria-hidden />
                {o}
              </li>
            ))}
          </ul>
          <div className="mt-8 flex flex-wrap gap-3">
            <a href={wa} target="_blank" rel="noopener noreferrer" className="btn-outline"><MessageCircle className="h-4 w-4" aria-hidden />WhatsApp us</a>
            {c.shop && <Link href="/shop" className="btn-ghost">Shop products <ArrowRight className="h-4 w-4" aria-hidden /></Link>}
          </div>
        </div>

        <div>
          <h2 className="display-md text-ink">{c.formTitle}</h2>
          <p className="mt-4 max-w-lg text-stone">{c.formIntro}</p>
          <div className="mt-8">
            <EnquiryForm type={b.enquiry} submitLabel={b.open ? "Send" : "Keep me posted"} placeholder={c.placeholder} />
          </div>
        </div>
      </section>

      <section className="border-t border-ink/10 bg-paper" aria-labelledby="more-branches">
        <div className="container-page py-14">
          <p id="more-branches" className="eyebrow">More from {BRAND.name}</p>
          <ul className="mt-6 grid gap-x-8 gap-y-3 sm:grid-cols-2 lg:grid-cols-4">
            {others.map((x) => (
              <li key={x.slug}>
                <Link href={x.href} className="group flex items-center justify-between gap-4 border-b border-ink/10 py-3 text-ink">
                  <span>
                    <span className="block font-display text-xl">{x.name}</span>
                    <span className="text-xs text-stone">{x.open ? "Open" : "Opening soon"}</span>
                  </span>
                  <ArrowRight className="h-4 w-4 shrink-0 transition-transform group-hover:translate-x-0.5" aria-hidden />
                </Link>
              </li>
            ))}
          </ul>
        </div>
      </section>
    </>
  );
}

export function branchMetadata(slug) {
  const b = branchBySlug(slug);
  return { title: b.name, description: `${b.name}, part of ${BRAND.name} in Abuja. ${b.line}`, alternates: { canonical: b.href } };
}
