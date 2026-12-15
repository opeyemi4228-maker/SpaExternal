import Image from "next/image";
import Link from "next/link";
import { redirect } from "next/navigation";
import { getCurrentClient } from "@/lib/session";
import { IMG } from "@/lib/images";
import { ArrowLeft } from "lucide-react";
import Logo from "@/components/Logo";
import LoginForm from "@/components/account/LoginForm";

export const metadata = { title: "Sign in or create an account", robots: { index: false } };

const safeNext = (n) => (typeof n === "string" && n.startsWith("/") && !n.startsWith("//") ? n : "/account");

export default async function LoginPage({ searchParams }) {
  const { next, mode } = await searchParams;
  const signup = mode === "signup";
  const q = (m) => `/login?${new URLSearchParams({ ...(m === "signup" ? { mode: "signup" } : {}), ...(next ? { next: safeNext(next) } : {}) })}`;
  if (await getCurrentClient()) redirect(safeNext(next));
  return (
    <section className="grid lg:grid-cols-2" style={{ minHeight: "100svh" }}>
      <div className="relative hidden overflow-hidden bg-forest-deep lg:block">
        <Image src={IMG.flowerBath} alt="" fill priority sizes="50vw" className="animate-ken-burns object-cover opacity-80" />
        <div className="absolute inset-0 bg-gradient-to-t from-forest-deep/80 to-transparent" />
        <p className="absolute bottom-14 left-14 right-14 font-display text-4xl font-light italic leading-tight text-cream">Your bookings, credits and membership, in one calm place.</p>
      </div>
      <div className="flex flex-col px-5 py-6 sm:px-12 sm:py-8">
        <div className="flex items-center justify-between gap-6">
          <Link href="/" className="inline-flex items-center gap-2 text-[0.7rem] font-medium uppercase tracking-[0.2em] text-stone transition-colors hover:text-ink">
            <ArrowLeft className="h-3.5 w-3.5" aria-hidden /> Back to site
          </Link>
          <Link href="/" aria-label="ESB Brand, home"><Logo tone="dark" /></Link>
        </div>
        <div className="mx-auto flex w-full max-w-md flex-1 flex-col justify-center py-16">
          <nav aria-label="Sign in or create an account" className="grid grid-cols-2 border-b border-ink/15">
            {[["signin", "Sign in"], ["signup", "Create account"]].map(([m, label]) => {
              const active = (m === "signup") === signup;
              return (
                <Link key={m} href={q(m)} replace aria-current={active ? "page" : undefined} className={`-mb-px border-b-2 pb-3 pt-2 text-center outline-none focus-visible:bg-ink/[0.05] text-[0.72rem] font-medium uppercase tracking-[0.2em] transition-colors ${active ? "border-clay text-ink" : "border-transparent text-stone hover:text-ink"}`}>
                  {label}
                </Link>
              );
            })}
          </nav>
          <h1 className="display-lg mt-12 text-forest">{signup ? <>Create your <em>account.</em></> : <>Welcome <em>back.</em></>}</h1>
          <p className="mt-5 text-stone">
            {signup
              ? "Book faster, keep your treatment credits and earn loyalty points. It takes less than a minute, with no password to remember."
              : "Enter your WhatsApp number or email and we’ll send you a code to sign in."}
          </p>
          <div className="mt-10"><LoginForm key={signup ? "signup" : "signin"} mode={signup ? "signup" : "signin"} next={safeNext(next)} /></div>
          <p className="mt-8 text-sm text-stone">
            {signup ? "Already have an account? " : "New to ESB Brand? "}
            <Link href={q(signup ? "signin" : "signup")} replace className="link text-ink">{signup ? "Sign in" : "Create an account"}</Link>
          </p>
          <p className="mt-6 text-xs leading-relaxed text-stone">By continuing you agree to our <Link href="/policies/terms" className="link">terms</Link> and <Link href="/policies/privacy-policy" className="link">privacy policy</Link>.</p>
        </div>
      </div>
    </section>
  );
}
