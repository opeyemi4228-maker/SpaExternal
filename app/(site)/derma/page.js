import Link from "next/link";
import { ArrowRight, MessageCircle, ShieldCheck } from "lucide-react";
import { getBranchLive } from "@/lib/branch-status";
import { branchBySlug } from "@/lib/branches";
import { getProducts } from "@/lib/catalog";
import { ProductCard } from "@/components/cards";
import { SectionHeading } from "@/components/ui";
import ConsultationForm from "@/components/forms/ConsultationForm";
import { BranchHero, JumpLinks, MoreBranches, branchMetadata, whatsappFor, today } from "@/components/branches/parts";

export const revalidate = 300;
export const metadata = branchMetadata(
  branchBySlug("derma"),
  "Derma Aesthetics & Pharmaceuticals by ESB Brand, Abuja: the ESB product line online, IV skin treatments, weight loss support and consultations."
);

/*
 * Treatment information is general and process-level on purpose: the founder
 * named the treatments but not drugs, doses or prices. Confirm wording with her
 * before adding anything specific.
 */
const IV = [
  { name: "IV treatment for skin glow", text: "A drip aimed at tired, dull-looking skin, for a fresher, more even look." },
  { name: "IV treatment for skin brightening", text: "For an overall brighter tone, often chosen alongside a skincare routine for dark marks." },
  { name: "IV treatment for skin whitening", text: "A lightening course for clients who want a lighter overall tone, planned over several sessions." },
];

const STEPS = [
  ["Consultation", "We talk through your goals, your health history and any medication you take."],
  ["Health check", "We check that the treatment is suitable for you. If it is not, we will tell you and suggest another option."],
  ["Your plan", "You get a clear plan: which treatment, how many sessions and the full cost, before you commit."],
  ["Treatment and aftercare", "Treatment takes place at the clinic, with aftercare advice and a follow-up to see how you are getting on."],
];

export default async function DermaPage() {
  const [branch, products] = await Promise.all([getBranchLive("derma"), getProducts({ line: "derma", take: 8 })]);
  const wa = await whatsappFor(branch);

  return (
    <>
      <BranchHero branch={branch}>
        <div className="mt-8 flex flex-wrap gap-3">
          <a href="#consultation" className="btn-primary">Book a consultation</a>
          <a href="#products" className="btn-ghost-light">Shop the product line</a>
        </div>
      </BranchHero>
      <JumpLinks links={[["#products", "Product line"], ["#iv", "IV treatments"], ["#weight-loss", "Weight loss"], ["#consultation", "Book a consultation"]]} />

      {/* ── Product line ─────────────────────────────────────────── */}
      <section id="products" className="container-page scroll-mt-24 py-20 sm:py-24" aria-labelledby="products-title">
        <SectionHeading
          eyebrow="The ESB product line"
          title={<span id="products-title">Clinic-made care, <em>delivered</em></span>}
          intro="Our own skincare, made for the treatments we give at the clinic. Order online for delivery across Abuja, or pick up free."
          action={<Link href="/shop?line=derma" className="link-line shrink-0 text-ink">Shop all Derma products <ArrowRight className="h-3.5 w-3.5" aria-hidden /></Link>}
        />
        {products.length ? (
          <ul className="mt-12 grid grid-cols-2 gap-x-5 gap-y-12 lg:grid-cols-4">
            {products.map((p) => <li key={p.id}><ProductCard product={p} /></li>)}
          </ul>
        ) : (
          <p className="mt-10 text-stone">The product line is coming to the shop soon. Ask us on WhatsApp in the meantime.</p>
        )}
      </section>

      {/* ── IV treatments ────────────────────────────────────────── */}
      <section id="iv" className="scroll-mt-24 bg-forest-deep text-cream" aria-labelledby="iv-title">
        <div className="container-page grid gap-14 py-20 sm:py-24 lg:grid-cols-[1fr_1.2fr] lg:gap-20">
          <div>
            <p className="eyebrow text-[#e9c39e]">IV skin treatments</p>
            <h2 id="iv-title" className="display-md mt-4">Treatments given <em>with care</em></h2>
            <p className="mt-5 max-w-md text-[17px] leading-relaxed text-cream/80">Every IV treatment starts with a consultation. We only go ahead when it is right for you, and you will know the full plan and cost first.</p>
          </div>
          <ul className="divide-y divide-cream/15 border-y border-cream/15">
            {IV.map((t) => (
              <li key={t.name} className="py-6">
                <h3 className="font-display text-2xl">{t.name}</h3>
                <p className="mt-2 text-[15px] leading-relaxed text-cream/75">{t.text}</p>
              </li>
            ))}
          </ul>
        </div>
        <div className="container-page pb-20 sm:pb-24">
          <p className="eyebrow-plain text-sand">How it works</p>
          <ol className="mt-6 grid gap-8 sm:grid-cols-2 lg:grid-cols-4">
            {STEPS.map(([title, text], i) => (
              <li key={title} className="border-t border-cream/20 pt-5">
                <span className="font-display text-3xl text-[#f0d2b4]">{String(i + 1).padStart(2, "0")}</span>
                <h3 className="mt-3 text-lg font-medium">{title}</h3>
                <p className="mt-2 text-sm leading-relaxed text-cream/70">{text}</p>
              </li>
            ))}
          </ol>
        </div>
      </section>

      {/* ── Weight loss ──────────────────────────────────────────── */}
      <section id="weight-loss" className="container-page scroll-mt-24 py-20 sm:py-24" aria-labelledby="wl-title">
        <div className="grid gap-12 lg:grid-cols-[1fr_1.2fr] lg:gap-20">
          <div>
            <p className="eyebrow">Weight loss support</p>
            <h2 id="wl-title" className="display-md mt-4 text-forest">Products and injections, <em>after a consultation</em></h2>
          </div>
          <div className="space-y-6 text-[17px] leading-relaxed text-stone">
            <p>We offer weight loss products and weight loss injections as part of a plan made for you, not off the shelf. Your first step is a consultation, where we look at your health, your goals and anything that would make a treatment unsuitable.</p>
            <p>Because they need that check first, weight loss products and injections are not sold in the online shop. Book a consultation below and we will take it from there.</p>
            <div className="flex items-start gap-4 border border-ink/10 bg-paper p-5 text-[15px]">
              <ShieldCheck className="mt-0.5 h-5 w-5 shrink-0 text-sage-dark" strokeWidth={1.5} aria-hidden />
              <p>If you are pregnant, breastfeeding, under 18 or being treated for a medical condition, tell us at your consultation. Some treatments will not be suitable, and we will always say so.</p>
            </div>
          </div>
        </div>
      </section>

      {/* ── Consultation booking ─────────────────────────────────── */}
      <section id="consultation" className="scroll-mt-24 border-t border-ink/10 bg-linen/60" aria-labelledby="consult-title">
        <div className="container-page grid gap-12 py-20 sm:py-24 lg:grid-cols-[1fr_1.3fr] lg:gap-20">
          <div>
            <p className="eyebrow">Book a consultation</p>
            <h2 id="consult-title" className="display-md mt-4 text-forest">Choose a day, <em>we will confirm the time</em></h2>
            <p className="mt-5 max-w-md text-[17px] leading-relaxed text-stone">Pick the day and part of the day that suit you. We will call or WhatsApp to confirm an exact time, usually the same day.</p>
            <a href={wa} target="_blank" rel="noopener noreferrer" className="btn-outline mt-8"><MessageCircle className="h-4 w-4" aria-hidden />Prefer WhatsApp?</a>
          </div>
          <ConsultationForm
            type="DERMA"
            minDate={today()}
            interests={["IV skin treatment", "Weight loss", "Product advice"]}
            placeholder="For example, the treatment you are interested in and any medication you take."
          />
        </div>
      </section>

      <MoreBranches current="derma" />
    </>
  );
}
