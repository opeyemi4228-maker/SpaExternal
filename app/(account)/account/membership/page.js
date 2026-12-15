import Link from "next/link";
import { redirect } from "next/navigation";
import { db } from "@/lib/db";
import { getCurrentClient } from "@/lib/session";
import { getRules } from "@/lib/settings";
import { naira } from "@/lib/money";
import { fmtDate } from "@/lib/time";
import { Breadcrumbs, Notice } from "@/components/ui";
import MembershipControls from "@/components/account/MembershipControls";

export const dynamic = "force-dynamic";
export const metadata = { title: "My membership", robots: { index: false } };

const STATUS = { ACTIVE: "Active", PAUSED: "Paused", PAST_DUE: "Payment due", PENDING: "Awaiting payment" };

export default async function MyMembershipPage({ searchParams }) {
  const client = await getCurrentClient();
  if (!client) redirect("/login?next=/account/membership");
  const { welcome } = await searchParams;
  const [sub, rules] = await Promise.all([
    db.subscription.findFirst({ where: { clientId: client.id, status: { in: ["ACTIVE", "PAST_DUE", "PAUSED", "PENDING"] } }, include: { plan: true, credits: { where: { remaining: { gt: 0 }, expiresAt: { gt: new Date() } }, include: { service: true } } }, orderBy: { createdAt: "desc" } }),
    getRules(),
  ]);

  return (
    <div className="container-page max-w-5xl py-14 sm:py-20">
      <Breadcrumbs items={[{ name: "My account", href: "/account" }, { name: "Membership", href: "/account/membership" }]} />
      {welcome && sub?.status === "ACTIVE" && <Notice tone="success" className="mt-10" title={`Welcome to ${sub.plan.name}.`}>Your credits are ready to use. Book whenever you like.</Notice>}
      {!sub || sub.status === "PENDING" ? (
        <div className="mt-12">
          <h1 className="display-lg text-forest">No active <em>membership</em></h1>
          <p className="mt-6 max-w-lg text-stone">{sub?.status === "PENDING" ? "Your last payment wasn't completed, so the membership hasn't started." : "A treatment every month and member prices on everything else."}</p>
          <Link href="/memberships" className="btn-primary mt-10">See plans</Link>
        </div>
      ) : (
        <>
          <header className="mt-12 flex flex-wrap items-end justify-between gap-8">
            <div>
              <p className="eyebrow">{STATUS[sub.status]}{sub.cancelAtPeriodEnd && " · ending"}</p>
              <h1 className="display-lg mt-5 text-forest">{sub.plan.name}</h1>
            </div>
            <p className="font-display text-4xl font-light text-forest">{naira(sub.plan.price)}<span className="ml-2 font-sans text-sm text-stone">/ month</span></p>
          </header>
          {sub.status === "PAST_DUE" && <Notice tone="warn" className="mt-8">Your last renewal didn’t go through. We’ll retry automatically; make sure your card has funds, or message us to pay another way.</Notice>}
          <dl className="mt-12 grid gap-px border-y border-ink/15 bg-ink/15 sm:grid-cols-3">
            {[
              ["Member since", sub.startedAt ? fmtDate(sub.startedAt) : "Not yet"],
              [sub.cancelAtPeriodEnd ? "Ends" : sub.status === "PAUSED" ? "Paused until" : "Renews", fmtDate((sub.status === "PAUSED" ? sub.pausedUntil : sub.currentPeriodEnd) ?? new Date())],
              ["Minimum term ends", sub.minTermEnd ? fmtDate(sub.minTermEnd) : "None"],
            ].map(([k, v]) => <div key={k} className="bg-cream px-6 py-6"><dt className="eyebrow-plain">{k}</dt><dd className="mt-2 font-display text-2xl text-forest">{v}</dd></div>)}
          </dl>
          <div className="mt-16 grid gap-16 lg:grid-cols-2">
            <section aria-labelledby="mc">
              <h2 id="mc" className="display-md text-forest">Your credits</h2>
              {sub.credits.length ? (
                <ul className="mt-8 divide-y divide-ink/10 border-y border-ink/10">
                  {sub.credits.map((c) => (
                    <li key={c.id} className="flex items-center justify-between gap-4 py-5">
                      <span><span className="block text-[15px]">{c.service.name}</span><span className="text-sm text-stone">{c.remaining} left · use by {fmtDate(c.expiresAt)}</span></span>
                      <Link href={`/book?service=${c.service.slug}`} className="link-line text-forest">Book</Link>
                    </li>
                  ))}
                </ul>
              ) : <p className="mt-6 text-stone">This month’s credits have been used. New ones arrive when your membership renews.</p>}
              <ul className="mt-10 space-y-2 text-sm text-stone">{sub.plan.perks.map((p) => <li key={p}>{p}</li>)}</ul>
            </section>
            <section aria-label="Manage membership">
              <MembershipControls status={sub.status} cancelAtPeriodEnd={sub.cancelAtPeriodEnd} pauseDaysLeft={Math.max(0, rules.membership.maxPauseDaysPerYear - sub.pauseDaysUsedThisYear)} />
            </section>
          </div>
        </>
      )}
    </div>
  );
}
