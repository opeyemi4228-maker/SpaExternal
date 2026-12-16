import Link from "next/link";
import { notFound } from "next/navigation";
import { CheckCircle2, Clock, Lock } from "lucide-react";
import { getApplicationByToken } from "@/lib/institute";
import { payBalanceAction } from "@/app/actions/institute";
import { naira } from "@/lib/money";
import { fmtDateLong } from "@/lib/time";
import { Notice } from "@/components/ui";

export const dynamic = "force-dynamic";
export const metadata = { title: "Your Skin Institute application", robots: { index: false } };

const STATUS = {
  PENDING_PAYMENT: ["Awaiting payment", "Your seat is not held until payment is received."],
  DEPOSIT_PAID: ["Seat held", "Your deposit is in. Pay the balance before your first day."],
  PAID: ["Paid in full", "Your seat is held. We will be in touch to confirm your place."],
  ACCEPTED: ["Place confirmed", "You're in. We look forward to meeting you."],
  DECLINED: ["Not accepted", "We have been in touch about your application."],
  CANCELLED: ["Cancelled", "This application has been cancelled."],
};

export default async function ApplicationPage({ params, searchParams }) {
  const { token } = await params;
  const sp = await searchParams;
  const app = await getApplicationByToken(token);
  if (!app) notFound();
  const { course } = app.intake;
  const balance = Math.max(0, app.amountDue - app.amountPaid);
  const [title, text] = STATUS[app.status] ?? [app.status, ""];
  const held = ["DEPOSIT_PAID", "PAID", "ACCEPTED"].includes(app.status);

  return (
    <div className="container-narrow py-16 sm:py-24">
      {sp.new && held && (
        <Notice tone="success" title={`Thank you, ${app.firstName}`} className="mb-10">We&apos;ve received your payment and emailed a confirmation to {app.email}.</Notice>
      )}
      {sp.payment === "failed" && <Notice tone="warn" title="Payment didn't go through" className="mb-10">Nothing was charged. Try again below, or WhatsApp us.</Notice>}

      <p className="eyebrow">Skin Institute · Ref {app.ref}</p>
      <h1 className="display-md mt-4 text-forest">{course.title}</h1>
      <p className="mt-3 text-stone">Starts {fmtDateLong(app.intake.startDate)}{app.intake.schedule ? ` · ${app.intake.schedule}` : ""}</p>

      <div className="card mt-10 p-7">
        <p className="flex items-center gap-2 text-lg font-medium text-ink">
          {held ? <CheckCircle2 className="h-5 w-5 text-success" aria-hidden /> : <Clock className="h-5 w-5 text-clay" aria-hidden />}{title}
        </p>
        <p className="mt-1 text-stone">{text}</p>
        <dl className="mt-6 grid grid-cols-3 gap-4 border-t border-ink/10 pt-5 text-sm">
          <div><dt className="text-stone">Course fee</dt><dd className="mt-1 font-medium text-ink">{naira(app.amountDue)}</dd></div>
          <div><dt className="text-stone">Paid</dt><dd className="mt-1 font-medium text-ink">{naira(app.amountPaid)}</dd></div>
          <div><dt className="text-stone">Balance</dt><dd className={`mt-1 font-medium ${balance ? "text-clay" : "text-ink"}`}>{naira(balance)}</dd></div>
        </dl>
        {app.status === "DEPOSIT_PAID" && balance > 0 && (
          <form action={payBalanceAction.bind(null, token)} className="mt-6">
            <button className="btn-primary"><Lock className="h-4 w-4" aria-hidden />Pay the balance, {naira(balance)}</button>
          </form>
        )}
        {app.status === "PENDING_PAYMENT" && (
          <Link href={`/institute/${course.slug}#apply`} className="btn-primary mt-6">Apply and pay again</Link>
        )}
      </div>

      <p className="mt-8 text-sm text-stone">Questions about your course? <Link href="/institute#ask" className="link">Contact the Institute</Link>. Keep this page&apos;s link: it&apos;s your record of this application.</p>
    </div>
  );
}
