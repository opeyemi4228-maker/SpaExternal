import { LotusMark } from "@/components/Logo";

export const DESIGNS = {
  sage: { label: "Sage", bg: "bg-gradient-to-br from-forest to-sage-dark", text: "text-cream" },
  clay: { label: "Terracotta", bg: "bg-gradient-to-br from-clay to-[#7d4329]", text: "text-cream" },
  midnight: { label: "Midnight", bg: "bg-gradient-to-br from-[#1a2233] to-[#2c3a55]", text: "text-[#f3e7cf]" },
  blush: { label: "Blush", bg: "bg-gradient-to-br from-[#f3ddd3] to-[#e7c2b2]", text: "text-forest-deep" },
};

export default function GiftCardVisual({ design = "sage", amount, to, from, code, className = "" }) {
  const d = DESIGNS[design] ?? DESIGNS.sage;
  return (
    <div className={`relative aspect-[1.6/1] w-full overflow-hidden rounded-3xl p-6 shadow-lift sm:p-8 ${d.bg} ${d.text} ${className}`}>
      <LotusMark className="absolute -right-10 -bottom-12 h-56 w-56 opacity-10" />
      <div className="flex h-full flex-col justify-between">
        <div className="flex items-start justify-between">
          <div>
            <p className="font-display text-2xl leading-none tracking-[0.12em] sm:text-3xl">ESB Brand</p>
            <p className="mt-1 text-[0.62rem] uppercase tracking-[0.3em] opacity-80">ESB Brand · Abuja · Gift card</p>
          </div>
          <LotusMark className="h-8 w-8" />
        </div>
        <div>
          {to && <p className="text-sm opacity-85">For {to}{from ? ` · from ${from}` : ""}</p>}
          <p className="font-display text-5xl sm:text-6xl">{amount ? `₦${Number(amount).toLocaleString("en-NG")}` : "₦0"}</p>
          {code && <p className="mt-2 font-mono text-sm tracking-[0.2em] opacity-90">{code}</p>}
        </div>
      </div>
    </div>
  );
}
