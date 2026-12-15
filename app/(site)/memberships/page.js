import Link from "next/link";
import { Check } from "lucide-react";
import { getMembershipPlans } from "@/lib/catalog";
import { getCurrentClient } from "@/lib/session";
import { getRules } from "@/lib/settings";
import { db } from "@/lib/db";
import { naira } from "@/lib/money";
import { IMG } from "@/lib/images";
import { PageHero, Notice } from "@/components/ui";
import { JoinButton } from "@/components/account/MembershipControls";

export const dynamic = "force-dynamic";
export const metadata = {
  title: "Memberships",
  description: "A treatment every month, member prices on everything else and priority booking at ESB Brand's Rejuvenating Spa & Aesthetics, Abuja.",
  alternates: { canonical: "/memberships" },
};

const STEPS = [
  ["Choose a plan", "Pay the first month online. Your credits arrive straight away."],
  ["Book as usual", "Credits and member prices apply automatically when you book or shop."],
  ["Pause or cancel online", "Up to a month's pause a year. Cancel any time after the minimum term."],
];

export default async function MembershipsPage({ searchParams }) {
  const { payment } = await searchParams;
  const [plans, client, rules] = await Promise.all([getMembershipPlans(), getCurrentClient(), getRules()]);
  const current = client ? await db.subscription.findFirst({ where: { clientId: client.id, status: { in: ["ACTIVE", "PAST_DUE", "PAUSED"] } }, include: { plan: true } }) : null;

  return (
    <>
      <PageHero image={IMG.yogaSunset} crumbs={[{ name: "Memberships", href: "/memberships" }]} eyebrow="Memberships" title={<>Make self care a <em>habit.</em></>} intro="A treatment every month, member prices on everything else, and first pick of weekend appointments." />

      <section className="container-page py-20 sm:py-28">
        {payment === "failed" && <Notice tone="danger" className="mb-10">Your payment didn’t go through, so nothing was charged. Please try again.</Notice>}
        {current && (
          <Notice tone="success" className="mb-10">You’re a {current.plan.name} member. <Link href="/account/membership" className="link">Manage your membership</Link>.</Notice>
        )}

        <div className="grid gap-px bg-ink/15 lg:grid-cols-3">
          {plans.map((p, i) => (
            <article key={p.id} className={`relative flex flex-col p-8 sm:p-10 ${p.isFeatured ? "bg-forest text-cream" : "bg-cream"}`} data-reveal data-reveal-delay={i * 120}>
              {p.isFeatured && <p className="absolute right-8 top-8 text-[0.62rem] uppercase tracking-[0.22em] text-sand">Most chosen</p>}
              <p className={`eyebrow-plain ${p.isFeatured ? "text-sand" : ""}`}>0{i + 1}</p>
              <h2 className="mt-6 text-[2.6rem] font-light leading-none">{p.name}</h2>
              {p.tagline && <p className={`mt-3 font-display text-xl italic ${p.isFeatured ? "text-cream/75" : "text-stone"}`}>{p.tagline}</p>}
              <p className="mt-10 flex items-baseline gap-2">
                <span className="font-display text-6xl font-light">{naira(p.price)}</span>
                <span className={`text-sm ${p.isFeatured ? "text-cream/70" : "text-stone"}`}>/ month</span>
              </p>
              <ul className={`mt-10 flex-1 space-y-4 border-t pt-8 text-[15px] ${p.isFeatured ? "border-cream/20" : "border-ink/15"}`}>
                {p.perks.map((perk) => (
                  <li key={perk} className="flex gap-3"><Check className={`mt-1 h-4 w-4 shrink-0 ${p.isFeatured ? "text-sand" : "text-clay"}`} strokeWidth={1.5} aria-hidden />{perk}</li>
                ))}
              </ul>
              <p className={`mt-8 text-xs ${p.isFeatured ? "text-cream/60" : "text-stone"}`}>{p.minTermMonths}-month minimum, then month to month.</p>
              <div className="mt-6">
                {current ? (
                  <p className={`text-sm ${p.isFeatured ? "text-cream/80" : "text-stone"}`}>{current.planId === p.id ? "Your current plan" : "Contact us to switch plans"}</p>
                ) : client ? (
                  <JoinButton planSlug={p.slug} label={`Join ${p.name}`} needsEmail={!client.email} tone={p.isFeatured ? "light" : "dark"} className={p.isFeatured ? "btn-light w-full" : "btn-primary w-full"} />
                ) : (
                  <Link href={`/login?next=${encodeURIComponent("/memberships")}`} className={p.isFeatured ? "btn-light w-full" : "btn-primary w-full"}>Sign in to join</Link>
                )}
              </div>
            </article>
          ))}
        </div>
      </section>

      <section className="container-page">
        <div className="grid gap-16 border-t border-ink/15 pt-20 lg:grid-cols-12">
          <h2 className="display-md text-forest lg:col-span-4" data-reveal>How it <em>works</em></h2>
          <ol className="grid gap-12 sm:grid-cols-3 lg:col-span-8">
            {STEPS.map(([t, d], i) => (
              <li key={t} data-reveal data-reveal-delay={i * 100}>
                <span className="font-display text-5xl font-light text-clay">0{i + 1}</span>
                <p className="mt-5 font-display text-2xl text-forest">{t}</p>
                <p className="mt-2 text-[15px] leading-relaxed text-stone">{d}</p>
              </li>
            ))}
          </ol>
        </div>
        <p className="mt-16 text-sm text-stone">Memberships renew monthly by card. Pause for up to {rules.membership.maxPauseDaysPerYear} days a year. See the <Link href="/faq#memberships" className="link">membership FAQ</Link>.</p>
      </section>
    </>
  );
}
