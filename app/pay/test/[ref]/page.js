import { notFound } from "next/navigation";
import { redirect } from "next/navigation";
import { Lock, FlaskConical } from "lucide-react";
import { db } from "@/lib/db";
import { naira } from "@/lib/money";
import { isLive } from "@/lib/payments/paystack";
import { handlePaymentSuccess, markPaymentFailed, destinationFor } from "@/lib/payments";
import Logo from "@/components/Logo";

export const dynamic = "force-dynamic";
export const metadata = { title: "Test checkout", robots: { index: false } };

/**
 * TEST MODE checkout — only exists while PAYSTACK_SECRET_KEY is unset.
 * Approving here runs the exact same finalisation as a real Paystack payment.
 */
export default async function TestCheckout({ params }) {
  if (isLive()) notFound();
  const { ref } = await params;
  const payment = await db.payment.findUnique({ where: { ref } });
  if (!payment || payment.provider !== "TEST") notFound();
  if (payment.status === "SUCCESS") redirect(await destinationFor(payment));

  async function approve() {
    "use server";
    const res = await handlePaymentSuccess(ref, { trustedTest: true });
    redirect(await destinationFor(res.payment ?? payment));
  }
  async function decline() {
    "use server";
    await markPaymentFailed(ref);
    redirect(payment.purpose === "BOOKING" ? "/book?payment=failed" : payment.purpose === "ORDER" ? "/checkout?payment=failed" : "/memberships?payment=failed");
  }

  const label = { BOOKING: "Booking deposit", ORDER: "Online order", MEMBERSHIP: "Membership" }[payment.purpose];
  return (
    <main className="grid min-h-dvh place-items-center bg-linen px-4 py-10">
      <div className="w-full max-w-md">
        <div className="mb-6 flex justify-center"><Logo /></div>
        <div className="card overflow-hidden">
          <div className="flex items-center gap-2 bg-amber-100 px-5 py-3 text-sm font-semibold text-amber-900"><FlaskConical className="h-4 w-4" />Test mode — no money will move</div>
          <div className="p-7">
            <p className="text-sm text-stone">{label}</p>
            <p className="mt-1 font-display text-5xl text-forest">{naira(payment.amount)}</p>
            <p className="mt-2 text-xs text-stone">Reference {payment.ref}</p>
            <p className="mt-6 text-sm text-stone">Add <code className="rounded bg-linen px-1.5 py-0.5">PAYSTACK_SECRET_KEY</code> to take real payments by card, transfer and USSD.</p>
            <form className="mt-7 grid gap-3">
              <button formAction={approve} className="btn-primary w-full py-3.5"><Lock className="h-4 w-4" />Approve test payment</button>
              <button formAction={decline} className="btn-outline w-full">Decline</button>
            </form>
          </div>
        </div>
      </div>
    </main>
  );
}
