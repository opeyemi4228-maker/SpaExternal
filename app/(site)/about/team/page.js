import Link from "next/link";
import { getTherapists } from "@/lib/catalog";
import { PageHero, EmptyState } from "@/components/ui";
import { Users } from "lucide-react";
import TherapistPortrait from "@/components/cards/TherapistPortrait";

export const revalidate = 300;
export const metadata = {
  title: "Our therapists",
  description: "Meet the specialist therapists at ESB Brand's Rejuvenating Spa & Aesthetics, Abuja, and book with the one you'd like.",
  alternates: { canonical: "/about/team" },
};

export default async function TeamPage() {
  const team = await getTherapists();
  return (
    <>
      <PageHero
        crumbs={[{ name: "Our story", href: "/about" }, { name: "Team", href: "/about/team" }]}
        eyebrow="The team"
        title={<>Specialists, <em>by name.</em></>}
        intro="Every therapist is trained, certified and specialised. Choose the one you'd like when you book, or let us match you."
      />
      <section className="container-page py-20 sm:py-28">
        {team.length ? (
          <ul className="grid gap-x-8 gap-y-20 sm:grid-cols-2 lg:grid-cols-3">
            {team.map((t, i) => (
              <li key={t.id} className="flex flex-col" data-reveal data-reveal-delay={(i % 3) * 100}>
                <TherapistPortrait person={t} index={i} sizes="(min-width:1024px) 30vw, (min-width:640px) 45vw, 100vw" />
                <div className="flex flex-1 flex-col pt-7">
                  {t.title && <p className="eyebrow-plain">{t.title}{t.level === "SENIOR" && !/senior/i.test(t.title) && " · Senior"}</p>}
                  <h2 className="mt-3 text-[2.2rem] font-light text-forest">{t.firstName} {t.lastName}</h2>
                  {t.bio && <p className="mt-4 text-[15px] leading-relaxed text-stone">{t.bio}</p>}
                  {t.specialties.length > 0 && (
                    <ul className="mt-5 flex flex-wrap gap-2">
                      {t.specialties.map((s) => <li key={s} className="border border-ink/15 px-3 py-1 text-[0.66rem] uppercase tracking-[0.16em] text-ink/80">{s}</li>)}
                    </ul>
                  )}
                  {t.languages.length > 0 && <p className="mt-4 text-sm text-stone">Speaks {t.languages.join(", ")}</p>}
                  {t.isBookable && <Link href={`/book?staff=${t.id}`} className="link-line mt-7 self-start text-forest">Book with {t.firstName}</Link>}
                </div>
              </li>
            ))}
          </ul>
        ) : (
          <EmptyState icon={Users} title="Our team page is coming soon" />
        )}
      </section>
    </>
  );
}
