import Link from "next/link";
import { ArrowRight, MessageCircle, Leaf, HandHeart, Truck } from "lucide-react";
import { getBranchLive } from "@/lib/branch-status";
import { branchBySlug, KITCHEN_CONCERNS } from "@/lib/branches";
import { getProducts } from "@/lib/catalog";
import { ProductCard } from "@/components/cards";
import EnquiryForm from "@/components/forms/EnquiryForm";
import { BranchHero, JumpLinks, MoreBranches, branchMetadata, whatsappFor } from "@/components/branches/parts";

export const revalidate = 300;
export const metadata = branchMetadata(
  branchBySlug("skincare-kitchen"),
  "Handmade creams from the ESB Skincare Kitchen in Abuja, sorted by skin concern: acne, discolouration, skin infections and more. Order online."
);

const PROMISES = [
  [HandHeart, "Made by hand", "Mixed in small batches in our own kitchen, not bought in."],
  [Leaf, "Made for your concern", "Each cream is made for a specific skin problem, so you know what you are buying."],
  [Truck, "Order online", "Delivered across Abuja, or pick up free from the spa."],
];

export default async function SkincareKitchenPage() {
  const [branch, products] = await Promise.all([getBranchLive("skincare-kitchen"), getProducts({ line: "skincare-kitchen" })]);
  const wa = await whatsappFor(branch);
  const groups = KITCHEN_CONCERNS.map((g) => ({ ...g, products: products.filter((p) => p.concerns.some((c) => g.concerns.includes(c))) }));

  return (
    <>
      <BranchHero branch={branch}>
        <div className="mt-8 flex flex-wrap gap-3">
          <a href="#by-concern" className="btn-primary">Shop by skin concern</a>
          <a href="#advice" className="btn-ghost-light">Not sure which cream?</a>
        </div>
      </BranchHero>
      <JumpLinks links={[...groups.map((g) => [`#${g.slug}`, g.title]), ["#advice", "Ask for advice"]]} />

      <section className="border-b border-ink/10 bg-paper" aria-label="Why our creams">
        <ul className="container-page grid gap-8 py-10 sm:grid-cols-3">
          {PROMISES.map(([Icon, title, text]) => (
            <li key={title} className="flex gap-4">
              <Icon className="mt-1 h-5 w-5 shrink-0 text-clay" strokeWidth={1.4} aria-hidden />
              <div>
                <h2 className="text-[15px] font-medium text-ink">{title}</h2>
                <p className="mt-1 text-sm leading-relaxed text-stone">{text}</p>
              </div>
            </li>
          ))}
        </ul>
      </section>

      <div id="by-concern" className="container-page scroll-mt-24 pb-8">
        {groups.map((g) => (
          <section key={g.slug} id={g.slug} className="scroll-mt-24 border-b border-ink/10 py-16 last:border-0 sm:py-20" aria-labelledby={`${g.slug}-title`}>
            <div className="flex flex-col gap-6 md:flex-row md:items-end md:justify-between">
              <div className="max-w-2xl">
                <p className="eyebrow">Skin concern</p>
                <h2 id={`${g.slug}-title`} className="display-md mt-4 text-forest">{g.title}</h2>
                <p className="mt-4 text-[17px] leading-relaxed text-stone">{g.intro}</p>
              </div>
              {g.products.length > 0 && <p className="shrink-0 text-sm text-stone">{g.products.length} cream{g.products.length === 1 ? "" : "s"}</p>}
            </div>
            {g.products.length ? (
              <ul className="mt-10 grid grid-cols-2 gap-x-5 gap-y-12 lg:grid-cols-4">
                {g.products.map((p) => <li key={p.id}><ProductCard product={p} /></li>)}
              </ul>
            ) : (
              <p className="mt-8 text-stone">
                We make creams for this to order. <a href="#advice" className="link">Tell us about your skin</a> and we will recommend one.
              </p>
            )}
          </section>
        ))}
        <Link href="/shop?line=skincare-kitchen" className="link-line mb-6 text-ink">All Skincare Kitchen products in the shop <ArrowRight className="h-3.5 w-3.5" aria-hidden /></Link>
      </div>

      <section id="advice" className="scroll-mt-24 border-t border-ink/10 bg-linen/60" aria-labelledby="advice-title">
        <div className="container-page grid gap-12 py-20 sm:py-24 lg:grid-cols-[1fr_1.3fr] lg:gap-20">
          <div>
            <p className="eyebrow">Not sure which cream?</p>
            <h2 id="advice-title" className="display-md mt-4 text-forest">Tell us about <em>your skin</em></h2>
            <p className="mt-5 max-w-md text-[17px] leading-relaxed text-stone">Describe what you are dealing with and how long you have had it. We will recommend the right cream, or make one for you.</p>
            <p className="mt-4 max-w-md text-sm text-stone">If a skin problem is spreading, painful or comes with a fever, please see a doctor first.</p>
            <a href={wa} target="_blank" rel="noopener noreferrer" className="btn-outline mt-8"><MessageCircle className="h-4 w-4" aria-hidden />WhatsApp us a photo</a>
          </div>
          <EnquiryForm type="SKINCARE" submitLabel="Send" placeholder="For example acne on my cheeks for six months, or dark marks after spots." />
        </div>
      </section>

      <MoreBranches current="skincare-kitchen" />
    </>
  );
}
