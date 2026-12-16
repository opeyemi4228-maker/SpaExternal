import { notFound } from "next/navigation";
import { Check, Clock, CalendarDays, Users } from "lucide-react";
import { getCourse } from "@/lib/institute";
import { naira } from "@/lib/money";
import { fmtDateLong } from "@/lib/time";
import { renderMarkdown } from "@/lib/markdown";
import { PageHero } from "@/components/ui";
import ApplicationForm from "@/components/institute/ApplicationForm";

export const revalidate = 300;

export async function generateMetadata({ params }) {
  const { slug } = await params;
  const c = await getCourse(slug);
  if (!c) return {};
  return {
    title: `${c.title} · Skin Institute`,
    description: `${c.summary} Fee ${naira(c.fee)}, ${c.duration}. Apply and pay online.`,
    alternates: { canonical: `/institute/${c.slug}` },
  };
}

const range = (i) => (i.endDate ? `${fmtDateLong(i.startDate)} to ${fmtDateLong(i.endDate)}` : `Starts ${fmtDateLong(i.startDate)}`);

export default async function CoursePage({ params }) {
  const { slug } = await params;
  const c = await getCourse(slug);
  if (!c) notFound();
  const intakes = c.intakes.map((i) => ({ id: i.id, label: range(i), schedule: i.schedule, seatsLeft: i.seatsLeft, canApply: i.canApply }));

  const ld = {
    "@context": "https://schema.org",
    "@type": "Course",
    name: c.title,
    description: c.summary,
    provider: { "@type": "Organization", name: "ESB Brand Skin Institute" },
    offers: { "@type": "Offer", price: c.fee, priceCurrency: "NGN", category: "Paid" },
    hasCourseInstance: c.intakes.map((i) => ({ "@type": "CourseInstance", courseMode: "Onsite", startDate: i.startDate.toISOString(), ...(i.endDate ? { endDate: i.endDate.toISOString() } : {}) })),
  };

  return (
    <>
      <PageHero
        image={c.image ?? undefined}
        crumbs={[{ name: "Skin Institute", href: "/institute" }, { name: c.title, href: `/institute/${c.slug}` }]}
        eyebrow={c.level ?? "Skin Institute"}
        title={c.title}
        intro={c.summary}
      />
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(ld).replace(/</g, "\\u003c") }} />

      <section className="container-page grid gap-14 py-16 sm:py-20 lg:grid-cols-[1fr_1.1fr] lg:gap-20">
        <div>
          <dl className="grid grid-cols-2 gap-6 border-y border-ink/10 py-6 text-sm sm:grid-cols-3">
            <div>
              <dt className="text-stone">Fee</dt>
              <dd className="mt-1 font-display text-2xl text-ink">{naira(c.fee)}</dd>
              {c.deposit ? <dd className="text-xs text-stone">or {naira(c.deposit)} deposit</dd> : null}
            </div>
            <div>
              <dt className="text-stone">Duration</dt>
              <dd className="mt-1 flex items-center gap-1.5 text-ink"><Clock className="h-3.5 w-3.5 text-stone" aria-hidden />{c.duration}</dd>
            </div>
            {c.intakes.length > 0 && (
              <div>
                <dt className="text-stone">Class size</dt>
                <dd className="mt-1 flex items-center gap-1.5 text-ink"><Users className="h-3.5 w-3.5 text-stone" aria-hidden />Up to {Math.max(...c.intakes.map((i) => i.seats))} students</dd>
              </div>
            )}
          </dl>

          <div className="prose-spa mt-10" dangerouslySetInnerHTML={{ __html: renderMarkdown(c.description) }} />

          {c.outcomes.length > 0 && (
            <>
              <h2 className="mt-12 font-display text-3xl text-forest">You will learn to</h2>
              <ul className="mt-6 divide-y divide-ink/10 border-y border-ink/10">
                {c.outcomes.map((o) => (
                  <li key={o} className="flex items-start gap-4 py-4 text-[16px] text-ink">
                    <Check className="mt-1 h-4 w-4 shrink-0 text-clay" strokeWidth={1.6} aria-hidden />{o}
                  </li>
                ))}
              </ul>
            </>
          )}

          <h2 className="mt-12 font-display text-3xl text-forest">Dates</h2>
          {c.intakes.length ? (
            <ul className="mt-6 space-y-3">
              {c.intakes.map((i) => (
                <li key={i.id} className="flex items-center justify-between gap-4 border-b border-ink/10 pb-3 text-[15px]">
                  <span className="flex items-start gap-2.5 text-ink">
                    <CalendarDays className="mt-1 h-4 w-4 shrink-0 text-stone" aria-hidden />
                    <span>{range(i)}{i.schedule && <span className="block text-sm text-stone">{i.schedule}</span>}</span>
                  </span>
                  <span className={`shrink-0 text-sm ${!i.canApply ? "text-stone" : i.seatsLeft <= 3 ? "text-clay" : "text-stone"}`}>{i.canApply ? `${i.seatsLeft} left` : "Full"}</span>
                </li>
              ))}
            </ul>
          ) : (
            <p className="mt-4 text-stone">New dates coming soon.</p>
          )}
        </div>

        <div id="apply" className="scroll-mt-24 lg:sticky lg:top-28 lg:self-start">
          <h2 className="display-md text-forest">Apply <em>and pay</em></h2>
          <p className="mt-4 max-w-lg text-stone">Your seat is held as soon as payment is received. We then confirm your place and send what you need before day one.</p>
          <div className="mt-8">
            <ApplicationForm course={{ fee: c.fee, deposit: c.deposit }} intakes={intakes} />
          </div>
        </div>
      </section>
    </>
  );
}
