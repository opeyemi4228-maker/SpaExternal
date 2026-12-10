import Link from "next/link";
import Image from "next/image";
import { notFound } from "next/navigation";
import { CalendarPlus, CheckCircle2, Clock, MapPin, User, HeartPulse, Star, Receipt } from "lucide-react";
import { getManagedBooking, managePolicy } from "@/lib/booking";
import { validIntakeForm } from "@/lib/clients";
import { fmtDateLong, fmtTime, fmtDuration } from "@/lib/time";
import { naira } from "@/lib/money";
import { Badge, Notice } from "@/components/ui";
import ManageActions from "@/components/booking/ManageActions";

export const dynamic = "force-dynamic";
export const metadata = { title: "Your booking", robots: { index: false, follow: false } };

const STATUS = {
  PENDING_PAYMENT: ["Awaiting payment", "warn"],
  BOOKED: ["Booked", "success"],
  CONFIRMED: ["Confirmed", "success"],
  CHECKED_IN: ["Checked in", "sage"],
  IN_TREATMENT: ["In treatment", "sage"],
  COMPLETED: ["Completed", "sage"],
  NO_SHOW: ["Missed", "danger"],
  CANCELLED: ["Cancelled", "danger"],
};

export default async function ManageBookingPage({ params, searchParams }) {
  const { token } = await params;
  const { new: isNew } = await searchParams;
  const b = await getManagedBooking(token);
  if (!b) notFound();
  const [policy, intake] = await Promise.all([managePolicy(b), validIntakeForm(b.clientId)]);
  const [label, tone] = STATUS[b.status];
  const first = b.items[0];
  const paid = b.payments.filter((p) => p.status === "SUCCESS").reduce((s, p) => s + p.amount, 0);
  const balance = Math.max(0, b.totalAmount - paid);
  const isPast = b.end < new Date();
  const multiGuest = b.items.some((i) => i.guestIndex > 0);

  return (
    <div className="container-page max-w-4xl py-12">
      {isNew && ["BOOKED", "CONFIRMED"].includes(b.status) && (
        <div className="mb-10 text-center animate-fade-up">
          <span className="mx-auto grid h-16 w-16 place-items-center rounded-full bg-mist text-forest"><CheckCircle2 className="h-8 w-8" /></span>
          <h1 className="mt-5 display-lg text-forest">You’re booked in, {b.client.firstName}.</h1>
          <p className="mt-3 text-stone">We’ve sent your confirmation on WhatsApp{b.client.email ? " and email" : ""}. We’ll remind you 24 hours and 2 hours before.</p>
        </div>
      )}
      {b.status === "PENDING_PAYMENT" && (
        <Notice tone="warn" title="We're waiting for your payment" className="mb-6">
          Your slot is held until {fmtTime(b.holdExpiresAt)}. If you’ve paid, this page will update in a moment — refresh to check.
        </Notice>
      )}
      {b.cancelReason === "SLOT_LOST_AFTER_HOLD" && (
        <Notice tone="danger" title="This booking couldn't be confirmed" className="mb-6">
          Your payment arrived after the slot was released and someone else booked it. You will not lose your money — our team will call you to rebook or refund in full.
        </Notice>
      )}

      <div className="overflow-hidden bg-paper shadow-soft ring-1 ring-ink/5">
        <div className="grid md:grid-cols-[260px_1fr]">
          <div className="relative min-h-48 bg-linen">
            {first.service.images[0] && <Image src={first.service.images[0]} alt="" fill sizes="260px" className="object-cover" />}
          </div>
          <div className="p-7 sm:p-9">
            <div className="flex flex-wrap items-center gap-3">
              <Badge tone={tone}>{label}</Badge>
              <span className="text-sm text-stone">Ref <strong className="font-semibold text-ink">{b.ref}</strong></span>
            </div>
            <h2 className="mt-3 text-4xl text-forest">{b.type === "EXPERIENCE" ? [...new Set(b.items.map((i) => i.service.name))].join(" + ") : first.service.name}</h2>
            <dl className="mt-6 grid gap-4 text-[15px] sm:grid-cols-2">
              <div className="flex gap-3"><Clock className="mt-0.5 h-5 w-5 shrink-0 text-sage-dark" /><div><dt className="sr-only">When</dt><dd className="font-medium">{fmtDateLong(b.start)}</dd><dd className="text-stone">{fmtTime(b.start)} – {fmtTime(b.end)} · {fmtDuration((b.end - b.start) / 60000)}</dd></div></div>
              <div className="flex gap-3"><MapPin className="mt-0.5 h-5 w-5 shrink-0 text-sage-dark" /><div><dt className="sr-only">Where</dt><dd className="font-medium">{b.branch.name}</dd><dd className="text-stone">{b.branch.address}</dd></div></div>
              <div className="flex gap-3"><User className="mt-0.5 h-5 w-5 shrink-0 text-sage-dark" /><div><dt className="sr-only">Therapist</dt><dd className="font-medium">{[...new Set(b.items.map((i) => i.staff.firstName))].join(" & ")}</dd><dd className="text-stone">{multiGuest ? `${Math.max(...b.items.map((i) => i.guestIndex)) + 1} guests` : "Your therapist"}</dd></div></div>
              <div className="flex gap-3"><Receipt className="mt-0.5 h-5 w-5 shrink-0 text-sage-dark" /><div><dt className="sr-only">Payment</dt><dd className="font-medium">{naira(paid)} paid</dd><dd className="text-stone">{balance > 0 ? `${naira(balance)} to pay at the spa` : "Fully paid"}</dd></div></div>
            </dl>
            {["BOOKED", "CONFIRMED"].includes(b.status) && !isPast && (
              <div className="mt-7 flex flex-wrap gap-2">
                <a href={`/booking-ics/${token}`} className="btn-outline btn-sm"><CalendarPlus className="h-4 w-4" />Add to calendar</a>
                <a href={`https://maps.google.com/?q=${encodeURIComponent(`${b.branch.address}, ${b.branch.city}`)}`} target="_blank" rel="noopener noreferrer" className="btn-outline btn-sm"><MapPin className="h-4 w-4" />Directions</a>
              </div>
            )}
          </div>
        </div>
      </div>

      {["BOOKED", "CONFIRMED"].includes(b.status) && !isPast && !intake && (
        <Link href={`/booking/${token}/health`} className="mt-6 flex items-center justify-between gap-4 rounded-2xl border border-clay/30 bg-clay-light/50 p-5 transition hover:bg-clay-light">
          <span className="flex items-center gap-3"><HeartPulse className="h-6 w-6 text-clay" /><span><span className="block font-semibold">Complete your health form</span><span className="text-sm text-stone">2 minutes — helps your therapist keep you safe.</span></span></span>
          <span className="btn-accent btn-sm">Start</span>
        </Link>
      )}

      {isPast && ["COMPLETED", "BOOKED", "CONFIRMED", "CHECKED_IN"].includes(b.status) && b.reviews.length === 0 && (
        <Link href={`/booking/${token}/review`} className="mt-6 flex items-center justify-between gap-4 rounded-2xl border border-ink/10 bg-paper p-5">
          <span className="flex items-center gap-3"><Star className="h-6 w-6 text-gold" /><span className="font-semibold">How was your visit? Leave a review</span></span>
          <span className="btn-primary btn-sm">Review</span>
        </Link>
      )}

      {(policy.canCancel || policy.canReschedule || policy.canConfirm) && (
        <ManageActions token={token} policy={policy} depositPaid={b.payments.filter((p) => p.status === "SUCCESS" && ["PAYSTACK", "TEST"].includes(p.provider)).reduce((s, p) => s + p.amount, 0)} startIso={b.start.toISOString()} />
      )}

      {b.status === "CANCELLED" && (
        <div className="mt-8 text-center">
          <Link href="/book" className="btn-primary">Book again</Link>
        </div>
      )}

      <div className="mt-10 grid gap-4 text-sm text-stone sm:grid-cols-3">
        <p><strong className="block text-ink">Arrive 15 minutes early</strong>To check in, change and unwind.</p>
        <p><strong className="block text-ink">What to bring</strong>Nothing — robes, slippers and towels are provided.</p>
        <p><strong className="block text-ink">Need help?</strong><Link href="/contact" className="link">Contact us</Link> or reply to your WhatsApp confirmation.</p>
      </div>
    </div>
  );
}
