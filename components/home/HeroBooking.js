"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";
import { ArrowRight } from "lucide-react";

/** Treatment · date · guests → straight into the booking flow with those choices made. */
export default function HeroBooking({ categories, today }) {
  const router = useRouter();
  const [service, setService] = useState("");
  const [date, setDate] = useState("");
  const [guests, setGuests] = useState("1");

  function submit(e) {
    e.preventDefault();
    const q = new URLSearchParams();
    if (service) q.set("service", service);
    if (date) q.set("date", date);
    if (guests !== "1") q.set("guests", guests);
    router.push(`/book${q.size ? `?${q}` : ""}`);
  }

  const cell = "flex flex-col justify-center border-cream/20 px-5 py-3 text-left lg:border-r";
  const label = "text-[0.6rem] font-medium uppercase tracking-[0.26em] text-cream/60";
  const input = "mt-1 w-full cursor-pointer appearance-none bg-transparent font-display text-xl text-cream outline-none [color-scheme:dark] focus-visible:underline";

  return (
    <form onSubmit={submit} className="grid border border-cream/25 bg-forest-deep/35 backdrop-blur-md sm:grid-cols-2 lg:grid-cols-[1.6fr_1fr_0.8fr_auto]" aria-label="Start a booking">
      <label className={`${cell} border-b sm:col-span-2 lg:col-span-1 lg:border-b-0`}>
        <span className={label}>Treatment</span>
        <select value={service} onChange={(e) => setService(e.target.value)} className={input}>
          <option value="" className="bg-forest-deep">Any treatment</option>
          {categories.map((c) => (
            <optgroup key={c.slug} label={c.name} className="bg-forest-deep">
              {c.services.map((s) => <option key={s.slug} value={s.slug} className="bg-forest-deep">{s.name}</option>)}
            </optgroup>
          ))}
        </select>
      </label>
      <label className={`${cell} hidden border-b sm:flex sm:border-r lg:border-b-0`}>
        <span className={label}>Date</span>
        <input type="date" min={today} value={date} onChange={(e) => setDate(e.target.value)} className={input} />
      </label>
      <label className={`${cell} hidden border-b sm:flex lg:border-b-0`}>
        <span className={label}>Guests</span>
        <select value={guests} onChange={(e) => setGuests(e.target.value)} className={input}>
          {["1", "2", "3", "4"].map((g) => <option key={g} value={g} className="bg-forest-deep">{g === "1" ? "Just me" : `${g} guests`}</option>)}
        </select>
      </label>
      <button type="submit" className="group flex items-center justify-center gap-3 bg-cream px-9 py-4 text-[0.72rem] sm:py-5 font-medium uppercase tracking-[0.22em] text-forest transition-colors duration-500 hover:bg-clay hover:text-white sm:col-span-2 lg:col-span-1">
        Check availability <ArrowRight className="h-4 w-4 transition group-hover:translate-x-1" strokeWidth={1.4} aria-hidden />
      </button>
    </form>
  );
}
