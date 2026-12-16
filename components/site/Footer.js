import Link from "next/link";
import Image from "next/image";
import { ArrowUpRight } from "lucide-react";
import { Instagram, Facebook, TikTok } from "@/components/ui/brand-icons";
import Logo from "@/components/Logo";
import { getSiteInfo } from "@/lib/site";
import { IMG } from "@/lib/images";
import NewsletterForm from "./NewsletterForm";

const COLUMNS = [
  { title: "Visit", links: [["Treatments", "/treatments"], ["Packages", "/packages"], ["Book online", "/book"], ["Memberships", "/memberships"], ["Corporate wellness", "/packages/enquire?type=CORPORATE"]] },
  { title: "Shop", links: [["All products", "/shop"], ["Skincare", "/shop/c/skincare"], ["Gift sets", "/shop/c/gift-sets"], ["Gift cards", "/gift-cards"], ["Delivery & returns", "/policies/refund-policy"]] },
  { title: "About", links: [["Our story", "/about"], ["Our team", "/about/team"], ["Gallery", "/about/gallery"], ["Journal", "/blog"], ["FAQ", "/faq"], ["Contact", "/contact"]] },
];

export default async function Footer() {
  const site = await getSiteInfo();
  const year = new Date().getFullYear();
  return (
    <footer className="mt-32 pb-16 sm:pb-0">
      {/* Closing invitation */}
      <section className="footer-band relative isolate overflow-hidden bg-forest-deep text-cream">
        <Image src={IMG.flowerBath} alt="" fill sizes="100vw" className="-z-10 object-cover opacity-35" />
        <div className="absolute inset-0 -z-10 bg-gradient-to-b from-forest-deep/40 to-forest-deep" />
        <div className="container-page flex flex-col items-start gap-10 py-28 sm:py-36 lg:flex-row lg:items-end lg:justify-between">
          <h2 className="display-lg max-w-3xl" data-reveal>
            Make time <em>for yourself.</em>
          </h2>
          <div className="flex flex-wrap gap-3" data-reveal data-reveal-delay="150">
            <Link href="/book" className="btn-light">Book a treatment</Link>
            <a href={site.whatsappUrl} target="_blank" rel="noopener noreferrer" className="btn-ghost-light">Ask us anything</a>
          </div>
        </div>
      </section>

      <div className="bg-forest-deep text-cream">
        <div className="container-page grid gap-16 border-t border-cream/10 py-20 lg:grid-cols-12">
          <div className="lg:col-span-4">
            <Logo tone="light" />
            <p className="mt-8 max-w-sm font-display text-2xl font-light leading-snug text-cream/85">
              Calm, in your inbox. Wellness notes, early access to offers, and 10% off your first visit.
            </p>
            <div className="mt-4 max-w-sm"><NewsletterForm /></div>
          </div>

          <div className="grid grid-cols-2 gap-10 sm:grid-cols-3 lg:col-span-5">
            {COLUMNS.map((col) => (
              <div key={col.title}>
                <p className="eyebrow-plain text-sand">{col.title}</p>
                <ul className="mt-6 space-y-3">
                  {col.links.map(([label, href]) => (
                    <li key={href}><Link href={href} className="text-[15px] text-cream/70 transition hover:text-cream">{label}</Link></li>
                  ))}
                </ul>
              </div>
            ))}
          </div>

          <div className="space-y-8 text-[15px] text-cream/70 lg:col-span-3">
            <div>
              <p className="eyebrow-plain text-sand">Find us</p>
              <a href={site.mapUrl} target="_blank" rel="noopener noreferrer" className="group mt-6 inline-flex items-start gap-2 hover:text-cream">
                {site.branch.address}, {site.branch.city}<ArrowUpRight className="mt-1 h-4 w-4 shrink-0 opacity-50 transition group-hover:opacity-100" strokeWidth={1.4} aria-hidden />
              </a>
              <a href={`tel:${site.branch.phone}`} className="mt-3 block hover:text-cream">{site.phoneDisplay}</a>
              <a href={`mailto:${site.branch.email}`} className="block hover:text-cream">{site.branch.email}</a>
            </div>
            <div>
              <p className="eyebrow-plain text-sand">Opening hours</p>
              <dl className="mt-6 space-y-1.5">
                {site.hoursRows.map((r) => (
                  <div key={r.days} className="flex justify-between gap-4"><dt>{r.days}</dt><dd className="text-cream/90">{r.hours}</dd></div>
                ))}
              </dl>
            </div>
            <div className="flex gap-2">
              {site.socials.instagram && <a href={site.socials.instagram} target="_blank" rel="noopener noreferrer" aria-label="Instagram" className="grid h-10 w-10 place-items-center rounded-full border border-cream/20 transition hover:border-cream hover:text-cream"><Instagram className="h-4 w-4" /></a>}
              {site.socials.facebook && <a href={site.socials.facebook} target="_blank" rel="noopener noreferrer" aria-label="Facebook" className="grid h-10 w-10 place-items-center rounded-full border border-cream/20 transition hover:border-cream hover:text-cream"><Facebook className="h-4 w-4" /></a>}
              {site.socials.tiktok && <a href={site.socials.tiktok} target="_blank" rel="noopener noreferrer" aria-label="TikTok" className="grid h-10 w-10 place-items-center rounded-full border border-cream/20 transition hover:border-cream hover:text-cream"><TikTok className="h-4 w-4" /></a>}
            </div>
          </div>
        </div>

        <div className="container-page overflow-hidden" aria-hidden>
          <p className="select-none whitespace-nowrap text-center font-display font-light leading-[0.8] text-cream/[0.06]" style={{ fontSize: "clamp(4rem, 15.5vw, 15rem)" }}>
            ESB Brand
          </p>
        </div>

        <div className="border-t border-cream/10">
          <div className="container-page flex flex-col gap-4 py-7 text-[0.7rem] uppercase tracking-[0.16em] text-cream/50 md:flex-row md:items-center md:justify-between">
            <p>
              © {year} ESB Brand
              <span className="mx-2 opacity-60" aria-hidden>·</span>
              Made by{" "}
              <a href="https://www.bitlayerx.com" target="_blank" rel="noopener" className="text-cream/70 underline-offset-4 hover:text-cream hover:underline">BitLayerx Technologies</a>
            </p>
            <ul className="flex flex-wrap gap-x-6 gap-y-2">
              <li><Link href="/policies/cancellation-policy" className="hover:text-cream">Cancellation</Link></li>
              <li><Link href="/policies/refund-policy" className="hover:text-cream">Refunds</Link></li>
              <li><Link href="/policies/privacy-policy" className="hover:text-cream">Privacy</Link></li>
              <li><Link href="/policies/terms" className="hover:text-cream">Terms</Link></li>
              <li><Link href="/policies/health-and-safety" className="hover:text-cream">Health & safety</Link></li>
            </ul>
            <p>Secure payments by Paystack</p>
          </div>
        </div>
      </div>
    </footer>
  );
}
