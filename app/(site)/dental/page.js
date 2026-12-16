import Link from "next/link";
import { ArrowRight, Check, MessageCircle } from "lucide-react";
import { db } from "@/lib/db";
import { getBranchLive } from "@/lib/branch-status";
import { branchBySlug } from "@/lib/branches";
import { fmtDuration } from "@/lib/time";
import { Price } from "@/components/ui";
import EnquiryForm from "@/components/forms/EnquiryForm";
import ConsultationForm from "@/components/forms/ConsultationForm";
import { BranchHero, MoreBranches, branchMetadata, whatsappFor, today } from "@/components/branches/parts";

export const revalidate = 300;
export const metadata = branchMetadata(branchBySlug("dental"), "The ESB Brand dental clinic in Abuja. Book an appointment online, or register to hear first while it is opening.");

/**
 * Two states, switched by `npm run branch:open dental` (or the Internal platform):
 * opening soon → register interest; open → book. Once dental services exist in the
 * "dental" service category, booking runs through the normal online booking flow;
 * until then, clients request a day and the team confirms the time.
 */
export default async function DentalPage() {
  const branch = await getBranchLive("dental");
  const wa = await whatsappFor(branch);
  const services = branch.open
    ? await db.service.findMany({ where: { isActive: true, onlineBookable: true, category: { slug: "dental" } }, orderBy: { sort: "asc" } })
    : [];

  return (
    <>
      <BranchHero branch={branch}>
        {branch.open && (
          <div className="mt-8 flex flex-wrap gap-3">
            {services.length ? <Link href="/book?category=dental" className="btn-primary">Book an appointment</Link> : <a href="#book" className="btn-primary">Book an appointment</a>}
          </div>
        )}
      </BranchHero>

      {branch.open ? (
        <>
          {services.length > 0 && (
            <section className="container-page py-16 sm:py-20" aria-labelledby="dental-menu">
              <p className="eyebrow">Treatments and prices</p>
              <h2 id="dental-menu" className="display-md mt-4 text-forest">Dental <em>care</em></h2>
              <ul className="mt-10 divide-y divide-ink/10 border-y border-ink/10">
                {services.map((s) => (
                  <li key={s.id} className="flex flex-col gap-3 py-5 sm:flex-row sm:items-center sm:justify-between">
                    <div>
                      <h3 className="font-display text-2xl text-ink">{s.name}</h3>
                      {s.tagline && <p className="mt-1 text-sm text-stone">{s.tagline}</p>}
                    </div>
                    <div className="flex items-center gap-6">
                      <span className="text-sm text-stone">{fmtDuration(s.durationMin)}</span>
                      <Price amount={s.price} />
                      <Link href={`/book?service=${s.slug}`} className="link-line text-ink">Book <ArrowRight className="h-3.5 w-3.5" aria-hidden /></Link>
                    </div>
                  </li>
                ))}
              </ul>
            </section>
          )}
          {!services.length && (
            <section id="book" className="scroll-mt-24 bg-linen/60" aria-labelledby="book-title">
              <div className="container-page grid gap-12 py-20 sm:py-24 lg:grid-cols-[1fr_1.3fr] lg:gap-20">
                <div>
                  <p className="eyebrow">Book an appointment</p>
                  <h2 id="book-title" className="display-md mt-4 text-forest">Choose a day, <em>we will confirm the time</em></h2>
                  <ul className="mt-8 divide-y divide-ink/10 border-y border-ink/10">
                    {branch.offers.map((o) => (
                      <li key={o} className="flex items-start gap-4 py-4 text-[16px] text-ink"><Check className="mt-1 h-4 w-4 shrink-0 text-clay" strokeWidth={1.6} aria-hidden />{o}</li>
                    ))}
                  </ul>
                  <a href={wa} target="_blank" rel="noopener noreferrer" className="btn-outline mt-8"><MessageCircle className="h-4 w-4" aria-hidden />WhatsApp us</a>
                </div>
                <ConsultationForm type="DENTAL" minDate={today()} submitLabel="Request an appointment" doneTitle="Appointment requested" placeholder="For example a check-up, tooth pain or cleaning." />
              </div>
            </section>
          )}
        </>
      ) : (
        <section className="container-page grid gap-14 py-16 sm:py-20 lg:grid-cols-[1fr_1.15fr] lg:gap-20" aria-labelledby="soon-title">
          <div>
            <p className="eyebrow">Opening soon</p>
            <h2 id="soon-title" className="display-md mt-4 text-forest">The clinic is equipped <em>and nearly ready</em></h2>
            <p className="mt-5 max-w-md text-[17px] leading-relaxed text-stone">Online booking opens here the day the clinic does. Register now and we will tell you first.</p>
            <h3 className="mt-10 eyebrow-plain text-stone">What the clinic will offer</h3>
            <ul className="mt-4 divide-y divide-ink/10 border-y border-ink/10">
              {branch.offers.map((o) => (
                <li key={o} className="flex items-start gap-4 py-4 text-[16px] text-ink"><Check className="mt-1 h-4 w-4 shrink-0 text-clay" strokeWidth={1.6} aria-hidden />{o}</li>
              ))}
            </ul>
          </div>
          <div>
            <h2 className="display-md text-ink">Register your interest</h2>
            <p className="mt-4 max-w-lg text-stone">Leave your details and we will let you know as soon as the clinic opens.</p>
            <div className="mt-8">
              <EnquiryForm type="DENTAL" submitLabel="Keep me posted" placeholder="Anything you would like us to know, such as the care you are looking for." />
            </div>
          </div>
        </section>
      )}

      <MoreBranches current="dental" />
    </>
  );
}
