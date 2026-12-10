/** Wordmark + lotus mark. `tone`: "dark" (on cream), "light" (on dark/photos), or "inherit" (takes the parent's colour). */
export function LotusMark({ className = "h-8 w-8" }) {
  return (
    <svg viewBox="0 0 48 48" className={className} aria-hidden="true" fill="none">
      <path d="M24 9c5 6 6.5 12.5 0 21-6.5-8.5-5-15 0-21Z" stroke="currentColor" strokeWidth="1.3" />
      <path d="M24 30c-2.5-8.5-8-12.5-15-12 .5 8 6 12.5 15 12Z" stroke="currentColor" strokeWidth="1.3" />
      <path d="M24 30c2.5-8.5 8-12.5 15-12-.5 8-6 12.5-15 12Z" stroke="currentColor" strokeWidth="1.3" />
      <path d="M9.5 35c4.5 3 9.4 4.5 14.5 4.5s10-1.5 14.5-4.5" stroke="currentColor" strokeWidth="1.3" strokeLinecap="round" />
    </svg>
  );
}

export default function Logo({ tone = "dark", className = "", stacked = false }) {
  const color = tone === "light" ? "text-cream" : tone === "inherit" ? "text-current" : "text-forest";
  if (stacked) {
    return (
      <span className={`inline-flex flex-col items-center ${color} ${className}`}>
        <LotusMark className="h-10 w-10" />
        <span className="mt-2 font-display text-[1.9rem] font-light leading-none tracking-[0.02em]">Rejuvenating</span>
        <span className="mt-1.5 text-[0.58rem] font-medium uppercase tracking-[0.55em]">Spa · Lagos</span>
      </span>
    );
  }
  return (
    <span className={`inline-flex items-center gap-3 ${color} ${className}`}>
      <LotusMark className="h-8 w-8 shrink-0" />
      <span className="flex flex-col leading-none">
        <span className="font-display text-[1.6rem] font-light tracking-[0.01em]">Rejuvenating</span>
        <span className="mt-1 text-[0.55rem] font-medium uppercase tracking-[0.5em] opacity-80">Spa · Lagos</span>
      </span>
    </span>
  );
}
