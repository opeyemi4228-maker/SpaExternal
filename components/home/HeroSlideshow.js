"use client";

import Image from "next/image";
import { useEffect, useState } from "react";

/** Slow crossfading photographs with a gentle zoom. Pauses for reduced-motion users. */
export default function HeroSlideshow({ images, interval = 7000 }) {
  const [i, setI] = useState(0);
  useEffect(() => {
    if (images.length < 2 || window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    const t = setInterval(() => setI((n) => (n + 1) % images.length), interval);
    return () => clearInterval(t);
  }, [images.length, interval]);

  return (
    <div className="absolute inset-0 -z-10 overflow-hidden" aria-hidden>
      {images.map((img, n) => (
        <div key={img.src} className={`absolute inset-0 transition-opacity duration-[2000ms] ease-in-out ${n === i ? "opacity-100" : "opacity-0"}`}>
          <Image
            src={img.src}
            alt=""
            fill
            priority={n === 0}
            sizes="100vw"
            className={`object-cover transition-transform duration-[9000ms] ease-out ${n === i ? "scale-100" : "scale-[1.08]"}`}
          />
        </div>
      ))}
      <div className="absolute bottom-10 right-5 z-10 hidden gap-2 sm:right-8 lg:right-12 sm:flex">
        {images.map((img, n) => (
          <span key={img.src} className="h-px w-10 overflow-hidden bg-cream/30">
            <span className={`block h-full bg-cream ${n === i ? "w-full transition-[width] ease-linear" : "w-0"}`} style={{ transitionDuration: n === i ? `${interval}ms` : "0ms" }} />
          </span>
        ))}
      </div>
    </div>
  );
}
