import Link from "next/link";

export default function NotFoundContent() {
  return (
    <section className="container-page flex min-h-[70svh] flex-col justify-center py-24">
      <p className="eyebrow">Error 404</p>
      <h1 className="display-xl mt-6 max-w-4xl text-forest">This page has <em>drifted off.</em></h1>
      <p className="mt-8 max-w-md text-lg text-stone">It may have moved, or the link may be mistyped. Let’s get you somewhere calmer.</p>
      <div className="mt-12 flex flex-wrap items-center gap-8">
        <Link href="/" className="btn-primary">Back to home</Link>
        <Link href="/treatments" className="link-line text-forest">Treatments</Link>
        <Link href="/shop" className="link-line text-forest">Shop</Link>
        <Link href="/contact" className="link-line text-forest">Contact</Link>
      </div>
    </section>
  );
}
