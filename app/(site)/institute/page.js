import Link from "next/link";
import Image from "next/image";
import { ArrowRight, MessageCircle, CalendarDays, Clock } from "lucide-react";
import { getBranchLive } from "@/lib/branch-status";
import { branchBySlug } from "@/lib/branches";
import { getCourses } from "@/lib/institute";
import { naira } from "@/lib/money";
import { fmtDateLong } from "@/lib/time";
import { Notice } from "@/components/ui";
import EnquiryForm from "@/components/forms/EnquiryForm";
import { BranchHero, JumpLinks, MoreBranches, branchMetadata, whatsappFor } from "@/components/branches/parts";

export const revalidate = 300;
export const metadata = branchMetadata(
  branchBySlug("institute"),
  "Skin Institute by ESB Brand, Abuja: hands-on skin care courses taught by the founder. See fees and start dates, then apply and pay online."
);

const STEPS = [
  ["Choose a course", "Read what each course covers, its fee and its start dates."],
  ["Apply online", "Tell us a little about yourself. No experience is needed."],
  ["Pay to hold your seat", "Pay the full fee, or a deposit where the course offers one, by card, transfer or USSD."],
  ["Start learning", "We confirm your place and send everything you need before day one."],
];

export default async function InstitutePage({ searchParams }) {
  const sp = await searchParams;
  const [branch, courses] = await Promise.all([getBranchLive("institute"), getCourses()]);
  const wa = await whatsappFor(branch);

  return (
    <>
      <BranchHero branch={branch}>
        <div className="mt-8 flex flex-wrap gap-3">
          <a href="#courses" className="btn-primary">See courses and dates</a>
          <a href="#ask" className="btn-ghost-light">Ask about training</a>
        </div>
      </BranchHero>
      <JumpLinks links={[["#courses", "Courses"], ["#how", "How to apply"], ["#ask", "Ask a question"]]} />

      {sp.payment === "failed" && (
        <div className="container-page pt-10">
          <Notice tone="warn" title="Your payment didn't go through">Nothing was charged. Choose your course again to retry, or WhatsApp us and we will help.</Notice>
        </div>
      )}

      <section id="courses" className="container-page scroll-mt-24 py-20 sm:py-24" aria-labelledby="courses-title">
        <div className="max-w-2xl">
          <p className="eyebrow">Courses</p>
          <h2 id="courses-title" className="display-md mt-4 text-forest">Learn skin, <em>hands on</em></h2>
          <p className="mt-5 text-[17px] leading-relaxed text-stone">Taught by the founder, for anyone who wants to learn about skin, whether you are starting out or already working in beauty.</p>
        </div>

        {courses.length ? (
          <ul className="mt-14 grid gap-8 lg:grid-cols-2">
            {courses.map((c) => {
              const next = c.intakes.find((i) => i.canApply);
              return (
                <li key={c.id}>
                  <article className="group relative flex h-full flex-col border border-ink/10 bg-paper transition-colors hover:border-ink/30">
                    {c.image && (
                      <div className="zoom-frame relative aspect-[16/9] overflow-hidden">
                        <Image src={c.image} alt="" fill sizes="(min-width:1024px) 50vw, 100vw" className="object-cover" />
                      </div>
                    )}
                    <div className="flex flex-1 flex-col p-6 sm:p-8">
                      {c.level && <p className="eyebrow-plain text-stone">{c.level}</p>}
                      <h3 className="mt-2 font-display text-[2rem] leading-tight text-ink">
                        <Link href={`/institute/${c.slug}`} className="after:absolute after:inset-0">{c.title}</Link>
                      </h3>
                      <p className="mt-3 text-[15px] leading-relaxed text-stone">{c.summary}</p>
                      <dl className="mt-6 grid grid-cols-2 gap-4 border-t border-ink/10 pt-5 text-sm">
                        <div>
                          <dt className="text-stone">Fee</dt>
                          <dd className="mt-1 font-medium text-ink">{naira(c.fee)}{c.deposit ? <span className="block text-xs font-normal text-stone">or {naira(c.deposit)} deposit</span> : null}</dd>
                        </div>
                        <div>
                          <dt className="text-stone">Duration</dt>
                          <dd className="mt-1 flex items-center gap-1.5 text-ink"><Clock className="h-3.5 w-3.5 text-stone" aria-hidden />{c.duration}</dd>
                        </div>
                        <div className="col-span-2">
                          <dt className="text-stone">Next start date</dt>
                          <dd className="mt-1 flex items-center gap-1.5 text-ink">
                            <CalendarDays className="h-3.5 w-3.5 text-stone" aria-hidden />
                            {next ? <>{fmtDateLong(next.startDate)} <span className={next.seatsLeft <= 3 ? "text-clay" : "text-stone"}>· {next.seatsLeft} seat{next.seatsLeft === 1 ? "" : "s"} left</span></> : "New dates coming soon"}
                          </dd>
                        </div>
                      </dl>
                      <span className="link-line mt-auto self-start pt-6 text-ink">{next ? "See dates and apply" : "See the course"} <ArrowRight className="h-3.5 w-3.5 transition-transform group-hover:translate-x-0.5" aria-hidden /></span>
                    </div>
                  </article>
                </li>
              );
            })}
          </ul>
        ) : (
          <p className="mt-10 text-stone">Course dates are being finalised. <a href="#ask" className="link">Ask us</a> and we will tell you when applications open.</p>
        )}
      </section>

      <section id="how" className="scroll-mt-24 bg-forest-deep text-cream" aria-labelledby="how-title">
        <div className="container-page py-20 sm:py-24">
          <p className="eyebrow text-[#e9c39e]">How to apply</p>
          <h2 id="how-title" className="display-md mt-4">Four steps <em>to your seat</em></h2>
          <ol className="mt-12 grid gap-8 sm:grid-cols-2 lg:grid-cols-4">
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

      <section id="ask" className="scroll-mt-24 border-t border-ink/10 bg-linen/60" aria-labelledby="ask-title">
        <div className="container-page grid gap-12 py-20 sm:py-24 lg:grid-cols-[1fr_1.3fr] lg:gap-20">
          <div>
            <p className="eyebrow">Questions first?</p>
            <h2 id="ask-title" className="display-md mt-4 text-forest">Ask about <em>training</em></h2>
            <p className="mt-5 max-w-md text-[17px] leading-relaxed text-stone">Not sure which course fits, or want a date that isn&apos;t listed? Tell us a little about yourself and we will help.</p>
            <a href={wa} target="_blank" rel="noopener noreferrer" className="btn-outline mt-8"><MessageCircle className="h-4 w-4" aria-hidden />WhatsApp us</a>
          </div>
          <EnquiryForm type="INSTITUTE" submitLabel="Send" placeholder="What would you like to learn, and have you worked with skin before?" />
        </div>
      </section>

      <MoreBranches current="institute" />
    </>
  );
}
