import Link from "next/link";
import { redirect } from "next/navigation";
import { ArrowUpRight, CalendarCheck } from "lucide-react";
import { db } from "@/lib/db";
import { getCurrentClient } from "@/lib/session";
import { getRules } from "@/lib/settings";
import { ORDER_STATUS_LABEL } from "@/lib/orders";
import { naira } from "@/lib/money";
import { fmtDate, fmtDateLong, fmtTime } from "@/lib/time";
import { SITE_URL } from "@/lib/seo";
import { signOutAction } from "@/app/actions/account";
import ProfileForm from "@/components/account/ProfileForm";
import CopyButton from "@/components/account/CopyButton";

export const dynamic = "force-dynamic";
export const metadata = { title: "My account", robots: { index: false } };

const BOOKING_LABEL = { PENDING_PAYMENT: "Awaiting deposit", BOOKED: "Booked", CONFIRMED: "Confirmed", CHECKED_IN: "Checked in", IN_TREATMENT: "In treatment", COMPLETED: "Completed", NO_SHOW: "Missed", CANCELLED: "Cancelled" };

function Section({ id, title, action, children }) {
  return (
    <section id={id} className="scroll-mt-32 border-t border-ink/15 pt-10" aria-labelledby={`h-${id}`}>
      <div className="flex flex-wrap items-end justify-between gap-4">
        <h2 id={`h-${id}`} className="display-md text-forest">{title}</h2>
        {action}
      </div>
      <div className="mt-8">{children}</div>
    </section>
  );
}

export default async function AccountPage() {
  const client = await getCurrentClient();
  if (!client) redirect("/login?next=/account");
  const now = new Date();
  const [upcoming, past, orders, credits, sub, rules] = await Promise.all([
    db.booking.findMany({ where: { clientId: client.id, start: { gte: now }, status: { in: ["PENDING_PAYMENT", "BOOKED", "CONFIRMED"] } }, include: { items: { include: { service: true, staff: true } } }, orderBy: { start: "asc" } }),
    db.booking.findMany({ where: { clientId: client.id, OR: [{ start: { lt: now } }, { status: { in: ["COMPLETED", "CANCELLED", "NO_SHOW"] } }] }, include: { items: { include: { service: true } } }, orderBy: { start: "desc" }, take: 6 }),
    db.order.findMany({ where: { clientId: client.id, status: { not: "PENDING_PAYMENT" } }, include: { items: true }, orderBy: { createdAt: "desc" }, take: 6 }),
    db.clientCredit.findMany({ where: { clientId: client.id, remaining: { gt: 0 }, expiresAt: { gt: now } }, include: { service: true }, orderBy: { expiresAt: "asc" } }),
    db.subscription.findFirst({ where: { clientId: client.id, status: { in: ["ACTIVE", "PAST_DUE", "PAUSED"] } }, include: { plan: true } }),
    getRules(),
  ]);
  const referralUrl = `${SITE_URL}/r/${client.referralCode}`;

  return (
    <div className="container-page py-14 sm:py-20">
      <header className="flex flex-wrap items-end justify-between gap-8">
        <div>
          <p className="eyebrow">My account</p>
          <h1 className="display-lg mt-5 text-forest">Hello, <em>{client.firstName}.</em></h1>
        </div>
        <div className="flex flex-wrap items-center gap-6">
          <Link href="/book" className="btn-primary"><CalendarCheck className="h-4 w-4" strokeWidth={1.4} aria-hidden />Book a treatment</Link>
          <form action={signOutAction}><button type="submit" className="link-line text-stone">Sign out</button></form>
        </div>
      </header>

      {/* Wallet */}
      <dl className="mt-14 grid grid-cols-2 gap-px border-y border-ink/15 bg-ink/15 lg:grid-cols-4">
        {[
          ["Store credit", naira(client.storeCredit), "Use it on any booking or order"],
          ["Loyalty points", client.loyaltyPoints.toLocaleString(), `${client.tier.charAt(0)}${client.tier.slice(1).toLowerCase()} tier`],
          ["Treatment credits", credits.reduce((s, c) => s + c.remaining, 0), credits[0] ? `Next expiry ${fmtDate(credits[0].expiresAt)}` : "From packages & memberships"],
          ["Membership", sub ? sub.plan.name : "None", sub ? (sub.status === "PAUSED" ? "Paused" : sub.status === "PAST_DUE" ? "Payment due" : "Active") : <Link key="m" href="/memberships" className="link">See plans</Link>],
        ].map(([k, v, hint]) => (
          <div key={k} className="bg-cream px-4 py-7 sm:px-6">
            <dt className="eyebrow-plain">{k}</dt>
            <dd className="mt-3 font-display text-4xl font-light text-forest">{v}</dd>
            <dd className="mt-1 text-xs text-stone">{hint}</dd>
          </div>
        ))}
      </dl>

      <div className="mt-20 grid gap-20 lg:grid-cols-12">
        <nav aria-label="Account sections" className="hidden lg:col-span-2 lg:block">
          <ul className="sticky top-32 space-y-3 text-[0.7rem] uppercase tracking-[0.2em] text-stone">
            {[["appointments", "Appointments"], ["credits", "Credits"], ["orders", "Orders"], ["membership", "Membership"], ["refer", "Refer a friend"], ["profile", "Profile"]].map(([id, l]) => (
              <li key={id}><a href={`#${id}`} className="hover:text-forest">{l}</a></li>
            ))}
          </ul>
        </nav>

        <div className="space-y-20 lg:col-span-9 lg:col-start-4">
          <Section id="appointments" title="Appointments">
            {upcoming.length ? (
              <ul className="divide-y divide-ink/10 border-y border-ink/10">
                {upcoming.map((b) => (
                  <li key={b.id}>
                    <Link href={`/booking/${b.manageToken}`} className="group grid gap-3 py-6 sm:grid-cols-[11rem_1fr_auto] sm:items-center">
                      <span><span className="block font-display text-2xl text-forest">{fmtDateLong(b.start).split(",").slice(0, 2).join(",")}</span><span className="text-sm text-stone">{fmtTime(b.start)}</span></span>
                      <span>
                        <span className="block text-[15px]">{b.items.map((i) => i.service.name).join(" + ")}</span>
                        <span className="text-sm text-stone">{b.items[0]?.staff ? `with ${b.items[0].staff.firstName}` : "Any therapist"} · {BOOKING_LABEL[b.status]}</span>
                      </span>
                      <span className="link-line text-forest">Manage <ArrowUpRight className="h-3.5 w-3.5" aria-hidden /></span>
                    </Link>
                  </li>
                ))}
              </ul>
            ) : (
              <p className="text-stone">Nothing booked yet. <Link href="/book" className="link">Find a time</Link> — it takes under two minutes.</p>
            )}
            {past.length > 0 && (
              <details className="mt-10">
                <summary className="cursor-pointer text-[0.7rem] uppercase tracking-[0.2em] text-stone">Past visits</summary>
                <ul className="mt-5 space-y-3 text-[15px]">
                  {past.map((b) => (
                    <li key={b.id} className="flex flex-wrap justify-between gap-3">
                      <span>{fmtDate(b.start)} · {b.items.map((i) => i.service.name).join(" + ")}</span>
                      <span className="flex gap-5 text-sm">
                        <span className="text-stone">{BOOKING_LABEL[b.status]}</span>
                        {b.status === "COMPLETED" && <Link href={`/booking/${b.manageToken}/review`} className="link">Review</Link>}
                        {b.items[0] && <Link href={`/book?service=${b.items[0].service.slug}`} className="link">Book again</Link>}
                      </span>
                    </li>
                  ))}
                </ul>
              </details>
            )}
          </Section>

          <Section id="credits" title="Treatment credits">
            {credits.length ? (
              <ul className="grid gap-4 sm:grid-cols-2">
                {credits.map((c) => (
                  <li key={c.id} className="card flex items-start justify-between gap-4 p-6">
                    <div><p className="font-display text-2xl text-forest">{c.service.name}</p><p className="mt-1 text-sm text-stone">{c.remaining} of {c.total} left · use by {fmtDate(c.expiresAt)}</p></div>
                    <Link href={`/book?service=${c.service.slug}`} className="link-line shrink-0 text-forest">Book</Link>
                  </li>
                ))}
              </ul>
            ) : (
              <p className="text-stone">Credits from <Link href="/packages" className="link">packages</Link> and <Link href="/memberships" className="link">memberships</Link> appear here, and are applied automatically when you book.</p>
            )}
          </Section>

          <Section id="orders" title="Orders" action={<Link href="/shop" className="link-line text-forest">Shop</Link>}>
            {orders.length ? (
              <ul className="divide-y divide-ink/10 border-y border-ink/10">
                {orders.map((o) => (
                  <li key={o.id}>
                    <Link href={`/orders/${o.accessToken}`} className="grid gap-2 py-5 sm:grid-cols-[9rem_1fr_auto_auto] sm:items-center sm:gap-6">
                      <span className="text-sm text-stone">{fmtDate(o.createdAt)}</span>
                      <span className="text-[15px]">{o.items.map((i) => i.name).join(", ")}</span>
                      <span className="text-sm text-stone">{ORDER_STATUS_LABEL[o.status]}</span>
                      <span className="font-medium tabular-nums">{naira(o.total)}</span>
                    </Link>
                  </li>
                ))}
              </ul>
            ) : (
              <p className="text-stone">No orders yet.</p>
            )}
          </Section>

          <Section id="membership" title="Membership" action={sub && <Link href="/account/membership" className="link-line text-forest">Manage</Link>}>
            {sub ? (
              <p className="text-[17px]">{sub.plan.name} · {naira(sub.plan.price)} a month{sub.currentPeriodEnd && <> · {sub.cancelAtPeriodEnd ? "ends" : "renews"} {fmtDate(sub.currentPeriodEnd)}</>}</p>
            ) : (
              <p className="text-stone">A monthly treatment and member prices on everything else. <Link href="/memberships" className="link">Compare plans</Link>.</p>
            )}
          </Section>

          <Section id="refer" title="Refer a friend">
            <p className="max-w-xl text-stone">Give friends {naira(rules.referral.reward)} off their first visit. When they’ve been, you get {naira(rules.referral.reward)} in store credit too.</p>
            <div className="mt-6 flex flex-wrap items-center gap-6 bg-linen px-6 py-5">
              <code className="font-display text-xl text-forest">{referralUrl.replace(/^https?:\/\//, "")}</code>
              <CopyButton text={referralUrl} />
            </div>
          </Section>

          <Section id="profile" title="Profile">
            <ProfileForm client={client} />
          </Section>
        </div>
      </div>
    </div>
  );
}
