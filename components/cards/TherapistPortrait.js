import Image from "next/image";
import { LotusMark } from "@/components/Logo";

const TONES = ["bg-[#ddd3c3]", "bg-[#cfd2c4]", "bg-[#e3d6cb]", "bg-[#d5cfc2]"];

/** Therapist photo, or, until the spa adds one, an initials portrait in the brand's tones. */
export default function TherapistPortrait({ person, sizes, index = 0, className = "aspect-[4/5]" }) {
  const name = `${person.firstName} ${person.lastName}`;
  if (person.photo) {
    return (
      <div className={`relative overflow-hidden bg-linen ${className}`}>
        <Image src={person.photo} alt={name} fill sizes={sizes} className="object-cover" />
      </div>
    );
  }
  return (
    <div className={`relative grid place-items-center overflow-hidden ${TONES[index % TONES.length]} ${className}`} role="img" aria-label={name}>
      <LotusMark className="absolute -bottom-[12%] -right-[12%] h-[70%] w-[70%] text-forest/[0.045]" />
      <span className="font-display text-[clamp(3.5rem,7vw,6.5rem)] font-light italic leading-none text-forest/70">
        {person.firstName[0]}{person.lastName[0]}
      </span>
    </div>
  );
}
