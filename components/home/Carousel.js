"use client";

import { useEffect, useRef, useState } from "react";
import { ArrowLeft, ArrowRight } from "lucide-react";

/** Native scroll-snap carousel with prev/next controls and a progress hairline. */
export default function Carousel({ children, label, itemClass = "w-[82%] sm:w-[46%] lg:w-[31%] xl:w-[23.5%]" }) {
  const ref = useRef(null);
  const [state, setState] = useState({ start: true, end: false, progress: 0 });

  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    const update = () => {
      const max = el.scrollWidth - el.clientWidth;
      setState({ start: el.scrollLeft < 8, end: el.scrollLeft > max - 8, progress: max > 0 ? el.scrollLeft / max : 1 });
    };
    update();
    el.addEventListener("scroll", update, { passive: true });
    window.addEventListener("resize", update);
    return () => {
      el.removeEventListener("scroll", update);
      window.removeEventListener("resize", update);
    };
  }, []);

  const go = (dir) => {
    const el = ref.current;
    const item = el.querySelector("li");
    el.scrollBy({ left: dir * (item ? item.offsetWidth + 24 : el.clientWidth * 0.8), behavior: "smooth" });
  };

  return (
    <div role="region" aria-roledescription="carousel" aria-label={label}>
      <ul ref={ref} className="no-scrollbar -mx-5 flex snap-x snap-mandatory gap-6 overflow-x-auto scroll-px-5 px-5 sm:-mx-8 sm:scroll-px-8 sm:px-8 lg:-mx-12 lg:scroll-px-12 lg:px-12">
        {(Array.isArray(children) ? children : [children]).map((child, i) => (
          <li key={i} className={`shrink-0 snap-start ${itemClass}`}>{child}</li>
        ))}
      </ul>
      <div className="mt-10 flex items-center gap-8">
        <div className="h-px flex-1 bg-ink/10" aria-hidden>
          <div className="h-px bg-forest transition-[width] duration-300" style={{ width: `${Math.max(8, state.progress * 100)}%` }} />
        </div>
        <div className="flex gap-2">
          <button type="button" onClick={() => go(-1)} disabled={state.start} className="grid h-12 w-12 place-items-center rounded-full border border-ink/20 text-forest transition hover:border-forest hover:bg-forest hover:text-cream disabled:opacity-30 disabled:hover:bg-transparent disabled:hover:text-forest" aria-label="Previous">
            <ArrowLeft className="h-4 w-4" strokeWidth={1.4} />
          </button>
          <button type="button" onClick={() => go(1)} disabled={state.end} className="grid h-12 w-12 place-items-center rounded-full border border-ink/20 text-forest transition hover:border-forest hover:bg-forest hover:text-cream disabled:opacity-30 disabled:hover:bg-transparent disabled:hover:text-forest" aria-label="Next">
            <ArrowRight className="h-4 w-4" strokeWidth={1.4} />
          </button>
        </div>
      </div>
    </div>
  );
}
