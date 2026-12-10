"use client";

import Image from "next/image";
import { useState } from "react";

export default function ProductGallery({ images, name }) {
  const [active, setActive] = useState(0);
  return (
    <div className="lg:sticky lg:top-28 lg:self-start">
      <div className="relative aspect-[4/5] overflow-hidden bg-linen">
        {images[active] && <Image src={images[active]} alt={name} fill priority sizes="(min-width:1024px) 50vw, 100vw" className="object-cover" />}
      </div>
      {images.length > 1 && (
        <div className="mt-3 flex gap-3">
          {images.map((img, i) => (
            <button key={img} type="button" onClick={() => setActive(i)} aria-label={`Image ${i + 1}`} aria-pressed={i === active} className={`relative h-20 w-20 overflow-hidden rounded-xl ring-2 transition ${i === active ? "ring-forest" : "ring-transparent opacity-70 hover:opacity-100"}`}>
              <Image src={img} alt="" fill sizes="80px" className="object-cover" />
            </button>
          ))}
        </div>
      )}
    </div>
  );
}
