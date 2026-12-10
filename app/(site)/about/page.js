import Link from "next/link";
import Image from "next/image";
import { notFound } from "next/navigation";
import { db } from "@/lib/db";
import { getTherapists } from "@/lib/catalog";
import { renderMarkdown } from "@/lib/markdown";
import { IMG } from "@/lib/images";
import { PageHero, SectionHeading } from "@/components/ui";
import TherapistPortrait from "@/components/cards/TherapistPortrait";

export const revalidate = 300;

export async function generateMetadata() {
  const page = await db.page.findUnique({ where: { slug: "our-story" } });
  return {
    title: page?.title ?? "Our story",
    description: page?.seoDescription ?? page?.summary ?? "The story behind Rejuvenating Spa, a calm day spa in Lekki, Lagos.",
    alternates: { canonical: "/about" },
  };
}

export default async function AboutPage() {
  const [page, team, gallery] = await Promise.all([
    db.page.findUnique({ where: { slug: "our-story" } }),
    getTherapists(),
    db.galleryImage.findMany({ orderBy: { sort: "asc" }, take: 3 }),
  ]);
  if (!page) notFound();

  return (
    <>
      <PageHero image={IMG.bath} crumbs={[{ name: "Our story", href: "/about" }]} eyebrow="Our story" title={<>A deep breath <em>in a busy city.</em></>} />

      <section className="container-page py-28 sm:py-36">
        <div className="grid gap-12 lg:grid-cols-12">
          <p className="eyebrow lg:col-span-3" data-reveal>Rejuvenating Spa</p>
          <p className="lede lg:col-span-8" data-reveal>{page.summary}</p>
        </div>
      </section>

      <section className="container-page">
        <div className="grid gap-16 lg:grid-cols-12">
          <div className="lg:col-span-5">
            <div className="relative aspect-[4/5] overflow-hidden bg-linen lg:sticky lg:top-32" data-reveal="image">
              <Image src={gallery[0]?.src ?? IMG.poolLounge} alt={gallery[0]?.alt ?? ""} fill sizes="(min-width:1024px) 40vw, 100vw" className="object-cover" />
            </div>
          </div>
          <article className="prose-spa lg:col-span-6 lg:col-start-7" dangerouslySetInnerHTML={{ __html: renderMarkdown(page.body) }} />
        </div>
      </section>

      {gallery.length > 2 && (
        <section className="container-page pt-28 sm:pt-36" aria-hidden>
          <div className="grid grid-cols-12 gap-4 sm:gap-8">
            <div className="relative col-span-7 aspect-[16/11] overflow-hidden bg-linen" data-reveal="image"><Image src={gallery[1].src} alt="" fill sizes="58vw" className="object-cover" /></div>
            <div className="relative col-span-5 mt-[20%] aspect-[4/5] overflow-hidden bg-linen" data-reveal="image" data-reveal-delay="200"><Image src={gallery[2].src} alt="" fill sizes="40vw" className="object-cover" /></div>
          </div>
        </section>
      )}

      {team.length > 0 && (
        <section className="container-page pt-28 sm:pt-36" aria-labelledby="team">
          <SectionHeading
            eyebrow="The team"
            title={<span id="team">The hands <em>you’ll be in</em></span>}
            action={<Link href="/about/team" className="link-line shrink-0 text-forest">Meet everyone</Link>}
          />
          <ul className="mt-16 grid grid-cols-2 gap-x-5 gap-y-12 lg:grid-cols-4 lg:gap-x-8">
            {team.slice(0, 4).map((t, i) => (
              <li key={t.id} data-reveal data-reveal-delay={i * 100}>
                <TherapistPortrait person={t} index={i} className="aspect-[3/4]" sizes="(min-width:1024px) 22vw, 45vw" />
                <p className="mt-5 font-display text-2xl text-forest">{t.firstName} {t.lastName}</p>
                {t.title && <p className="mt-1 eyebrow-plain">{t.title}</p>}
              </li>
            ))}
          </ul>
        </section>
      )}
    </>
  );
}
