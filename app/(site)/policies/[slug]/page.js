import Link from "next/link";
import { notFound } from "next/navigation";
import { db } from "@/lib/db";
import { renderMarkdown } from "@/lib/markdown";
import { fmtDate } from "@/lib/time";
import { PageHero } from "@/components/ui";

export const revalidate = 300;
const POLICIES = ["cancellation-policy", "refund-policy", "privacy-policy", "terms", "health-and-safety"];

export function generateStaticParams() {
  return POLICIES.map((slug) => ({ slug }));
}

async function load(params) {
  const { slug } = await params;
  if (!POLICIES.includes(slug)) return null;
  return db.page.findUnique({ where: { slug } });
}

export async function generateMetadata({ params }) {
  const p = await load(params);
  return p ? { title: p.title, description: p.seoDescription ?? p.summary, alternates: { canonical: `/policies/${p.slug}` } } : {};
}

export default async function PolicyPage({ params }) {
  const page = await load(params);
  if (!page) notFound();
  const others = await db.page.findMany({ where: { slug: { in: POLICIES.filter((s) => s !== page.slug) } }, select: { slug: true, title: true } });
  return (
    <>
      <PageHero crumbs={[{ name: page.title, href: `/policies/${page.slug}` }]} eyebrow="Policies" title={page.title} intro={page.summary} />
      <section className="container-page grid gap-16 py-20 sm:py-28 lg:grid-cols-12">
        <article className="prose-spa lg:col-span-7" dangerouslySetInnerHTML={{ __html: renderMarkdown(page.body) }} />
        <aside className="lg:col-span-3 lg:col-start-10">
          <div className="space-y-8 lg:sticky lg:top-32">
            <p className="text-[0.7rem] uppercase tracking-[0.2em] text-stone">Last updated {fmtDate(page.updatedAt)}</p>
            <div>
              <p className="eyebrow-plain">Other policies</p>
              <ul className="mt-4 space-y-2">{others.map((o) => <li key={o.slug}><Link href={`/policies/${o.slug}`} className="text-[15px] hover:text-clay">{o.title}</Link></li>)}</ul>
            </div>
            <p className="text-sm text-stone">Questions? <Link href="/contact" className="link">Contact us</Link>.</p>
          </div>
        </aside>
      </section>
    </>
  );
}
