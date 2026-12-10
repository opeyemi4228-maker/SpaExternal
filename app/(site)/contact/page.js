import Link from "next/link";
import { ArrowUpRight } from "lucide-react";
import { getSiteInfo } from "@/lib/site";
import { PageHero } from "@/components/ui";
import EnquiryForm from "@/components/forms/EnquiryForm";

export const metadata = {
  title: "Contact & directions",
  description: "Find Rejuvenating Spa in Lekki Phase 1, Lagos. Opening hours, phone, WhatsApp, directions and a contact form.",
  alternates: { canonical: "/contact" },
};

export default async function ContactPage() {
  const site = await getSiteInfo();
  const rows = [
    ["Address", <a key="a" href={site.mapUrl} target="_blank" rel="noopener noreferrer" className="group inline-flex items-start gap-2 hover:text-clay">{site.branch.address}, {site.branch.city}<ArrowUpRight className="mt-1 h-4 w-4 shrink-0 opacity-50 group-hover:opacity-100" strokeWidth={1.4} aria-hidden /></a>],
    ["Phone", <a key="p" href={`tel:${site.branch.phone}`} className="hover:text-clay">{site.phoneDisplay}</a>],
    ["WhatsApp", <a key="w" href={site.whatsappUrl} target="_blank" rel="noopener noreferrer" className="hover:text-clay">Message us — we reply fast</a>],
    ["Email", <a key="e" href={`mailto:${site.branch.email}`} className="hover:text-clay">{site.branch.email}</a>],
  ];
  return (
    <>
      <PageHero crumbs={[{ name: "Contact", href: "/contact" }]} eyebrow="Contact" title={<>Come and <em>find us.</em></>} intro="Questions about a treatment, a group booking or a gift? Message us — a real person replies within one working day, usually much sooner." />

      <section className="container-page grid gap-20 py-20 sm:py-28 lg:grid-cols-12">
        <div className="lg:col-span-5">
          <dl className="divide-y divide-ink/10 border-y border-ink/10 text-[15px]">
            {rows.map(([k, v]) => (
              <div key={k} className="grid gap-2 py-5 sm:grid-cols-[8rem_1fr]"><dt className="eyebrow-plain pt-1">{k}</dt><dd>{v}</dd></div>
            ))}
            <div className="grid gap-2 py-5 sm:grid-cols-[8rem_1fr]">
              <dt className="eyebrow-plain pt-1">Hours</dt>
              <dd className="space-y-1">{site.hoursRows.map((r) => <p key={r.days} className="flex justify-between gap-6"><span className="text-stone">{r.days}</span><span>{r.hours}</span></p>)}</dd>
            </div>
          </dl>
          <p className="mt-8 text-sm leading-relaxed text-stone">Free, secure parking on site. Please arrive 10 minutes before your treatment to settle in.</p>
          <div className="mt-10 flex flex-wrap gap-8">
            <Link href="/book" className="btn-primary">Book online</Link>
            <Link href="/faq" className="link-line self-center text-forest">Read the FAQ</Link>
          </div>
        </div>
        <div className="lg:col-span-6 lg:col-start-7">
          <h2 className="display-md text-forest">Send a message</h2>
          <p className="mt-3 text-stone">For corporate wellness, bridal parties and groups, <Link href="/packages/enquire" className="link">use our events form</Link>.</p>
          <div className="mt-10"><EnquiryForm type="CONTACT" /></div>
        </div>
      </section>

      <section className="relative h-[60svh] min-h-[420px] bg-linen" aria-label="Map">
        <iframe title="Map showing Rejuvenating Spa" src={site.mapEmbed} className="absolute inset-0 h-full w-full border-0 grayscale contrast-[0.9] sepia-[0.15]" loading="lazy" referrerPolicy="no-referrer-when-downgrade" />
      </section>
    </>
  );
}
