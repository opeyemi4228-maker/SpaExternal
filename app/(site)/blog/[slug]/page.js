import Link from "next/link";
import Image from "next/image";
import { notFound } from "next/navigation";
import { getPost, getPosts } from "@/lib/catalog";
import { renderMarkdown } from "@/lib/markdown";
import { fmtDateLong } from "@/lib/time";
import { Breadcrumbs } from "@/components/ui";
import { ServiceCard, ProductCard, PostCard } from "@/components/cards";
import { JsonLd, abs } from "@/lib/seo";

export const revalidate = 300;

export async function generateMetadata({ params }) {
  const { slug } = await params;
  const p = await getPost(slug);
  if (!p) return {};
  return {
    title: p.seoTitle ?? p.title,
    description: p.seoDescription ?? p.excerpt,
    alternates: { canonical: `/blog/${p.slug}` },
    openGraph: { type: "article", publishedTime: p.publishAt?.toISOString(), images: p.coverImage ? [{ url: p.coverImage }] : undefined },
  };
}

export default async function PostPage({ params }) {
  const { slug } = await params;
  const post = await getPost(slug);
  if (!post) notFound();
  const more = (await getPosts({ take: 4 })).filter((p) => p.id !== post.id).slice(0, 3);

  return (
    <article>
      <header className="container-page pt-12 sm:pt-16">
        <Breadcrumbs items={[{ name: "Journal", href: "/blog" }, { name: post.title, href: `/blog/${post.slug}` }]} />
        <div className="mx-auto mt-14 max-w-4xl text-center">
          <p className="text-[0.7rem] uppercase tracking-[0.24em] text-sage-dark">
            {post.category && <Link href={`/blog?category=${post.category.slug}`} className="hover:text-clay">{post.category.name}</Link>}
            {post.category && " · "}{post.readingMinutes} min read
          </p>
          <h1 className="display-lg mt-6 animate-fade-up text-forest">{post.title}</h1>
          <p className="mx-auto mt-7 max-w-2xl animate-fade-up text-lg leading-relaxed text-stone [animation-delay:120ms]">{post.excerpt}</p>
          <p className="mt-8 text-[0.7rem] uppercase tracking-[0.2em] text-stone">
            {post.author && <>By {post.author.firstName} {post.author.lastName} · </>}{post.publishAt && <time dateTime={post.publishAt.toISOString()}>{fmtDateLong(post.publishAt)}</time>}
          </p>
        </div>
      </header>
      {post.coverImage && (
        <div className="container-page mt-16">
          <div className="relative aspect-[16/9] overflow-hidden bg-linen" data-reveal="image">
            <Image src={post.coverImage} alt={post.coverAlt ?? ""} fill priority sizes="(min-width:1400px) 1300px, 100vw" className="object-cover" />
          </div>
        </div>
      )}
      <div className="container-narrow mt-16 sm:mt-20">
        <div className="prose-spa" dangerouslySetInnerHTML={{ __html: renderMarkdown(post.body) }} />
        <div className="mt-16 flex flex-wrap items-center justify-between gap-6 border-t border-ink/10 pt-8">
          <Link href="/blog" className="link-line text-forest">← All articles</Link>
          <Link href="/book" className="btn-primary">Book a treatment</Link>
        </div>
      </div>

      {post.services.length > 0 && (
        <section className="container-page pt-28">
          <h2 className="display-md text-forest">Treatments <em>mentioned</em></h2>
          <div className="mt-12 grid gap-8 sm:grid-cols-2 lg:grid-cols-4">{post.services.slice(0, 4).map((s) => <ServiceCard key={s.id} service={s} />)}</div>
        </section>
      )}
      {post.products.length > 0 && (
        <section className="container-page pt-28">
          <h2 className="display-md text-forest">From <em>the shop</em></h2>
          <div className="mt-12 grid grid-cols-2 gap-x-5 gap-y-12 lg:grid-cols-4">{post.products.slice(0, 4).map((p) => <ProductCard key={p.id} product={p} />)}</div>
        </section>
      )}
      {more.length > 0 && (
        <section className="container-page pt-28">
          <h2 className="display-md text-forest">Keep <em>reading</em></h2>
          <div className="mt-12 grid gap-14 md:grid-cols-3 md:gap-8">{more.map((p) => <div key={p.id} className="flex"><PostCard post={p} /></div>)}</div>
        </section>
      )}
      <JsonLd
        data={{
          "@context": "https://schema.org",
          "@type": "BlogPosting",
          headline: post.title,
          description: post.excerpt,
          image: post.coverImage,
          datePublished: post.publishAt?.toISOString(),
          dateModified: post.updatedAt.toISOString(),
          author: post.author ? { "@type": "Person", name: `${post.author.firstName} ${post.author.lastName}` } : { "@type": "Organization", name: "Rejuvenating Spa" },
          publisher: { "@id": abs("/#spa") },
          mainEntityOfPage: abs(`/blog/${post.slug}`),
        }}
      />
    </article>
  );
}
