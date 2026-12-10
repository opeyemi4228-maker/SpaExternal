import Link from "next/link";
import { BookOpen } from "lucide-react";
import { getPosts, getBlogCategories } from "@/lib/catalog";
import { PageHero, EmptyState } from "@/components/ui";
import { PostCard } from "@/components/cards";
import NewsletterForm from "@/components/site/NewsletterForm";

export const revalidate = 300;

export async function generateMetadata({ searchParams }) {
  const { category } = await searchParams;
  const cat = (await getBlogCategories()).find((c) => c.slug === category);
  return {
    title: cat ? `${cat.name} — the journal` : "The journal",
    description: "Notes on skin, rest and wellbeing from the therapists at Rejuvenating Spa, Lagos.",
    alternates: { canonical: cat ? `/blog?category=${cat.slug}` : "/blog" },
  };
}

export default async function BlogPage({ searchParams }) {
  const { category } = await searchParams;
  const [categories, posts] = await Promise.all([getBlogCategories(), getPosts({ category: typeof category === "string" ? category : undefined })]);
  const [lead, ...rest] = posts;

  return (
    <>
      <PageHero crumbs={[{ name: "Journal", href: "/blog" }]} eyebrow="The journal" title={<>Notes on skin, rest <em>& wellbeing</em></>} />
      <div className="border-b border-ink/[0.07]">
        <nav aria-label="Journal topics" className="container-page no-scrollbar flex gap-2 overflow-x-auto py-5">
          <Link href="/blog" className={`chip shrink-0 ${!category ? "chip-active" : ""}`} aria-current={!category ? "page" : undefined}>All</Link>
          {categories.map((c) => (
            <Link key={c.slug} href={`/blog?category=${c.slug}`} scroll={false} className={`chip shrink-0 ${category === c.slug ? "chip-active" : ""}`} aria-current={category === c.slug ? "page" : undefined}>{c.name}</Link>
          ))}
        </nav>
      </div>
      <section className="container-page py-20 sm:py-24">
        {lead ? (
          <>
            <div className="max-w-5xl" data-reveal><PostCard post={lead} large /></div>
            {rest.length > 0 && (
              <div className="mt-24 grid gap-x-8 gap-y-20 md:grid-cols-2 lg:grid-cols-3">
                {rest.map((p, i) => <div key={p.id} className="flex" data-reveal data-reveal-delay={(i % 3) * 120}><PostCard post={p} /></div>)}
              </div>
            )}
          </>
        ) : (
          <EmptyState icon={BookOpen} title="Nothing here yet" action={<Link href="/blog" className="btn-outline">All articles</Link>}>New articles are on their way.</EmptyState>
        )}
      </section>
      <section className="container-page">
        <div className="grid items-end gap-10 bg-linen p-10 sm:p-16 lg:grid-cols-2">
          <h2 className="display-md text-forest">The journal, <em>in your inbox.</em></h2>
          <div><p className="text-stone">One thoughtful email a month. No noise.</p><NewsletterForm source="blog" tone="light" /></div>
        </div>
      </section>
    </>
  );
}
