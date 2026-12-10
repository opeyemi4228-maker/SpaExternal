import Image from "next/image";
import Link from "next/link";
import { redirect } from "next/navigation";
import { getCurrentClient } from "@/lib/session";
import { IMG } from "@/lib/images";
import LoginForm from "@/components/account/LoginForm";

export const metadata = { title: "Sign in", robots: { index: false } };

const safeNext = (n) => (typeof n === "string" && n.startsWith("/") && !n.startsWith("//") ? n : "/account");

export default async function LoginPage({ searchParams }) {
  const { next } = await searchParams;
  if (await getCurrentClient()) redirect(safeNext(next));
  return (
    <section className="grid min-h-[calc(100svh-var(--header-h))] lg:grid-cols-2">
      <div className="relative hidden overflow-hidden bg-forest-deep lg:block">
        <Image src={IMG.flowerBath} alt="" fill priority sizes="50vw" className="animate-ken-burns object-cover opacity-80" />
        <div className="absolute inset-0 bg-gradient-to-t from-forest-deep/80 to-transparent" />
        <p className="absolute bottom-14 left-14 right-14 font-display text-4xl font-light italic leading-tight text-cream">Your bookings, credits and membership — in one calm place.</p>
      </div>
      <div className="flex items-center justify-center px-5 py-20 sm:px-12">
        <div className="w-full max-w-md">
          <p className="eyebrow">Your account</p>
          <h1 className="display-lg mt-5 text-forest">Welcome <em>back.</em></h1>
          <p className="mt-5 text-stone">New here? Enter your number and we’ll set you up in seconds.</p>
          <div className="mt-12"><LoginForm next={safeNext(next)} /></div>
          <p className="mt-12 text-xs leading-relaxed text-stone">By continuing you agree to our <Link href="/policies/terms" className="link">terms</Link> and <Link href="/policies/privacy-policy" className="link">privacy policy</Link>.</p>
        </div>
      </div>
    </section>
  );
}
