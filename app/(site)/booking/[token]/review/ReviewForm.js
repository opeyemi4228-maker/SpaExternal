"use client";

import { useState, useTransition } from "react";
import { Star, Loader2, Check } from "lucide-react";
import { reviewAction } from "@/app/actions/manage";

const LABELS = ["", "Poor", "Fair", "Good", "Very good", "Excellent"];

export default function ReviewForm({ token, googleUrl }) {
  const [rating, setRating] = useState(0);
  const [hover, setHover] = useState(0);
  const [title, setTitle] = useState("");
  const [comment, setComment] = useState("");
  const [res, setRes] = useState(null);
  const [pending, start] = useTransition();

  if (res?.ok) {
    return (
      <div className="text-center" role="status">
        <Check className="mx-auto h-10 w-10 text-success" />
        <p className="mt-3 font-display text-3xl text-forest">Thank you!</p>
        {res.rating >= 4 ? (
          <>
            <p className="mt-2 text-stone">Would you share it on Google too? It makes a real difference to a small business.</p>
            {googleUrl && <a href={googleUrl} target="_blank" rel="noopener noreferrer" className="btn-primary mt-5">Review us on Google</a>}
          </>
        ) : (
          <p className="mt-2 text-stone">We’re sorry it wasn’t perfect. Our spa manager will be in touch to make it right.</p>
        )}
      </div>
    );
  }

  return (
    <form onSubmit={(e) => { e.preventDefault(); start(async () => setRes(await reviewAction(token, { rating, title, comment }))); }} className="space-y-5">
      <fieldset className="text-center">
        <legend className="sr-only">Rating</legend>
        <div className="flex justify-center gap-1" onMouseLeave={() => setHover(0)}>
          {[1, 2, 3, 4, 5].map((n) => (
            <button key={n} type="button" aria-label={`${n} star${n > 1 ? "s" : ""}`} aria-pressed={rating === n} onMouseEnter={() => setHover(n)} onClick={() => setRating(n)} className="p-1">
              <Star className={`h-10 w-10 transition ${(hover || rating) >= n ? "fill-gold text-gold" : "text-ink/20"}`} strokeWidth={1.2} />
            </button>
          ))}
        </div>
        <p className="mt-1 h-5 text-sm text-stone">{LABELS[hover || rating]}</p>
      </fieldset>
      <div><label htmlFor="rv-t" className="field-label">Headline (optional)</label><input id="rv-t" className="field" value={title} onChange={(e) => setTitle(e.target.value)} maxLength={100} /></div>
      <div><label htmlFor="rv-c" className="field-label">Your review</label><textarea id="rv-c" rows={4} className="field" value={comment} onChange={(e) => setComment(e.target.value)} required minLength={5} maxLength={2000} /></div>
      {res?.error && <p className="text-sm text-danger" role="alert">{res.error}</p>}
      <button disabled={!rating || pending} className="btn-primary w-full py-3.5">{pending && <Loader2 className="h-4 w-4 animate-spin" />}Submit review</button>
      <p className="text-center text-xs text-stone">Reviews are checked before publishing and shown with your first name and initial.</p>
    </form>
  );
}
