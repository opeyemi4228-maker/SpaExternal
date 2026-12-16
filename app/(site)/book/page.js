import { db } from "@/lib/db";
import { getServiceCategories, getTherapists } from "@/lib/catalog";
import { getCurrentClient } from "@/lib/session";
import { validIntakeForm, activeMembership } from "@/lib/clients";
import { getRules } from "@/lib/settings";
import { fromPrice } from "@/lib/pricing";
import { CONDITIONS } from "@/lib/intake";
import { lagosDateKey } from "@/lib/time";
import BookingWizard from "@/components/booking/BookingWizard";

export const dynamic = "force-dynamic";

export const metadata = {
  title: "Book a treatment",
  description: "Book massages, facials, body treatments, nails and grooming online in under 2 minutes. Real-time availability, choose your therapist, secure your slot with a deposit.",
  alternates: { canonical: "/book" },
};

export default async function BookPage({ searchParams }) {
  const sp = await searchParams;
  // ?at=<ISO start> comes from a "next available" time picked elsewhere on the site.
  const atDate = sp.at && sp.service ? new Date(sp.at) : null;
  const at = atDate && !Number.isNaN(atDate.getTime()) && atDate > new Date() ? atDate : null;
  const [categories, therapists, client, rules, experiences] = await Promise.all([
    getServiceCategories(),
    getTherapists(),
    getCurrentClient(),
    getRules(),
    db.package.findMany({
      where: { isActive: true, kind: "EXPERIENCE" },
      include: { items: { include: { service: true }, orderBy: { sort: "asc" } } },
      orderBy: { sort: "asc" },
    }),
  ]);
  const serviceIds = categories.flatMap((c) => c.services.map((s) => s.id));
  const addOns = await db.addOn.findMany({ where: { isActive: true, services: { some: { id: { in: serviceIds } } } }, include: { services: { select: { id: true } } } });

  let clientInfo = null;
  if (client) {
    const [intake, membership, credits] = await Promise.all([
      validIntakeForm(client.id),
      activeMembership(client.id),
      db.clientCredit.findMany({ where: { clientId: client.id, remaining: { gt: 0 }, expiresAt: { gt: new Date() } }, select: { serviceId: true, remaining: true } }),
    ]);
    clientInfo = {
      firstName: client.firstName,
      lastName: client.lastName,
      phone: client.phone,
      email: client.email,
      storeCredit: client.storeCredit,
      hasValidIntake: Boolean(intake),
      flags: intake?.contraindications ?? [],
      memberPlan: membership?.plan.name ?? null,
      credits: credits.reduce((m, c) => ({ ...m, [c.serviceId]: (m[c.serviceId] ?? 0) + c.remaining }), {}),
    };
  }

  const data = {
    categories: categories
      .map((c) => ({
        slug: c.slug,
        name: c.name,
        services: c.services
          .filter((s) => s.onlineBookable)
          .map((s) => ({
            id: s.id,
            slug: s.slug,
            name: s.name,
            tagline: s.tagline,
            image: s.images[0] ?? null,
            durationMin: s.durationMin,
            price: s.price,
            fromPrice: fromPrice(s),
            variablePrice: Array.isArray(s.priceRules) && s.priceRules.length > 0,
            requiredSkill: s.requiredSkill,
            contraindications: s.contraindications,
            couplesOk: s.roomTypes.includes("TREATMENT"),
            addOns: addOns.filter((a) => a.services.some((x) => x.id === s.id)).map((a) => ({ id: a.id, name: a.name, price: a.price, durationMin: a.durationMin })),
          })),
      }))
      .filter((c) => c.services.length),
    experiences: experiences.map((p) => ({
      slug: p.slug,
      name: p.name,
      tagline: p.tagline,
      image: p.image,
      price: p.price,
      compareAt: p.compareAt,
      guests: p.guests,
      durationMin: p.items.reduce((s, i) => s + i.service.durationMin * i.quantity, 0),
      steps: p.items.map((i) => i.service.name),
      skills: [...new Set(p.items.map((i) => i.service.requiredSkill))],
      contraindications: [...new Set(p.items.flatMap((i) => i.service.contraindications))],
    })),
    therapists: therapists.map((t) => ({ id: t.id, firstName: t.firstName, lastName: t.lastName, title: t.title, gender: t.gender, skills: t.skills, specialties: t.specialties, photo: t.photo })),
    rules: {
      depositPercent: rules.deposit.onlinePercent,
      maxGuests: rules.booking.maxOnlineGuests,
      holdMinutes: rules.booking.holdMinutes,
      freeWindowHours: rules.cancellation.freeWindowHours,
      maxAdvanceDays: rules.booking.maxAdvanceDays,
    },
    conditions: CONDITIONS,
    today: lagosDateKey(),
  };

  return (
    <div className="bg-cream">
      <BookingWizard
        data={data}
        client={clientInfo}
        initial={{
          service: sp.service ?? null,
          category: sp.category ?? null,
          package: sp.package ?? null,
          guests: Number(sp.guests) || 1,
          staff: sp.staff ?? null,
          date: at ? lagosDateKey(at) : sp.date ?? null,
          start: at ? at.toISOString() : null,
          ref: sp.ref ?? null,
        }}
      />
    </div>
  );
}
