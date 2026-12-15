"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { ArrowRight, Clock } from "lucide-react";
import { naira } from "@/lib/money";

const timeFmt = new Intl.DateTimeFormat("en-NG", { hour: "numeric", minute: "2-digit", hour12: true, timeZone: "Africa/Lagos" });
const fmt = (iso) => timeFmt.format(new Date(iso)).replace(/\s/g, "").toLowerCase();
const SHOW = 8;

/**
 * Real open times for a treatment over the next few days. Each time is a link
 * straight into booking with that slot already chosen. The first day with
 * times is picked for you; the others are one tap away. Scarcity wording
 * appears only when it is literally true.
 */
export default function TodayAvailability({ services, days, tone = "light", idPrefix = "avail", note }) {
  const [slug, setSlug] = useState(services[0]?.slug);
  // { slug, map: { [dayKey]: slots[] | null (failed) } } for the last treatment loaded
  const [result, setResult] = useState(null);
  const [dayKey, setDayKey] = useState(null);

  useEffect(() => {
    if (!slug) return;
    let cancelled = false;
    Promise.all(
      days.map((d) =>
        fetch(`/api/v1/availability?service=${encodeURIComponent(slug)}&date=${d.key}`, { cache: "no-store" })
          .then((r) => (r.ok ? r.json() : Promise.reject()))
          .then((j) => j.slots ?? [])
          .catch(() => null),
      ),
    ).then((lists) => {
      if (cancelled) return;
      const map = Object.fromEntries(days.map((d, i) => [d.key, lists[i]]));
      setResult({ slug, map });
      // Keep the visitor's chosen day when it has times; otherwise the first day that does.
      setDayKey((prev) => (prev && map[prev]?.length ? prev : (days.find((d) => map[d.key]?.length) ?? days[0]).key));
    });
    return () => { cancelled = true; };
  }, [slug, days]);

  const dark = tone === "dark";
  const chosen = services.find((s) => s.slug === slug);
  const byDay = result?.slug === slug ? result.map : null;
  const day = days.find((d) => d.key === dayKey) ?? days[0];
  const slots = byDay?.[day.key];
  const failed = byDay && days.every((d) => byDay[d.key] === null);
  const shown = slots?.slice(0, SHOW) ?? [];
  const few = day.isToday && slots && slots.length > 0 && slots.length <= 4;

  const muted = dark ? "text-cream/65" : "text-stone";
  const strong = dark ? "text-cream" : "text-ink";
  const line = dark ? "border-cream/20" : "border-ink/12";

  return (
    <div>
      {/* Treatment */}
      <label htmlFor={`${idPrefix}-service`} className={`block text-[0.66rem] font-medium uppercase tracking-[0.22em] ${muted}`}>Treatment</label>
      <select
        id={`${idPrefix}-service`}
        value={slug}
        onChange={(e) => setSlug(e.target.value)}
        className={`mt-1.5 w-full cursor-pointer appearance-none truncate border-0 border-b bg-transparent py-1.5 pr-8 font-display text-[1.6rem] leading-tight outline-none transition-colors focus-visible:border-clay ${dark ? "border-cream/30 text-cream [color-scheme:dark] hover:border-cream/60" : "border-ink/25 text-ink hover:border-ink/50"}`}
        style={{ backgroundImage: `url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' width='14' height='14' fill='none' stroke='${dark ? "%23f6f1ea" : "%231d1a17"}' stroke-width='1.4'%3E%3Cpath d='M2.5 5l4.5 4.5L11.5 5'/%3E%3C/svg%3E")`, backgroundRepeat: "no-repeat", backgroundPosition: "right 2px center" }}
      >
        {services.map((s) => <option key={s.slug} value={s.slug} className="text-ink">{s.name}</option>)}
      </select>
      {chosen && (chosen.durationMin || chosen.from) && (
        <p className={`mt-2.5 flex items-center gap-2 text-[13px] ${muted}`}>
          {chosen.durationMin ? <span>{chosen.durationMin} min</span> : null}
          {chosen.durationMin && chosen.from ? <span aria-hidden>·</span> : null}
          {chosen.from ? <span>from <span className={`font-medium tabular-nums ${strong}`}>{naira(chosen.from)}</span></span> : null}
        </p>
      )}

      {/* Day */}
      <div role="tablist" aria-label="Day" className={`mt-6 grid grid-cols-3 border ${line}`}>
        {days.map((d, i) => {
          const list = byDay?.[d.key];
          const active = d.key === day.key;
          return (
            <button
              key={d.key}
              type="button"
              role="tab"
              aria-selected={active}
              onClick={() => setDayKey(d.key)}
              className={`relative px-2 py-2.5 text-center transition-colors duration-300 ${i ? `border-l ${line}` : ""} ${active ? (dark ? "bg-cream text-forest-deep" : "bg-ink text-cream") : dark ? "text-cream hover:bg-cream/10" : "text-ink hover:bg-ink/[0.04]"}`}
            >
              <span className="block text-[13px] font-medium">{d.label}</span>
              <span className={`block text-[11px] tabular-nums ${active ? "opacity-70" : "opacity-60"}`}>
                {!byDay ? "…" : list === null ? "Unavailable" : list.length ? `${list.length} open` : "Full"}
              </span>
            </button>
          );
        })}
      </div>

      {/* Times */}
      {/* One fixed height for every state (loading, open, few left, fully booked) so nothing around it moves. */}
      <div className="mt-4 h-[8.25rem] overflow-hidden" aria-live="polite">
        {!byDay ? (
          <>
            <p className="mb-2.5 h-5" aria-hidden />
            <div className="grid grid-cols-4 gap-2" aria-label="Loading times">
              {Array.from({ length: SHOW }, (_, i) => <span key={i} className={`h-11 ${dark ? "bg-cream/10" : "bg-ink/[0.06]"}`} />)}
            </div>
          </>
        ) : shown.length ? (
          <>
            <p className={`mb-2.5 flex h-5 items-center gap-2 text-[13px] ${few ? "" : "invisible"} ${dark ? "text-[#f0b48c]" : "text-clay"}`} aria-hidden={!few}>
              <span className="h-1.5 w-1.5 rounded-full bg-[#e0915f]" aria-hidden />
              {few && <>Only {slots.length} time{slots.length === 1 ? "" : "s"} left today</>}
            </p>
            <ul className="grid grid-cols-4 gap-2">
              {shown.map((sl) => (
                <li key={sl.start}>
                  <Link
                    href={`/book?service=${slug}&at=${encodeURIComponent(sl.start)}`}
                    aria-label={`Book ${chosen?.name ?? "treatment"}, ${day.label} at ${fmt(sl.start)}`}
                    className={`grid h-11 place-items-center border text-[13px] font-medium tabular-nums transition duration-300 ${dark ? "border-cream/25 text-cream hover:border-clay hover:bg-clay" : "border-ink/15 bg-paper text-ink hover:border-clay hover:bg-clay hover:text-white"}`}
                  >
                    {fmt(sl.start)}
                  </Link>
                </li>
              ))}
            </ul>
          </>
        ) : (
          <p className={`flex items-start gap-3 pt-2 text-sm leading-relaxed ${dark ? "text-cream/80" : "text-stone"}`}>
            <Clock className="mt-0.5 h-4 w-4 shrink-0" strokeWidth={1.4} aria-hidden />
            <span>
              {failed || slots === null
                ? "We couldn’t load times just now."
                : `${chosen?.name ?? "This treatment"} is fully booked ${day.isToday ? "today" : `on ${day.label}`}.`}{" "}
              {!failed && days.some((d) => byDay[d.key]?.length) ? "Try another day above, or " : ""}
              <Link href={`/book?service=${slug}`} className="underline underline-offset-4">see the full calendar</Link>.
            </span>
          </p>
        )}
      </div>

      <div className={`mt-5 flex flex-col items-start gap-2 border-t pt-4 text-[13px] ${line}`}>
        <Link href={`/book?service=${slug}&date=${day.key}`} className={`link-line whitespace-nowrap ${strong}`}>
          {slots && slots.length > SHOW ? `All ${slots.length} times` : "More days & times"} <ArrowRight className="h-3.5 w-3.5" aria-hidden />
        </Link>
        {note && <span className={muted}>{note}</span>}
      </div>
    </div>
  );
}
