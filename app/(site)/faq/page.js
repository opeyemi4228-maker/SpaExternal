import Link from "next/link";
import { Plus } from "lucide-react";
import { db } from "@/lib/db";
import { getSiteInfo } from "@/lib/site";
import { renderMarkdown } from "@/lib/markdown";
import { PageHero } from "@/components/ui";
import { JsonLd } from "@/lib/seo";

export const revalidate = 300;
export const metadata = {
  title: "Frequently asked questions",
  description: "Booking, deposits, cancellations, health questions, gift cards, memberships and delivery, answered.",
  alternates: { canonical: "/faq" },
};

const slug = (s) => s.toLowerCase().replace(/[^a-z0-9]+/g, "-");

export default async function FaqPage() {
  const [faqs, site] = await Promise.all([db.faq.findMany({ where: { isActive: true }, orderBy: { sort: "asc" } }), getSiteInfo()]);
  const groups = [...new Set(faqs.map((f) => f.category))].map((c) => ({ name: c, items: faqs.filter((f) => f.category === c) }));

  return (
    <>
      <PageHero crumbs={[{ name: "FAQ", href: "/faq" }]} eyebrow="Questions" title={<>Good to <em>know</em></>} intro="Everything you might want to ask before your visit. Can't find it? Ask us on WhatsApp." />
      <section className="container-page grid gap-10 pb-20 sm:py-28 lg:grid-cols-12 lg:gap-16">
        <nav aria-label="FAQ topics" className="min-w-0 sticky top-[var(--header-h)] z-20 -mx-5 border-b border-ink/10 bg-cream/95 px-5 backdrop-blur lg:static lg:col-span-3 lg:mx-0 lg:border-0 lg:bg-transparent lg:px-0 lg:backdrop-blur-none">
          <ul className="no-scrollbar flex gap-7 overflow-x-auto py-4 lg:sticky lg:top-32 lg:block lg:space-y-3 lg:overflow-visible lg:py-0">
            {groups.map((g) => <li key={g.name} className="shrink-0"><a href={`#${slug(g.name)}`} className="text-[0.72rem] uppercase tracking-[0.2em] text-stone transition hover:text-forest">{g.name}</a></li>)}
          </ul>
        </nav>
        <div className="min-w-0 space-y-20 lg:col-span-8 lg:col-start-5">
          {groups.map((g) => (
            <section key={g.name} id={slug(g.name)} className="scroll-mt-44 lg:scroll-mt-32" aria-labelledby={`h-${slug(g.name)}`}>
              <h2 id={`h-${slug(g.name)}`} className="display-md text-forest">{g.name}</h2>
              <div className="mt-8 border-t border-ink/15">
                {g.items.map((f) => (
                  <details key={f.id} className="group border-b border-ink/15">
                    <summary className="flex cursor-pointer list-none items-start justify-between gap-6 py-6 font-display text-[1.45rem] leading-snug text-forest [&::-webkit-details-marker]:hidden">
                      {f.question}
                      <Plus className="mt-1.5 h-5 w-5 shrink-0 transition duration-500 group-open:rotate-45" strokeWidth={1.3} aria-hidden />
                    </summary>
                    <div className="prose-spa max-w-2xl pb-8 text-[16px]" dangerouslySetInnerHTML={{ __html: renderMarkdown(f.answer) }} />
                  </details>
                ))}
              </div>
            </section>
          ))}
          <div className="bg-linen p-10 sm:p-14">
            <p className="display-md text-forest">Still wondering?</p>
            <p className="mt-4 max-w-md text-stone">We’re happy to help you choose a treatment or answer a health question in confidence.</p>
            <div className="mt-8 flex flex-wrap gap-8">
              <a href={site.whatsappUrl} target="_blank" rel="noopener noreferrer" className="btn-primary">WhatsApp us</a>
              <Link href="/contact" className="link-line self-center text-forest">Other ways to reach us</Link>
            </div>
          </div>
        </div>
      </section>
      <JsonLd data={{ "@context": "https://schema.org", "@type": "FAQPage", mainEntity: faqs.map((f) => ({ "@type": "Question", name: f.question, acceptedAnswer: { "@type": "Answer", text: f.answer } })) }} />
    </>
  );
}
