import Link from "next/link";
import { Users, Briefcase, Heart } from "lucide-react";
import { getPackages } from "@/lib/catalog";
import { PageHero, SectionHeading } from "@/components/ui";
import { PackageCard } from "@/components/cards";
import AddPackageButton from "@/components/cards/AddPackageButton";
import { IMG } from "@/lib/images";

export const metadata = {
  title: "Spa packages & experiences",
  description: "Couples retreats, bridal glow days, birthday spa parties and money-saving treatment series at ESB Brand's Rejuvenating Spa & Aesthetics, Abuja.",
};

export default async function PackagesPage() {
  const packages = await getPackages();
  const experiences = packages.filter((p) => p.kind === "EXPERIENCE");
  const series = packages.filter((p) => p.kind === "SERIES");
  return (
    <>
      <PageHero eyebrow="Packages & experiences" title="Made for celebrating, or simply slowing down" image={IMG.poolLounge}
        intro="Book an experience for a date you'll remember, or buy a series and save on the treatments you love." crumbs={[{ name: "Packages", href: "/packages" }]} />

      <section className="container-page py-16">
        <SectionHeading eyebrow="Experiences" title="Half days and full days to remember" intro="Each is scheduled as one seamless visit, with therapists, rooms and timing all arranged for you." />
        <div className="mt-10 space-y-8">
          {experiences.map((p) => (
            <PackageCard key={p.id} pkg={p} action={
              <div className="flex flex-wrap gap-2">
                <Link href={`/book?package=${p.slug}`} className="btn-primary">Book this experience</Link>
                <AddPackageButton id={p.id} label="Buy as a gift" />
              </div>
            } />
          ))}
        </div>
      </section>

      {series.length > 0 && (
        <section className="bg-linen/60 py-16">
          <div className="container-page">
            <SectionHeading eyebrow="Treatment series" title="Commit to the glow and save" intro="Buy a series and we'll load the credits onto your account. Book each session whenever suits you." />
            <div className="mt-10 space-y-8">
              {series.map((p) => <PackageCard key={p.id} pkg={p} action={<AddPackageButton id={p.id} />} />)}
            </div>
          </div>
        </section>
      )}

      <section className="container-page py-16">
        <SectionHeading eyebrow="Something bigger?" title="Groups, bridal parties and corporate wellness" align="center" />
        <div className="mt-10 grid gap-5 md:grid-cols-3">
          {[
            [Heart, "Bridal parties", "Pre-wedding glow days for the bride and her squad, with bubbles and a private lounge.", "BRIDAL"],
            [Users, "Group celebrations", "Birthdays and get togethers for 4 to 12 guests, scheduled side by side.", "GROUP"],
            [Briefcase, "Corporate wellness", "Team days, client gifting and on-site chair massage for Abuja offices.", "CORPORATE"],
          ].map(([Icon, t, d, type]) => (
            <div key={t} className="card flex flex-col p-7">
              <Icon className="h-6 w-6 text-clay" />
              <h3 className="mt-4 text-3xl text-forest">{t}</h3>
              <p className="mt-2 flex-1 text-stone">{d}</p>
              <Link href={`/packages/enquire?type=${type}`} className="link mt-5">Plan with us →</Link>
            </div>
          ))}
        </div>
      </section>
    </>
  );
}
