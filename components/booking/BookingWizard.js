"use client";

/**
 * Online booking flow (spec §6.3): treatment → therapist → time → details →
 * health → payment. Target: a returning client books in under 2 minutes.
 *
 * Availability is fetched live from /api/v1/availability (never cached). The
 * wizard state is kept in sessionStorage so a refresh, or signing in midway,
 * doesn't lose the visitor's choices.
 */
import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import Image from "next/image";
import Link from "next/link";
import {
  ArrowLeft, ArrowRight, Check, Clock, Loader2, Users, User, CalendarDays, ShieldCheck,
  AlertTriangle, Sparkles, Gift, Tag, Lock, ChevronLeft, ChevronRight, HeartPulse,
} from "lucide-react";

const TZ = "Africa/Lagos";
const STORE = "rs-booking-v1";
const STEPS = ["Treatment", "Therapist", "Date & time", "Your details", "Health", "Payment"];

const naira = (n) => `₦${Math.round(n ?? 0).toLocaleString("en-NG")}`;
const fmtTime = (iso) => new Intl.DateTimeFormat("en-GB", { timeZone: TZ, hour: "numeric", minute: "2-digit", hour12: true }).format(new Date(iso)).replace(" ", "").toLowerCase();
const fmtDay = (key, opts) => new Intl.DateTimeFormat("en-GB", { timeZone: "UTC", ...opts }).format(new Date(`${key}T12:00:00Z`));
const fmtDuration = (m) => (m < 60 ? `${m} min` : `${Math.floor(m / 60)} hr${m % 60 ? ` ${m % 60} min` : m >= 120 ? "s" : ""}`);
const addDays = (key, n) => {
  const d = new Date(`${key}T12:00:00Z`);
  d.setUTCDate(d.getUTCDate() + n);
  return d.toISOString().slice(0, 10);
};

const EMPTY_INTAKE = { conditions: [], pregnant: false, pregnancyWeeks: "", allergies: "", medications: "", avoidAreas: "", pressure: "ANY", notes: "", consentTreatment: false, consentPhotos: false, signatureName: "" };

function initialState(initial, data) {
  const isPkg = Boolean(initial.package && data.experiences.some((e) => e.slug === initial.package));
  return {
    mode: isPkg ? "experience" : "service",
    serviceSlug: !isPkg ? initial.service : null,
    category: initial.category ?? null,
    packageSlug: isPkg ? initial.package : null,
    addOnIds: [],
    guests: Math.min(Math.max(initial.guests || 1, 1), data.rules.maxGuests),
    staffId: initial.staff,
    gender: null,
    date: initial.date,
    start: !isPkg && initial.service ? initial.start ?? null : null,
    details: { firstName: "", lastName: "", phone: "", email: "", notes: "", forSomeoneElse: false, recipientName: "", guestNames: [] },
    intakeMode: null,
    intake: EMPTY_INTAKE,
    promoCode: "",
    giftCardCode: "",
    useStoreCredit: false,
    payInFull: false,
    acceptPolicy: false,
    marketingConsent: false,
  };
}

export default function BookingWizard({ data, client, initial }) {
  const [s, setS] = useState(() => initialState(initial, data));
  const [step, setStep] = useState(() => (initial.service && initial.start ? 3 : initial.service || initial.package ? 1 : 0));
  const [hydrated, setHydrated] = useState(false);
  const topRef = useRef(null);
  const set = useCallback((patch) => setS((prev) => ({ ...prev, ...(typeof patch === "function" ? patch(prev) : patch) })), []);

  // Restore an in-progress booking (unless the URL asked for something specific).
  useEffect(() => {
    try {
      const saved = JSON.parse(sessionStorage.getItem(STORE) ?? "null");
      if (saved && !initial.service && !initial.package && Date.now() - saved.at < 30 * 60_000) {
        setS({ ...saved.s, start: null, acceptPolicy: false });
        setStep(Math.min(saved.step, 2));
      }
    } catch {}
    setHydrated(true);
  }, [initial.service, initial.package]);

  useEffect(() => {
    if (!hydrated) return;
    const { intake, ...rest } = s; // never persist health answers in the browser
    sessionStorage.setItem(STORE, JSON.stringify({ s: { ...rest, intake: EMPTY_INTAKE }, step, at: Date.now() }));
  }, [s, step, hydrated]);

  // Prefill from the signed-in client.
  useEffect(() => {
    if (client) {
      set((p) => ({
        details: { ...p.details, firstName: client.firstName, lastName: client.lastName, phone: client.phone ?? "", email: client.email ?? "" },
        intakeMode: p.intakeMode ?? (client.hasValidIntake ? "unchanged" : null),
      }));
    }
  }, [client, set]);

  const allServices = useMemo(() => data.categories.flatMap((c) => c.services), [data]);
  const service = s.mode === "service" ? allServices.find((x) => x.slug === s.serviceSlug) : null;
  const experience = s.mode === "experience" ? data.experiences.find((x) => x.slug === s.packageSlug) : null;
  const guests = experience ? experience.guests : s.guests;
  const chosenAddOns = service ? service.addOns.filter((a) => s.addOnIds.includes(a.id)) : [];
  const durationMin = experience ? experience.durationMin : (service?.durationMin ?? 0) + chosenAddOns.reduce((t, a) => t + a.durationMin, 0);
  const skills = experience ? experience.skills : service ? [service.requiredSkill] : [];
  const qualified = data.therapists.filter((t) => skills.every((k) => t.skills.includes(k)));
  const therapist = data.therapists.find((t) => t.id === s.staffId);

  const planQuery = useMemo(() => {
    const q = new URLSearchParams();
    if (service) q.set("service", service.slug);
    if (experience) q.set("package", experience.slug);
    if (s.addOnIds.length) q.set("addons", s.addOnIds.join(","));
    q.set("guests", String(guests));
    if (s.staffId) q.set("staff", s.staffId);
    if (s.gender) q.set("gender", s.gender);
    return q.toString();
  }, [service, experience, s.addOnIds, guests, s.staffId, s.gender]);

  const goto = (n) => {
    setStep(n);
    requestAnimationFrame(() => topRef.current?.scrollIntoView({ behavior: "smooth", block: "start" }));
  };

  // Contraindication check: service flags vs the client's saved or just-entered health answers.
  const healthFlags = useMemo(() => {
    const f = new Set(client?.flags ?? []);
    if (s.intakeMode === "now") {
      s.intake.conditions.forEach((c) => f.add(c));
      if (s.intake.pregnant) f.add("PREGNANT");
    }
    return f;
  }, [client, s.intakeMode, s.intake]);
  const conflicts = (experience?.contraindications ?? service?.contraindications ?? []).filter((c) => healthFlags.has(c));

  const canNext = [
    Boolean(service || experience),
    true,
    Boolean(s.start),
    Boolean(client || (s.details.firstName.trim() && s.details.phone.trim().length >= 10 && /\S+@\S+\.\S+/.test(s.details.email))) && (!s.details.forSomeoneElse || s.details.recipientName.trim()),
    s.intakeMode === "unchanged" || s.intakeMode === "later" || (s.intakeMode === "now" && s.intake.consentTreatment && s.intake.signatureName.trim().length >= 2),
    s.acceptPolicy,
  ];

  return (
    <div ref={topRef} className="scroll-mt-24">
      <div className="border-b border-ink/10">
        <div className="container-page pb-8 pt-10 sm:pt-14">
          <p className="eyebrow">Book online</p>
          <h1 className="display-md mt-5 text-forest">Book your <em>time</em></h1>
          <Progress step={step} onJump={(n) => n < step && goto(n)} />
        </div>
      </div>

      <div className="container-page grid gap-10 py-10 lg:grid-cols-[1fr_380px]">
        <div className="min-w-0">
          {step === 0 && <StepTreatment data={data} s={s} set={set} client={client} onPicked={() => goto(1)} />}
          {step === 1 && <StepTherapist s={s} set={set} qualified={qualified} guests={guests} />}
          {step === 2 && <StepTime s={s} set={set} planQuery={planQuery} data={data} service={service} />}
          {step === 3 && <StepDetails s={s} set={set} client={client} guests={guests} />}
          {step === 4 && <StepHealth s={s} set={set} client={client} conditions={data.conditions} conflicts={conflicts} isMassage={skills.some((k) => ["MASSAGE", "SPORTS", "PRENATAL", "HOT_STONE"].includes(k))} />}
          {step === 5 && <StepPayment s={s} set={set} client={client} planQuery={planQuery} rules={data.rules} onSlotLost={() => { set({ start: null }); goto(2); }} />}

          <div className="mt-10 flex items-center justify-between gap-4 border-t border-ink/10 pt-6">
            {step > 0 ? (
              <button type="button" onClick={() => goto(step - 1)} className="btn-ghost"><ArrowLeft className="h-4 w-4" aria-hidden />Back</button>
            ) : <span />}
            {step < 5 && (
              <button type="button" disabled={!canNext[step]} onClick={() => goto(step + 1)} className="btn-primary px-8 py-3.5">
                Continue <ArrowRight className="h-4 w-4" aria-hidden />
              </button>
            )}
          </div>
        </div>

        <Summary
          service={service}
          experience={experience}
          addOns={chosenAddOns}
          guests={guests}
          therapist={therapist}
          gender={s.gender}
          start={s.start}
          durationMin={durationMin}
          conflicts={conflicts}
          step={step}
          onEdit={goto}
          client={client}
        />
      </div>
    </div>
  );
}

// ─── Progress ──────────────────────────────────────────────────────────────

function Progress({ step, onJump }) {
  return (
    <>
    <p className="mt-8 text-[0.66rem] uppercase tracking-[0.22em] text-stone sm:hidden" aria-hidden>
      <span className="text-ink">{String(step + 1).padStart(2, "0")}</span> / {String(STEPS.length).padStart(2, "0")} · {STEPS[step]}
    </p>
    <ol className="mt-3 flex gap-1.5 sm:mt-9 sm:gap-3" aria-label="Booking progress">
      {STEPS.map((label, i) => (
        <li key={label} className="flex-1">
          <button type="button" onClick={() => onJump(i)} disabled={i >= step} className="group w-full text-left disabled:cursor-default" aria-current={i === step ? "step" : undefined}>
            <span className={`block h-px transition-colors duration-500 ${i <= step ? "bg-ink" : "bg-ink/15"}`} />
            <span className={`mt-3 hidden items-center gap-2 text-[0.66rem] uppercase tracking-[0.2em] sm:flex ${i === step ? "text-ink" : i < step ? "text-stone group-hover:text-ink" : "text-stone/50"}`}>
              <span className="font-display text-sm normal-case italic tracking-normal">{i < step ? <Check className="h-3 w-3" aria-hidden /> : String(i + 1).padStart(2, "0")}</span>{label}
            </span>
          </button>
        </li>
      ))}
      <li className="sr-only">Step {step + 1} of {STEPS.length}: {STEPS[step]}</li>
    </ol>
    </>
  );
}

function StepTitle({ title, children }) {
  return (
    <div className="mb-8">
      <h2 className="font-display text-[2rem] font-light leading-tight text-forest sm:text-[2.6rem]">{title}</h2>
      {children && <p className="mt-3 max-w-xl text-[15px] text-stone">{children}</p>}
    </div>
  );
}

// ─── Step 1: treatment ─────────────────────────────────────────────────────

function StepTreatment({ data, s, set, client, onPicked }) {
  const [tab, setTab] = useState(s.mode === "experience" ? "experiences" : data.categories.find((c) => c.services.some((x) => x.slug === s.serviceSlug))?.slug ?? data.categories.find((c) => c.slug === s.category)?.slug ?? data.categories[0]?.slug);
  const category = data.categories.find((c) => c.slug === tab);
  const chosen = data.categories.flatMap((c) => c.services).find((x) => x.slug === s.serviceSlug);

  return (
    <section aria-labelledby="t-step">
      <StepTitle title={<span id="t-step">Choose your treatment</span>}>Prices shown are from; your exact price appears when you pick a time.</StepTitle>
      <div role="tablist" aria-label="Categories" className="no-scrollbar -mx-5 flex gap-2 overflow-x-auto px-5 pb-2 sm:mx-0 sm:flex-wrap sm:px-0">
        {data.categories.map((c) => (
          <button key={c.slug} role="tab" aria-selected={tab === c.slug} onClick={() => setTab(c.slug)} className={`chip shrink-0 ${tab === c.slug ? "chip-active" : ""}`}>{c.name}</button>
        ))}
        {data.experiences.length > 0 && (
          <button role="tab" aria-selected={tab === "experiences"} onClick={() => setTab("experiences")} className={`chip shrink-0 ${tab === "experiences" ? "chip-active" : ""}`}><Sparkles className="h-3.5 w-3.5" aria-hidden />Experiences</button>
        )}
      </div>

      <div className="mt-6 grid gap-3" role="radiogroup" aria-label="Treatments">
        {tab === "experiences"
          ? data.experiences.map((e) => {
              const active = s.mode === "experience" && s.packageSlug === e.slug;
              return (
                <OptionCard
                  key={e.slug}
                  active={active}
                  image={e.image}
                  title={e.name}
                  meta={`${fmtDuration(e.durationMin)}${e.guests > 1 ? ` · for ${e.guests}` : ""}`}
                  sub={e.steps.join(" → ")}
                  price={<>{naira(e.price)}{e.compareAt > e.price && <s className="ml-1.5 text-xs font-normal text-stone">{naira(e.compareAt)}</s>}</>}
                  onClick={() => {
                    set({ mode: "experience", packageSlug: e.slug, serviceSlug: null, addOnIds: [], staffId: null, start: null });
                    onPicked();
                  }}
                />
              );
            })
          : category?.services.map((x) => {
              const active = s.mode === "service" && s.serviceSlug === x.slug;
              const credits = client?.credits?.[x.id] ?? 0;
              return (
                <OptionCard
                  key={x.slug}
                  active={active}
                  image={x.image}
                  title={x.name}
                  meta={fmtDuration(x.durationMin)}
                  sub={x.tagline}
                  badge={credits ? `${credits} credit${credits > 1 ? "s" : ""} available` : null}
                  price={<>{x.variablePrice && <span className="mr-1 text-[10px] font-medium uppercase tracking-wider text-stone">from</span>}{naira(x.fromPrice)}</>}
                  onClick={() => set({ mode: "service", serviceSlug: x.slug, packageSlug: null, addOnIds: [], staffId: null, start: null })}
                />
              );
            })}
      </div>

      {chosen && s.mode === "service" && (
        <div className="mt-8 space-y-8 rounded-2xl border border-ink/10 bg-paper p-6 animate-fade-in">
          <div>
            <p className="font-semibold">Who’s coming?</p>
            <p className="text-sm text-stone">{chosen.couplesOk ? "Book side by side in our couples suite, or as a small group." : "Each guest gets their own therapist."}</p>
            <div className="mt-3 flex flex-wrap gap-2">
              {Array.from({ length: Math.min(4, 4) }, (_, i) => i + 1).map((n) => (
                <button key={n} type="button" onClick={() => set({ guests: n, start: null, staffId: null })} aria-pressed={s.guests === n} className={`chip ${s.guests === n ? "chip-active" : ""}`}>
                  {n === 1 ? <User className="h-3.5 w-3.5" aria-hidden /> : <Users className="h-3.5 w-3.5" aria-hidden />}
                  {n === 1 ? "Just me" : n === 2 ? "Two of us" : `${n} guests`}
                </button>
              ))}
            </div>
            {s.guests > 1 && <p className="mt-2 text-xs text-stone">Larger group or bridal party? <Link href="/packages/enquire?type=GROUP" className="link">Send us an enquiry</Link>.</p>}
          </div>
          {chosen.addOns.length > 0 && (
            <fieldset>
              <legend className="font-semibold">Add a little extra</legend>
              <div className="mt-3 grid gap-2 sm:grid-cols-2">
                {chosen.addOns.map((a) => {
                  const on = s.addOnIds.includes(a.id);
                  return (
                    <label key={a.id} className={`flex cursor-pointer items-center justify-between gap-3 rounded-xl border px-4 py-3 text-sm transition ${on ? "border-forest bg-mist/50" : "border-ink/10 hover:border-forest/40"}`}>
                      <span className="flex items-center gap-3">
                        <input type="checkbox" checked={on} onChange={() => set((p) => ({ addOnIds: on ? p.addOnIds.filter((x) => x !== a.id) : [...p.addOnIds, a.id], start: null }))} className="h-4 w-4 accent-[#2f4a3f]" />
                        <span>{a.name}{a.durationMin > 0 && <span className="text-stone"> · +{a.durationMin} min</span>}</span>
                      </span>
                      <span className="font-semibold">+{naira(a.price)}</span>
                    </label>
                  );
                })}
              </div>
              {s.guests > 1 && <p className="mt-2 text-xs text-stone">Add-ons apply to every guest.</p>}
            </fieldset>
          )}
        </div>
      )}
    </section>
  );
}

function OptionCard({ active, image, title, meta, sub, price, badge, onClick }) {
  return (
    <button type="button" role="radio" aria-checked={active} onClick={onClick} className={`group relative flex w-full items-stretch gap-4 border bg-paper p-3 text-left transition duration-300 sm:gap-6 sm:p-4 ${active ? "border-forest shadow-[inset_0_0_0_1px_var(--color-forest)]" : "border-ink/10 hover:border-ink/30"}`}>
      <span className="relative aspect-square w-[5.5rem] shrink-0 overflow-hidden bg-linen sm:aspect-[4/3] sm:w-32">
        {image && <Image src={image} alt="" fill sizes="128px" className="object-cover transition duration-700 group-hover:scale-105" />}
      </span>
      <span className="flex min-w-0 flex-1 flex-col justify-center pr-7">
        <span className="block font-display text-[1.35rem] leading-tight text-ink sm:text-[1.6rem]">{title}</span>
        {sub && <span className="mt-1 line-clamp-2 block text-[13px] leading-snug text-stone sm:line-clamp-1 sm:text-sm">{sub}</span>}
        <span className="mt-2.5 flex flex-wrap items-center gap-x-4 gap-y-1.5 text-xs text-stone">
          <span className="text-[13px] font-medium tabular-nums text-ink">{price}</span>
          <span className="inline-flex items-center gap-1.5"><Clock className="h-3.5 w-3.5" strokeWidth={1.4} aria-hidden />{meta}</span>
          {badge && <span className="bg-clay-light px-2 py-0.5 font-medium text-clay">{badge}</span>}
        </span>
      </span>
      <span className={`absolute right-3 top-3 grid h-5 w-5 place-items-center rounded-full border transition sm:right-4 sm:top-4 ${active ? "border-forest bg-forest text-cream" : "border-ink/20 group-hover:border-ink/40"}`}>{active && <Check className="h-3 w-3" aria-hidden />}</span>
    </button>
  );
}

// ─── Step 2: therapist ─────────────────────────────────────────────────────

function StepTherapist({ s, set, qualified, guests }) {
  return (
    <section aria-labelledby="th-step">
      <StepTitle title={<span id="th-step">Choose your therapist</span>}>
        {guests > 1 ? "Each guest has their own therapist. Your choice applies to you; we'll match the others." : "Every therapist is trained and certified for this treatment."}
      </StepTitle>
      <div className="grid gap-3 sm:grid-cols-2" role="radiogroup" aria-label="Therapist">
        <TherapistOption active={!s.staffId && !s.gender} onClick={() => set({ staffId: null, gender: null, start: null })} title="No preference" sub="The first available specialist, with the most times to choose from." icon={<Sparkles className="h-6 w-6" aria-hidden />} />
        <TherapistOption active={!s.staffId && s.gender === "F"} onClick={() => set({ staffId: null, gender: "F", start: null })} title="A female therapist" sub="Any available female specialist." icon={<User className="h-6 w-6" aria-hidden />} />
        <TherapistOption active={!s.staffId && s.gender === "M"} onClick={() => set({ staffId: null, gender: "M", start: null })} title="A male therapist" sub="Any available male specialist." icon={<User className="h-6 w-6" aria-hidden />} />
        {qualified.map((t) => (
          <TherapistOption
            key={t.id}
            active={s.staffId === t.id}
            onClick={() => set({ staffId: t.id, gender: null, start: null })}
            title={t.firstName}
            sub={t.title}
            extra={t.specialties.slice(0, 2).join(" · ")}
            icon={<span className="font-display text-2xl">{t.firstName[0]}{t.lastName[0]}</span>}
          />
        ))}
      </div>
    </section>
  );
}

function TherapistOption({ active, onClick, title, sub, extra, icon }) {
  return (
    <button type="button" role="radio" aria-checked={active} onClick={onClick} className={`flex items-center gap-4 rounded-2xl border bg-paper p-4 text-left transition ${active ? "border-forest ring-2 ring-forest/15" : "border-ink/10 hover:border-forest/40"}`}>
      <span className={`grid h-14 w-14 shrink-0 place-items-center rounded-full ${active ? "bg-forest text-cream" : "bg-mist text-forest"}`}>{icon}</span>
      <span className="min-w-0">
        <span className="block font-semibold text-ink">{title}</span>
        <span className="block text-sm text-stone">{sub}</span>
        {extra && <span className="mt-0.5 block text-xs text-sage-dark">{extra}</span>}
      </span>
    </button>
  );
}

// ─── Step 3: date & time ───────────────────────────────────────────────────

function StepTime({ s, set, planQuery, data, service }) {
  const [from, setFrom] = useState(() => (s.date && s.date >= data.today ? addDays(s.date, -Math.min(3, Math.max(0, Math.round((new Date(s.date) - new Date(data.today)) / 864e5)))) : data.today));
  const [days, setDays] = useState(null);
  const [slots, setSlots] = useState(null);
  const [loadingSlots, setLoadingSlots] = useState(false);
  const [error, setError] = useState(null);
  const WINDOW = 14;
  const lastDay = addDays(data.today, data.rules.maxAdvanceDays);

  useEffect(() => {
    let cancelled = false;
    setDays(null);
    fetch(`/api/v1/availability/days?${planQuery}&from=${from}&days=${WINDOW}`, { cache: "no-store" })
      .then((r) => r.json())
      .then((j) => {
        if (cancelled) return;
        if (j.error) return setError(j.error);
        setDays(j.days);
        if (!s.date || s.date < from || s.date > addDays(from, WINDOW - 1)) {
          const first = j.days.find((d) => d.count > 0);
          if (first) set({ date: first.date });
        }
      })
      .catch(() => !cancelled && setError("We couldn't load availability. Check your connection and try again."));
    return () => { cancelled = true; };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [planQuery, from]);

  useEffect(() => {
    if (!s.date) return;
    let cancelled = false;
    setLoadingSlots(true);
    fetch(`/api/v1/availability?${planQuery}&date=${s.date}`, { cache: "no-store" })
      .then((r) => r.json())
      .then((j) => {
        if (cancelled) return;
        setSlots(j.slots ?? []);
        if (j.error) setError(j.error);
      })
      .finally(() => !cancelled && setLoadingSlots(false));
    return () => { cancelled = true; };
  }, [planQuery, s.date]);

  const groups = useMemo(() => {
    const g = { Morning: [], Afternoon: [], Evening: [] };
    for (const sl of slots ?? []) (sl.hour < 12 ? g.Morning : sl.hour < 17 ? g.Afternoon : g.Evening).push(sl);
    return g;
  }, [slots]);

  return (
    <section aria-labelledby="time-step">
      <StepTitle title={<span id="time-step">Pick a date and time</span>}>Live availability: what you see is free right now. We’ll hold your slot for {data.rules.holdMinutes} minutes while you pay.</StepTitle>
      {error && <p className="mb-4 rounded-xl bg-red-50 px-4 py-3 text-sm text-danger" role="alert">{error}</p>}

      <div className="flex items-center gap-2">
        <button type="button" onClick={() => setFrom((f) => (addDays(f, -WINDOW) < data.today ? data.today : addDays(f, -WINDOW)))} disabled={from <= data.today} className="rounded-full border border-ink/10 p-2 disabled:opacity-30" aria-label="Earlier dates"><ChevronLeft className="h-5 w-5" /></button>
        <div className="no-scrollbar flex flex-1 gap-2 overflow-x-auto py-1" role="listbox" aria-label="Dates">
          {(days ?? Array.from({ length: WINDOW }, (_, i) => ({ date: addDays(from, i), count: null }))).map((d) => {
            const active = d.date === s.date;
            const disabled = d.count === 0;
            return (
              <button
                key={d.date}
                type="button"
                role="option"
                aria-selected={active}
                disabled={d.count === null}
                onClick={() => set({ date: d.date, start: null })}
                className={`flex w-[68px] shrink-0 flex-col items-center rounded-2xl border px-2 py-3 transition ${active ? "border-forest bg-forest text-cream" : disabled ? "border-ink/5 bg-linen/50 text-stone/60" : "border-ink/10 bg-paper hover:border-forest/50"} ${d.count === null ? "animate-pulse" : ""}`}
              >
                <span className="text-[11px] font-semibold uppercase tracking-wider">{fmtDay(d.date, { weekday: "short" })}</span>
                <span className="mt-0.5 font-display text-2xl leading-none">{fmtDay(d.date, { day: "numeric" })}</span>
                <span className="mt-1 text-[10px]">{fmtDay(d.date, { month: "short" })}</span>
                <span className={`mt-1.5 h-1.5 w-1.5 rounded-full ${d.count === null ? "bg-transparent" : d.count === 0 ? "bg-ink/15" : d.count < 6 ? "bg-clay" : "bg-sage"}`} aria-hidden />
                <span className="sr-only">{d.count === 0 ? "fully booked" : d.count < 6 ? "limited availability" : "available"}</span>
              </button>
            );
          })}
        </div>
        <button type="button" onClick={() => setFrom((f) => addDays(f, WINDOW))} disabled={addDays(from, WINDOW) > lastDay} className="rounded-full border border-ink/10 p-2 disabled:opacity-30" aria-label="Later dates"><ChevronRight className="h-5 w-5" /></button>
      </div>
      <p className="mt-2 flex items-center gap-4 text-xs text-stone">
        <span className="inline-flex items-center gap-1.5"><span className="h-1.5 w-1.5 rounded-full bg-sage" />Good availability</span>
        <span className="inline-flex items-center gap-1.5"><span className="h-1.5 w-1.5 rounded-full bg-clay" />Filling up</span>
        <span className="inline-flex items-center gap-1.5"><span className="h-1.5 w-1.5 rounded-full bg-ink/15" />Fully booked</span>
      </p>

      <div className="mt-8" aria-live="polite">
        {s.date && <h3 className="font-display text-2xl text-forest">{fmtDay(s.date, { weekday: "long", day: "numeric", month: "long" })}</h3>}
        {loadingSlots || slots === null ? (
          <div className="mt-4 grid grid-cols-3 gap-2 sm:grid-cols-5">{Array.from({ length: 10 }).map((_, i) => <div key={i} className="h-11 animate-pulse rounded-xl bg-linen" />)}</div>
        ) : slots.length === 0 ? (
          <Waitlist date={s.date} service={service} />
        ) : (
          <div className="mt-4 space-y-6">
            {Object.entries(groups).map(([label, list]) =>
              list.length ? (
                <div key={label}>
                  <p className="mb-2.5 text-xs font-semibold uppercase tracking-[0.16em] text-stone">{label}</p>
                  <div className="grid grid-cols-3 gap-2 sm:grid-cols-5 md:grid-cols-6" role="radiogroup" aria-label={`${label} times`}>
                    {list.map((sl) => {
                      const active = s.start === sl.start;
                      return (
                        <button key={sl.start} type="button" role="radio" aria-checked={active} onClick={() => set({ start: sl.start })} className={`rounded-xl border py-2.5 text-sm font-semibold transition ${active ? "border-forest bg-forest text-cream" : "border-ink/10 bg-paper hover:border-forest/50"}`}>
                          {fmtTime(sl.start)}
                        </button>
                      );
                    })}
                  </div>
                </div>
              ) : null
            )}
          </div>
        )}
      </div>
    </section>
  );
}

function Waitlist({ date, service }) {
  const [state, setState] = useState(null);
  const [pending, setPending] = useState(false);
  if (!service) return <p className="mt-4 rounded-2xl bg-linen/60 p-5 text-sm text-stone">This day is fully booked. Please try another date.</p>;
  async function submit(e) {
    e.preventDefault();
    setPending(true);
    const { joinWaitlistAction } = await import("@/app/actions/forms");
    const res = await joinWaitlistAction(null, new FormData(e.currentTarget));
    setState(res);
    setPending(false);
  }
  return (
    <div className="mt-4 rounded-2xl border border-ink/10 bg-paper p-6">
      <p className="font-semibold">This day is fully booked.</p>
      <p className="mt-1 text-sm text-stone">Try another date, or join the waitlist and we’ll WhatsApp you if a slot opens. First to book gets it.</p>
      {state?.ok ? (
        <p className="mt-4 inline-flex items-center gap-2 text-sm font-medium text-success"><Check className="h-4 w-4" />You’re on the waitlist.</p>
      ) : (
        <form onSubmit={submit} className="mt-4 grid gap-3 sm:grid-cols-[1fr_1fr_auto]">
          <input type="hidden" name="service" value={service.slug} />
          <input type="hidden" name="date" value={date} />
          <label className="sr-only" htmlFor="wl-name">Name</label>
          <input id="wl-name" name="name" required placeholder="Your name" className="field py-2.5" />
          <label className="sr-only" htmlFor="wl-phone">WhatsApp number</label>
          <input id="wl-phone" name="phone" required placeholder="WhatsApp number" inputMode="tel" className="field py-2.5" />
          <button className="btn-outline" disabled={pending}>{pending ? <Loader2 className="h-4 w-4 animate-spin" /> : "Join waitlist"}</button>
          {state?.error && <p className="field-error sm:col-span-3">{state.error}</p>}
        </form>
      )}
    </div>
  );
}

// ─── Step 4: details ───────────────────────────────────────────────────────

function StepDetails({ s, set, client, guests }) {
  const d = s.details;
  const upd = (patch) => set((p) => ({ details: { ...p.details, ...patch } }));
  return (
    <section aria-labelledby="d-step">
      <StepTitle title={<span id="d-step">Your details</span>}>We’ll send your confirmation and reminders on WhatsApp and email.</StepTitle>
      {client ? (
        <div className="flex items-center justify-between gap-4 rounded-2xl border border-ink/10 bg-paper p-5">
          <div>
            <p className="font-semibold">{client.firstName} {client.lastName}</p>
            <p className="text-sm text-stone">{client.phone} {client.email && `· ${client.email}`}</p>
          </div>
          <span className="inline-flex items-center gap-1.5 rounded-full bg-mist px-3 py-1 text-xs font-semibold text-forest"><Check className="h-3.5 w-3.5" />Signed in</span>
        </div>
      ) : (
        <>
          <p className="mb-5 rounded-xl bg-mist/60 px-4 py-3 text-sm text-forest">
            Been here before? <Link href="/login?next=/book" className="font-semibold underline underline-offset-4">Sign in with a one time code</Link> to use your credits and skip the health form.
          </p>
          <div className="grid gap-4 sm:grid-cols-2">
            <Field label="First name" id="fn"><input id="fn" className="field" autoComplete="given-name" value={d.firstName} onChange={(e) => upd({ firstName: e.target.value })} required /></Field>
            <Field label="Last name" id="ln"><input id="ln" className="field" autoComplete="family-name" value={d.lastName} onChange={(e) => upd({ lastName: e.target.value })} /></Field>
            <Field label="WhatsApp number" id="ph" hint="We'll send your confirmation here."><input id="ph" className="field" type="tel" inputMode="tel" autoComplete="tel" placeholder="0803 123 4567" value={d.phone} onChange={(e) => upd({ phone: e.target.value })} required /></Field>
            <Field label="Email" id="em" hint="For your receipt."><input id="em" className="field" type="email" autoComplete="email" value={d.email} onChange={(e) => upd({ email: e.target.value })} required /></Field>
          </div>
        </>
      )}

      <div className="mt-6 space-y-4">
        <label className="flex cursor-pointer items-start gap-3 text-sm">
          <input type="checkbox" className="mt-0.5 h-4 w-4 accent-[#2f4a3f]" checked={d.forSomeoneElse} onChange={(e) => upd({ forSomeoneElse: e.target.checked })} />
          <span><span className="font-medium">I’m booking for someone else</span><span className="block text-stone">A treat for a friend. They’ll be the one on the table.</span></span>
        </label>
        {d.forSomeoneElse && (
          <Field label="Guest's full name" id="rn"><input id="rn" className="field" value={d.recipientName} onChange={(e) => upd({ recipientName: e.target.value })} /></Field>
        )}
        {guests > 1 && (
          <div className="grid gap-4 sm:grid-cols-2">
            {Array.from({ length: guests - 1 }, (_, i) => (
              <Field key={i} label={`Guest ${i + 2} name`} id={`g${i}`} hint="Optional">
                <input id={`g${i}`} className="field" value={d.guestNames[i + 1] ?? ""} onChange={(e) => { const names = [...d.guestNames]; names[i + 1] = e.target.value; upd({ guestNames: names }); }} />
              </Field>
            ))}
          </div>
        )}
        <Field label="Anything we should know?" id="nt" hint="Optional, for example a birthday or a preferred room temperature.">
          <textarea id="nt" rows={3} className="field" value={d.notes} maxLength={1000} onChange={(e) => upd({ notes: e.target.value })} />
        </Field>
      </div>
    </section>
  );
}

function Field({ label, id, hint, children }) {
  return (
    <div>
      <label htmlFor={id} className="field-label">{label}</label>
      {children}
      {hint && <p className="field-hint">{hint}</p>}
    </div>
  );
}

// ─── Step 5: health ────────────────────────────────────────────────────────

function StepHealth({ s, set, client, conditions, conflicts, isMassage }) {
  const f = s.intake;
  const upd = (patch) => set((p) => ({ intake: { ...p.intake, ...patch } }));
  const mode = s.intakeMode;
  return (
    <section aria-labelledby="h-step">
      <StepTitle title={<span id="h-step">Your health form</span>}>
        So your therapist can keep you safe and tailor your treatment. Your answers are encrypted and only seen by your therapist and our spa manager.
      </StepTitle>

      <div className="grid gap-3 sm:grid-cols-2" role="radiogroup" aria-label="Health form">
        {client?.hasValidIntake && (
          <ChoiceCard active={mode === "unchanged"} onClick={() => set({ intakeMode: "unchanged" })} title="No changes since my last visit" sub="Use the form you completed in the last 12 months." />
        )}
        <ChoiceCard active={mode === "now"} onClick={() => set({ intakeMode: "now" })} title={client?.hasValidIntake ? "Update my health form" : "Complete it now"} sub="About 2 minutes." />
        {!client?.hasValidIntake && <ChoiceCard active={mode === "later"} onClick={() => set({ intakeMode: "later" })} title="I'll do it before my visit" sub="We'll WhatsApp you a secure link." />}
      </div>

      {mode === "now" && (
        <div className="mt-8 space-y-7 rounded-2xl border border-ink/10 bg-paper p-6 animate-fade-in">
          <fieldset>
            <legend className="font-semibold">Do any of these apply to you?</legend>
            <div className="mt-3 grid gap-2 sm:grid-cols-2">
              {conditions.map(([code, label]) => (
                <label key={code} className="flex cursor-pointer items-center gap-3 rounded-lg px-2 py-1.5 text-sm hover:bg-linen/60">
                  <input type="checkbox" className="h-4 w-4 accent-[#2f4a3f]" checked={f.conditions.includes(code)} onChange={(e) => upd({ conditions: e.target.checked ? [...f.conditions, code] : f.conditions.filter((c) => c !== code) })} />
                  {label}
                </label>
              ))}
            </div>
          </fieldset>
          <fieldset>
            <legend className="font-semibold">Are you pregnant?</legend>
            <div className="mt-3 flex flex-wrap items-center gap-2">
              <button type="button" aria-pressed={!f.pregnant} onClick={() => upd({ pregnant: false })} className={`chip ${!f.pregnant ? "chip-active" : ""}`}>No</button>
              <button type="button" aria-pressed={f.pregnant} onClick={() => upd({ pregnant: true })} className={`chip ${f.pregnant ? "chip-active" : ""}`}>Yes</button>
              {f.pregnant && <label className="ml-2 flex items-center gap-2 text-sm">Weeks <input type="number" min={0} max={45} className="field w-20 py-2" value={f.pregnancyWeeks} onChange={(e) => upd({ pregnancyWeeks: e.target.value })} /></label>}
            </div>
          </fieldset>
          <div className="grid gap-4 sm:grid-cols-2">
            <Field label="Allergies" id="al" hint="Nuts, fragrances, latex, products…"><input id="al" className="field" value={f.allergies} onChange={(e) => upd({ allergies: e.target.value })} placeholder="None" /></Field>
            <Field label="Medications" id="md" hint="Including retinoids or blood thinners."><input id="md" className="field" value={f.medications} onChange={(e) => upd({ medications: e.target.value })} placeholder="None" /></Field>
            <Field label="Areas to avoid or focus on" id="av"><input id="av" className="field" value={f.avoidAreas} onChange={(e) => upd({ avoidAreas: e.target.value })} /></Field>
            {isMassage && (
              <Field label="Preferred pressure" id="pr">
                <select id="pr" className="field" value={f.pressure} onChange={(e) => upd({ pressure: e.target.value })}>
                  <option value="ANY">Therapist’s advice</option><option value="LIGHT">Light</option><option value="MEDIUM">Medium</option><option value="FIRM">Firm</option>
                </select>
              </Field>
            )}
          </div>
          <div className="space-y-3 border-t border-ink/10 pt-5 text-sm">
            <label className="flex cursor-pointer items-start gap-3"><input type="checkbox" className="mt-0.5 h-4 w-4 accent-[#2f4a3f]" checked={f.consentTreatment} onChange={(e) => upd({ consentTreatment: e.target.checked })} /><span>The information above is accurate. I’ll tell the spa about any change in my health before treatment, and I consent to treatment.</span></label>
            <label className="flex cursor-pointer items-start gap-3"><input type="checkbox" className="mt-0.5 h-4 w-4 accent-[#2f4a3f]" checked={f.consentPhotos} onChange={(e) => upd({ consentPhotos: e.target.checked })} /><span className="text-stone">Optional: I’m happy for my therapist to take progress photos for skin and body treatments (never shared).</span></label>
            <Field label="Type your full name to sign" id="sg"><input id="sg" className="field font-display text-xl" value={f.signatureName} onChange={(e) => upd({ signatureName: e.target.value })} autoComplete="name" /></Field>
          </div>
        </div>
      )}

      {conflicts.length > 0 && (
        <div className="mt-6 flex gap-3 rounded-2xl border border-amber-300/60 bg-amber-50 p-5 text-sm text-amber-950" role="alert">
          <AlertTriangle className="mt-0.5 h-5 w-5 shrink-0" aria-hidden />
          <div>
            <p className="font-semibold">This treatment may not be suitable for you</p>
            <p className="mt-1">Based on your health form, your therapist may need to adapt or change this treatment. You can still book and we’ll contact you before your visit, or <Link href="/contact" className="underline">ask us for a recommendation</Link>.</p>
          </div>
        </div>
      )}
    </section>
  );
}

function ChoiceCard({ active, onClick, title, sub }) {
  return (
    <button type="button" role="radio" aria-checked={active} onClick={onClick} className={`flex items-start gap-3 rounded-2xl border bg-paper p-5 text-left transition ${active ? "border-forest ring-2 ring-forest/15" : "border-ink/10 hover:border-forest/40"}`}>
      <span className={`mt-0.5 grid h-5 w-5 shrink-0 place-items-center rounded-full border ${active ? "border-forest bg-forest text-cream" : "border-ink/25"}`}>{active && <Check className="h-3 w-3" />}</span>
      <span><span className="block font-semibold">{title}</span><span className="block text-sm text-stone">{sub}</span></span>
    </button>
  );
}

// ─── Step 6: payment ───────────────────────────────────────────────────────

function StepPayment({ s, set, client, planQuery, rules, onSlotLost }) {
  const [q, setQ] = useState(null);
  const [loading, setLoading] = useState(true);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState(null);
  const [lost, setLost] = useState(null);
  const [promoInput, setPromoInput] = useState(s.promoCode);
  const [gcInput, setGcInput] = useState(s.giftCardCode);

  const params = useMemo(() => Object.fromEntries(new URLSearchParams(planQuery)), [planQuery]);

  useEffect(() => {
    let cancelled = false;
    setLoading(true);
    fetch("/api/v1/bookings/quote", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ ...params, start: s.start, promoCode: s.promoCode, giftCardCode: s.giftCardCode, useStoreCredit: s.useStoreCredit, payInFull: s.payInFull }),
    })
      .then(async (r) => ({ status: r.status, body: await r.json() }))
      .then(({ status, body }) => {
        if (cancelled) return;
        if (status === 409) setLost(body.error);
        else if (body.error) setError(body.error);
        else setQ(body);
      })
      .finally(() => !cancelled && setLoading(false));
    return () => { cancelled = true; };
  }, [params, s.start, s.promoCode, s.giftCardCode, s.useStoreCredit, s.payInFull]);

  async function submit() {
    setSubmitting(true);
    setError(null);
    const d = s.details;
    const body = {
      ...params,
      start: s.start,
      staffId: s.staffId,
      gender: s.gender,
      firstName: d.firstName,
      lastName: d.lastName,
      phone: d.phone,
      email: d.email,
      notes: d.notes,
      forSomeoneElse: d.forSomeoneElse,
      recipientName: d.recipientName,
      guestNames: [d.forSomeoneElse ? d.recipientName : `${d.firstName} ${d.lastName}`.trim(), ...d.guestNames.slice(1)],
      promoCode: s.promoCode || undefined,
      giftCardCode: s.giftCardCode || undefined,
      useStoreCredit: s.useStoreCredit,
      payInFull: s.payInFull,
      acceptPolicy: s.acceptPolicy,
      marketingConsent: s.marketingConsent,
      intake: s.intakeMode === "now" ? { ...s.intake, pregnancyWeeks: s.intake.pregnancyWeeks === "" ? null : Number(s.intake.pregnancyWeeks) } : undefined,
    };
    try {
      const res = await fetch("/api/v1/bookings", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(body) });
      const json = await res.json();
      if (res.status === 409) {
        setLost(json.error);
        setSubmitting(false);
        return;
      }
      if (!res.ok) throw new Error(json.error ?? "Something went wrong.");
      sessionStorage.removeItem(STORE);
      window.location.assign(json.redirect);
    } catch (err) {
      setError(err.message);
      setSubmitting(false);
    }
  }

  if (lost) {
    return (
      <div className="rounded-2xl border border-amber-300/60 bg-amber-50 p-6 text-amber-950" role="alert">
        <p className="font-semibold">{lost}</p>
        <p className="mt-1 text-sm">Someone booked that time moments ago. Nothing has been charged.</p>
        <button type="button" onClick={onSlotLost} className="btn-primary mt-4">Choose another time</button>
      </div>
    );
  }

  return (
    <section aria-labelledby="p-step">
      <StepTitle title={<span id="p-step">Review & pay</span>}>Secure your booking with a deposit and pay the balance at the spa.</StepTitle>
      {loading && !q ? (
        <div className="h-64 animate-pulse rounded-2xl bg-linen" />
      ) : q ? (
        <div className="space-y-6">
          <div className="rounded-2xl border border-ink/10 bg-paper p-6">
            <ul className="space-y-3 text-[15px]">
              {q.lines.map((l, i) => (
                <li key={i}>
                  <div className="flex justify-between gap-4">
                    <span>{l.label}{q.lines.some((x) => x.guestIndex > 0) && <span className="text-stone"> · guest {l.guestIndex + 1}</span>}</span>
                    <span className={l.coveredByCredit ? "text-stone line-through" : ""}>{naira(l.price)}</span>
                  </div>
                  {l.addOns.map((a) => <div key={a.id} className="flex justify-between gap-4 pl-4 text-sm text-stone"><span>+ {a.name}</span><span>{naira(a.price)}</span></div>)}
                  {l.coveredByCredit && <p className="text-xs font-medium text-success">Covered by your treatment credit</p>}
                </li>
              ))}
            </ul>
            <dl className="mt-5 space-y-2 border-t border-ink/10 pt-4 text-sm">
              {q.memberPct > 0 && <Row label={`Member pricing (${q.memberPct}% off) applied`} value="" muted />}
              {q.creditCovered > 0 && <Row label="Package / membership credits" value={`−${naira(q.creditCovered)}`} />}
              {q.discount > 0 && <Row label={`Promo ${s.promoCode}`} value={`−${naira(q.discount)}`} />}
              <Row label="Treatment total" value={naira(q.total)} strong />
              {q.giftCardApplied > 0 && <Row label="Gift card" value={`−${naira(q.giftCardApplied)}`} />}
              {q.storeCreditApplied > 0 && <Row label="Store credit" value={`−${naira(q.storeCreditApplied)}`} />}
            </dl>
          </div>

          <div className="grid gap-3 sm:grid-cols-2">
            <CodeInput icon={Tag} label="Promo code" value={promoInput} setValue={setPromoInput} applied={s.promoCode} error={q.promoError} onApply={() => set({ promoCode: promoInput.trim().toUpperCase() })} onClear={() => { setPromoInput(""); set({ promoCode: "" }); }} />
            <CodeInput icon={Gift} label="Gift card" value={gcInput} setValue={setGcInput} applied={s.giftCardCode} error={q.giftCardError} note={q.giftCardApplied ? `Using ${naira(q.giftCardApplied)} of ${naira(q.giftCardBalance)}` : null} onApply={() => set({ giftCardCode: gcInput.trim().toUpperCase() })} onClear={() => { setGcInput(""); set({ giftCardCode: "" }); }} />
          </div>
          {client?.storeCredit > 0 && (
            <label className="flex cursor-pointer items-center gap-3 rounded-xl border border-ink/10 bg-paper px-4 py-3 text-sm">
              <input type="checkbox" className="h-4 w-4 accent-[#2f4a3f]" checked={s.useStoreCredit} onChange={(e) => set({ useStoreCredit: e.target.checked })} />
              Use my store credit ({naira(client.storeCredit)} available)
            </label>
          )}

          {q.remaining > 0 && (
            <fieldset className="grid gap-3 sm:grid-cols-2">
              <legend className="sr-only">How much to pay now</legend>
              {!q.fullPrepayRequired && (
                <PayChoice active={!s.payInFull} onClick={() => set({ payInFull: false })} title={`Pay ${naira(s.payInFull ? q.deposit : q.dueNow)} deposit`} sub={`${q.depositPercent}% now · ${naira(q.remaining - (s.payInFull ? q.deposit : q.dueNow))} at the spa`} />
              )}
              <PayChoice active={s.payInFull || q.fullPrepayRequired} onClick={() => set({ payInFull: true })} title={`Pay ${naira(q.remaining)} in full`} sub={q.fullPrepayRequired ? "Full prepayment is required for this booking." : "Nothing to pay on the day."} />
            </fieldset>
          )}

          <div className="space-y-3 text-sm">
            <label className="flex cursor-pointer items-start gap-3">
              <input type="checkbox" className="mt-0.5 h-4 w-4 accent-[#2f4a3f]" checked={s.acceptPolicy} onChange={(e) => set({ acceptPolicy: e.target.checked })} />
              <span>I accept the <Link href="/policies/cancellation-policy" target="_blank" className="link">cancellation policy</Link>: free cancellation or one reschedule up to {rules.freeWindowHours} hours before; after that the deposit is non-refundable.</span>
            </label>
            {!client && (
              <label className="flex cursor-pointer items-start gap-3 text-stone">
                <input type="checkbox" className="mt-0.5 h-4 w-4 accent-[#2f4a3f]" checked={s.marketingConsent} onChange={(e) => set({ marketingConsent: e.target.checked })} />
                <span>Send me occasional offers and wellness tips on WhatsApp and email (optional).</span>
              </label>
            )}
          </div>

          {error && <p className="rounded-xl bg-red-50 px-4 py-3 text-sm text-danger" role="alert">{error}</p>}

          <button type="button" onClick={submit} disabled={!s.acceptPolicy || submitting || loading} className="btn-accent w-full py-4 text-base">
            {submitting ? <Loader2 className="h-5 w-5 animate-spin" aria-hidden /> : <Lock className="h-4 w-4" aria-hidden />}
            {q.dueNow > 0 ? `Pay ${naira(q.dueNow)} securely` : "Confirm booking"}
          </button>
          <p className="flex items-center justify-center gap-2 text-xs text-stone"><ShieldCheck className="h-4 w-4" aria-hidden />Card, bank transfer & USSD via Paystack. We never see your card details.</p>
        </div>
      ) : (
        error && <p className="rounded-xl bg-red-50 px-4 py-3 text-sm text-danger" role="alert">{error}</p>
      )}
    </section>
  );
}

function Row({ label, value, strong, muted }) {
  return (
    <div className={`flex justify-between gap-4 ${strong ? "pt-1 text-base font-semibold text-ink" : muted ? "text-success" : "text-stone"}`}>
      <dt>{label}</dt>
      <dd>{value}</dd>
    </div>
  );
}

function CodeInput({ icon: Icon, label, value, setValue, applied, error, note, onApply, onClear }) {
  const id = `code-${label.replace(/\s/g, "")}`;
  return (
    <div>
      <label htmlFor={id} className="field-label flex items-center gap-1.5"><Icon className="h-4 w-4 text-sage-dark" aria-hidden />{label}</label>
      <div className="flex gap-2">
        <input id={id} className="field py-2.5 uppercase" value={value} onChange={(e) => setValue(e.target.value)} disabled={Boolean(applied) && !error} onKeyDown={(e) => e.key === "Enter" && (e.preventDefault(), onApply())} />
        {applied && !error ? (
          <button type="button" onClick={onClear} className="btn-outline btn-sm shrink-0">Remove</button>
        ) : (
          <button type="button" onClick={onApply} disabled={!value.trim()} className="btn-outline btn-sm shrink-0">Apply</button>
        )}
      </div>
      {applied && error && <p className="field-error">{error}</p>}
      {applied && !error && <p className="mt-1.5 text-xs font-medium text-success">{note ?? "Applied"}</p>}
    </div>
  );
}

function PayChoice({ active, onClick, title, sub }) {
  return (
    <button type="button" role="radio" aria-checked={active} onClick={onClick} className={`rounded-2xl border bg-paper p-4 text-left transition ${active ? "border-forest ring-2 ring-forest/15" : "border-ink/10 hover:border-forest/40"}`}>
      <span className="block font-semibold">{title}</span>
      <span className="block text-sm text-stone">{sub}</span>
    </button>
  );
}

// ─── Summary ───────────────────────────────────────────────────────────────

function Summary({ service, experience, addOns, guests, therapist, gender, start, durationMin, conflicts, step, onEdit, client }) {
  const item = service ?? experience;
  return (
    <aside className="lg:sticky lg:top-28 lg:self-start" aria-label="Booking summary">
      <div className="overflow-hidden rounded-3xl bg-paper shadow-soft ring-1 ring-ink/5">
        {item?.image && (
          <div className="relative aspect-[16/9]">
            <Image src={item.image} alt="" fill sizes="380px" className="object-cover" />
          </div>
        )}
        <div className="p-6">
          <p className="eyebrow">Your booking</p>
          {item ? (
            <>
              <p className="mt-2 font-display text-3xl leading-tight text-forest">{item.name}</p>
              <dl className="mt-5 space-y-3 text-sm">
                <SummaryRow icon={Clock} label="Duration" value={fmtDuration(durationMin)} onEdit={step > 0 ? () => onEdit(0) : null} />
                {addOns.length > 0 && <SummaryRow icon={Sparkles} label="Extras" value={addOns.map((a) => a.name).join(", ")} />}
                <SummaryRow icon={Users} label="Guests" value={guests === 1 ? "Just you" : `${guests} guests`} />
                <SummaryRow icon={User} label="Therapist" value={therapist ? therapist.firstName : gender === "F" ? "Any female therapist" : gender === "M" ? "Any male therapist" : "No preference"} onEdit={step > 1 ? () => onEdit(1) : null} />
                {start && <SummaryRow icon={CalendarDays} label="When" value={`${new Intl.DateTimeFormat("en-GB", { timeZone: TZ, weekday: "short", day: "numeric", month: "short" }).format(new Date(start))}, ${fmtTime(start)}`} onEdit={step > 2 ? () => onEdit(2) : null} />}
                {step >= 4 && conflicts.length > 0 && <SummaryRow icon={HeartPulse} label="Health" value="Your therapist will review" />}
              </dl>
              <div className="mt-5 flex items-baseline justify-between border-t border-ink/10 pt-4">
                <span className="text-sm text-stone">From</span>
                <span className="text-xl font-semibold">{naira(experience ? experience.price : ((service.fromPrice ?? 0) + addOns.reduce((t, a) => t + a.price, 0)) * guests)}</span>
              </div>
              {client?.memberPlan && <p className="mt-2 text-xs font-medium text-success">{client.memberPlan} member pricing applies</p>}
            </>
          ) : (
            <p className="mt-3 text-sm text-stone">Choose a treatment to get started.</p>
          )}
        </div>
      </div>
      <ul className="mt-5 space-y-2 px-2 text-xs text-stone">
        <li className="flex gap-2"><ShieldCheck className="h-4 w-4 shrink-0 text-sage-dark" aria-hidden />Free cancellation up to 24 h before</li>
        <li className="flex gap-2"><Lock className="h-4 w-4 shrink-0 text-sage-dark" aria-hidden />Secure payment by Paystack</li>
        <li className="flex gap-2"><HeartPulse className="h-4 w-4 shrink-0 text-sage-dark" aria-hidden />Health answers encrypted, therapist-only</li>
      </ul>
    </aside>
  );
}

function SummaryRow({ icon: Icon, label, value, onEdit }) {
  return (
    <div className="flex items-start gap-3">
      <Icon className="mt-0.5 h-4 w-4 shrink-0 text-sage-dark" aria-hidden />
      <dt className="sr-only">{label}</dt>
      <dd className="flex-1 text-ink">{value}</dd>
      {onEdit && <button type="button" onClick={onEdit} className="text-xs font-semibold text-forest underline underline-offset-2">Change</button>}
    </div>
  );
}
