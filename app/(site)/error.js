"use client";

import Link from "next/link";
import { useEffect } from "react";

export default function Error({ error, reset }) {
  useEffect(() => {
    console.error(error);
  }, [error]);
  return (
    <section className="container-page flex min-h-[70svh] flex-col justify-center py-24">
      <p className="eyebrow">Something went wrong</p>
      <h1 className="display-lg mt-6 max-w-3xl text-forest">A moment’s <em>pause.</em></h1>
      <p className="mt-8 max-w-md text-lg text-stone">We couldn’t load this page just now. Please try again — and if it keeps happening, message us and we’ll help you book.</p>
      <div className="mt-12 flex flex-wrap items-center gap-8">
        <button type="button" onClick={reset} className="btn-primary">Try again</button>
        <Link href="/" className="link-line text-forest">Home</Link>
      </div>
      {error?.digest && <p className="mt-10 text-xs text-stone">Reference {error.digest}</p>}
    </section>
  );
}
