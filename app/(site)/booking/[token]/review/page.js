import { notFound } from "next/navigation";
import { getManagedBooking } from "@/lib/booking";
import { getSiteInfo } from "@/lib/site";
import ReviewForm from "./ReviewForm";

export const dynamic = "force-dynamic";
export const metadata = { title: "Review your visit", robots: { index: false } };

export default async function ReviewPage({ params }) {
  const { token } = await params;
  const [b, site] = await Promise.all([getManagedBooking(token), getSiteInfo()]);
  if (!b) notFound();
  return (
    <div className="container-page max-w-2xl py-14 text-center">
      <p className="eyebrow">Thank you for visiting</p>
      <h1 className="mt-3 display-lg text-forest">How was your {b.items[0].service.name}?</h1>
      <p className="mt-3 text-stone">Your honest feedback helps us — and helps other guests choose.</p>
      <div className="card mt-10 p-6 text-left sm:p-8">
        {b.reviews.length ? <p className="text-center text-stone">You’ve already reviewed this visit — thank you!</p> : <ReviewForm token={token} googleUrl={site.googleReviewsUrl} />}
      </div>
    </div>
  );
}
