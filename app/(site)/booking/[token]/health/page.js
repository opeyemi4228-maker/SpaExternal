import Link from "next/link";
import { notFound } from "next/navigation";
import { ArrowLeft } from "lucide-react";
import { getManagedBooking } from "@/lib/booking";
import { CONDITIONS } from "@/lib/intake";
import { fmtDateLong, fmtTime } from "@/lib/time";
import HealthFormClient from "./HealthFormClient";

export const dynamic = "force-dynamic";
export const metadata = { title: "Health form", robots: { index: false } };

export default async function HealthPage({ params }) {
  const { token } = await params;
  const b = await getManagedBooking(token);
  if (!b) notFound();
  return (
    <div className="container-page max-w-3xl py-12">
      <Link href={`/booking/${token}`} className="inline-flex items-center gap-1 text-sm text-stone hover:text-forest"><ArrowLeft className="h-4 w-4" />Back to booking</Link>
      <h1 className="mt-6 display-lg text-forest">Your health form</h1>
      <p className="mt-3 text-stone">For {b.items[0].service.name} on {fmtDateLong(b.start)} at {fmtTime(b.start)}. Takes about 2 minutes.</p>
      <div className="card mt-8 p-6 sm:p-8"><HealthFormClient token={token} conditions={CONDITIONS} /></div>
    </div>
  );
}
