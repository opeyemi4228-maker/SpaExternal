import Image from "next/image";
import Link from "next/link";
import { db } from "@/lib/db";
import { PageHero } from "@/components/ui";

export const revalidate = 300;
export const metadata = {
  title: "Gallery",
  description: "Inside Rejuvenating Spa, Lekki: treatment rooms, the courtyard, the sauna and more.",
  alternates: { canonical: "/about/gallery" },
};

export default async function GalleryPage() {
  const images = await db.galleryImage.findMany({ orderBy: { sort: "asc" } });
  return (
    <>
      <PageHero crumbs={[{ name: "Our story", href: "/about" }, { name: "Gallery", href: "/about/gallery" }]} eyebrow="Gallery" title={<>Inside <em>the spa</em></>} intro="Warm light, natural materials and a great deal of quiet. Come and see for yourself." />
      <section className="container-page py-20 sm:py-28">
        <ul className="columns-1 gap-6 sm:columns-2 lg:columns-3 [&>li]:mb-6">
          {images.map((g, i) => (
            <li key={g.id} className="break-inside-avoid" data-reveal="fade" data-reveal-delay={(i % 3) * 120}>
              <figure>
                <div className={`zoom-frame relative overflow-hidden bg-linen ${["aspect-[4/5]", "aspect-[4/3]", "aspect-square"][i % 3]}`}>
                  <Image src={g.src} alt={g.alt} fill sizes="(min-width:1024px) 30vw, (min-width:640px) 45vw, 100vw" className="object-cover" />
                </div>
                <figcaption className="mt-3 text-[0.7rem] uppercase tracking-[0.18em] text-stone">{g.caption ?? g.alt}</figcaption>
              </figure>
            </li>
          ))}
        </ul>
        <div className="mt-20 flex flex-wrap items-center justify-center gap-8 text-center">
          <Link href="/book" className="btn-primary">Book a visit</Link>
          <Link href="/contact" className="link-line text-forest">Plan your visit</Link>
        </div>
      </section>
    </>
  );
}
