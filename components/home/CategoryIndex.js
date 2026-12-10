"use client";

import Link from "next/link";
import Image from "next/image";
import { useState } from "react";
import { ArrowUpRight } from "lucide-react";

/** The menu as an index: hover a category and its photograph takes the stage. */
export default function CategoryIndex({ categories }) {
  const [active, setActive] = useState(0);
  return (
    <div className="grid gap-12 lg:grid-cols-[1fr_0.85fr] lg:gap-20">
      <ol className="border-t border-ink/15">
        {categories.map((c, i) => (
          <li key={c.slug} className="border-b border-ink/15" onMouseEnter={() => setActive(i)} onFocus={() => setActive(i)}>
            <Link href={`/treatments?category=${c.slug}`} className="group grid grid-cols-[2.5rem_1fr_auto] items-center gap-4 py-6 sm:py-7">
              <span className="text-[0.66rem] tabular-nums tracking-[0.2em] text-stone">0{i + 1}</span>
              <span className={`font-display text-[2.1rem] font-light leading-none transition-all duration-500 sm:text-5xl ${active === i ? "translate-x-2 italic text-forest" : "text-forest/70"}`}>{c.name}</span>
              <span className="flex items-center gap-4 text-[0.66rem] uppercase tracking-[0.2em] text-stone">
                <span className="hidden sm:inline">{c.count} {c.count === 1 ? "treatment" : "treatments"}</span>
                <ArrowUpRight className={`h-5 w-5 transition duration-500 ${active === i ? "rotate-45 text-clay" : ""}`} strokeWidth={1.3} aria-hidden />
              </span>
            </Link>
          </li>
        ))}
      </ol>
      <div className="relative hidden aspect-[4/5] overflow-hidden bg-linen lg:sticky lg:top-28 lg:block lg:self-start" aria-hidden>
        {categories.map((c, i) => c.image && (
          <Image key={c.slug} src={c.image} alt="" fill sizes="40vw" className={`object-cover transition-all duration-[1200ms] ease-[cubic-bezier(.22,1,.36,1)] ${active === i ? "scale-100 opacity-100" : "scale-110 opacity-0"}`} />
        ))}
        <div className="absolute inset-x-0 bottom-0 bg-gradient-to-t from-forest-deep/70 to-transparent p-8">
          <p className="max-w-sm font-display text-2xl font-light italic text-cream">{categories[active]?.description}</p>
        </div>
      </div>
    </div>
  );
}
