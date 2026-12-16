import Link from "next/link";
import Image from "next/image";
import { ArrowRight, ArrowUpRight, MapPin, Phone, MessageCircle } from "lucide-react";
import { IMG } from "@/lib/images";
import { getSiteInfo } from "@/lib/site";
import { BRAND } from "@/lib/branches";
import { getBranches } from "@/lib/branch-status";

export const revalidate = 300;
export const metadata = {
  title: { absolute: "ESB Brand | Spa, Derma, Skincare, Skin Institute & Dental in Abuja" },
  description:
    "ESB Brand brings together Rejuvenating Spa & Aesthetics, Derma Aesthetics & Pharmaceuticals, Skincare Kitchen, the Skin Institute and a dental clinic opening soon, in Abuja.",
  alternates: { canonical: "/" },
};

function BranchCard({ b, wide = false }) {
  const status = (
    <span className={`inline-flex items-center gap-2 text-[0.66rem] font-medium uppercase tracking-[0.2em] ${b.open ? "text-sage-dark" : "text-clay"}`}>
      <span className={`h-1.5 w-1.5 rounded-full ${b.open ? "bg-emerald-500" : "bg-clay"}`} aria-hidden />
      {b.open ? "Open" : "Opening soon"}
    </span>
  );
  return (
    <li className={wide ? "lg:col-span-2" : ""}>
      <Link href={b.href} className="group flex h-full flex-col border border-ink/10 bg-paper transition-colors duration-300 hover:border-ink/30">
        {b.image ? (
          <div className={`zoom-frame relative overflow-hidden ${wide ? "aspect-[16/9]" : "aspect-[4/3]"}`}>
            <Image src={b.image} alt="" fill sizes={wide ? "(min-width:1024px) 66vw, 100vw" : "(min-width:1024px) 33vw, (min-width:640px) 50vw, 100vw"} className="object-cover" />
          </div>
        ) : (
          <div className="grid aspect-[4/3] place-items-center bg-forest-deep text-cream">
            <p className="px-6 text-center font-display text-3xl italic text-[#f0d2b4]">A new branch of ESB Brand</p>
          </div>
        )}
        <div className="flex flex-1 flex-col p-6 sm:p-7">
          {status}
          <h3 className="mt-3 font-display text-[1.75rem] leading-tight text-ink">{b.name}</h3>
          <p className="mt-2 text-[15px] leading-relaxed text-stone">{b.line}</p>
          <span className="link-line mt-auto self-start pt-6 text-ink">
            {b.slug === "spa" ? "Visit the spa" : `Visit ${b.short}`} <ArrowRight className="h-3.5 w-3.5 transition-transform group-hover:translate-x-0.5" aria-hidden />
          </span>
        </div>
      </Link>
    </li>
  );
}

export default async function HomePage() {
  const [site, branches] = await Promise.all([getSiteInfo(), getBranches()]);
  const [spa, ...rest] = branches;

  return (
    <>
      {/* ── Hero: the brand, its promise, the two ways in ─────────── */}
      <section data-hero className="relative isolate flex min-h-[calc(100svh-3.5rem)] flex-col overflow-hidden bg-forest-deep text-cream lg:min-h-[min(100svh,56rem)]">
        <Image src={IMG.poolLoungeWide} alt="" fill priority sizes="100vw" className="-z-20 object-cover object-[60%_center]" />
        {/* Shade only where the words sit (bottom, and the left on desktop) so the room keeps its light. */}
        <div className="absolute inset-0 -z-10 bg-gradient-to-t from-forest-deep via-forest-deep/50 to-forest-deep/20 lg:via-forest-deep/25 lg:to-transparent" />
        <div className="absolute inset-0 -z-10 hidden bg-gradient-to-r from-forest-deep/85 via-forest-deep/40 to-transparent lg:block" />

        <div className="container-page flex flex-1 flex-col justify-end pb-16 pt-10 sm:pb-20">
          <p className="eyebrow text-[#e9c39e]">{BRAND.name} · Abuja</p>
          <h1 className="display-hero mt-5 max-w-[48rem] text-balance lg:max-w-none">
            Skin, body and smile,<br className="hidden lg:block" /> <em className="text-[#f0d2b4]">under one name.</em>
          </h1>
          <p className="mt-6 max-w-[36rem] text-base leading-relaxed text-cream/85 sm:text-[17px]">
            ESB Brand brings together a day spa, a derma and IV clinic, our own skincare kitchen and a skin institute, with a dental clinic opening soon. One standard of care across all five.
          </p>
          <div className="mt-8 flex flex-col gap-3 sm:flex-row sm:flex-wrap sm:items-center">
            <Link href="/book" className="btn-primary px-8 py-4">Book at the spa <ArrowRight className="h-4 w-4" aria-hidden /></Link>
            <a href="#branches" className="btn-ghost-light px-7 py-4">Explore our branches</a>
          </div>
        </div>
      </section>

      {/* ── The five branches ─────────────────────────────────────── */}
      <section id="branches" className="container-page scroll-mt-24 py-20 sm:py-28" aria-labelledby="branches-title">
        <div className="max-w-2xl">
          <p className="eyebrow">Our branches</p>
          <h2 id="branches-title" className="display-md mt-4 text-ink">Five branches, <em>one standard.</em></h2>
          <p className="mt-5 text-[17px] leading-relaxed text-stone">Each branch has its own specialists and its own space. Choose where you would like to start.</p>
        </div>
        <ul className="mt-12 grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
          <BranchCard b={spa} wide />
          {rest.map((b) => <BranchCard key={b.slug} b={b} />)}
        </ul>
      </section>

      {/* ── Visit ─────────────────────────────────────────────────── */}
      <section className="bg-forest-deep text-cream" aria-labelledby="visit-title">
        <div className="container-page grid gap-12 py-20 sm:py-24 lg:grid-cols-[1.1fr_1fr] lg:gap-20">
          <div>
            <p className="eyebrow text-[#e9c39e]">Visit us</p>
            <h2 id="visit-title" className="display-md mt-4">Find ESB Brand <em>in Abuja.</em></h2>
            <ul className="mt-8 space-y-4 text-[15px] text-cream/85">
              <li>
                <a href={site.mapUrl} target="_blank" rel="noopener noreferrer" className="group inline-flex items-start gap-3 hover:text-cream">
                  <MapPin className="mt-0.5 h-4 w-4 shrink-0 text-[#e9c39e]" strokeWidth={1.5} aria-hidden />
                  {site.branch.address}, {site.branch.city}
                  <ArrowUpRight className="mt-0.5 h-4 w-4 shrink-0 opacity-50 transition group-hover:opacity-100" strokeWidth={1.4} aria-hidden />
                </a>
              </li>
              <li><a href={`tel:${site.branch.phone}`} className="inline-flex items-center gap-3 hover:text-cream"><Phone className="h-4 w-4 text-[#e9c39e]" strokeWidth={1.5} aria-hidden />{site.phoneDisplay}</a></li>
              <li><a href={site.whatsappUrl} target="_blank" rel="noopener noreferrer" className="inline-flex items-center gap-3 hover:text-cream"><MessageCircle className="h-4 w-4 text-[#e9c39e]" strokeWidth={1.5} aria-hidden />WhatsApp us</a></li>
            </ul>
          </div>
          <div>
            <p className="eyebrow-plain text-sand">Opening hours</p>
            <dl className="mt-6 space-y-2 text-[15px]">
              {site.hoursRows.map((r) => (
                <div key={r.days} className="flex justify-between gap-6 border-b border-cream/10 pb-2"><dt className="text-cream/75">{r.days}</dt><dd>{r.hours}</dd></div>
              ))}
            </dl>
          </div>
        </div>
      </section>
    </>
  );
}
