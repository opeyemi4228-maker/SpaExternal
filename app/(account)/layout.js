import Link from "next/link";
import { ArrowLeft } from "lucide-react";
import Logo from "@/components/Logo";
import ConsentAndAnalytics from "@/components/site/ConsentAndAnalytics";
import { signOutAction } from "@/app/actions/account";

/** Account pages: no site header or footer, just a quiet bar to get back. */
export default function AccountLayout({ children }) {
  return (
    <>
      <div className="border-b border-ink/10 bg-cream">
        <div className="container-page flex h-16 items-center justify-between gap-6">
          <Link href="/" className="inline-flex items-center gap-2 text-[0.7rem] font-medium uppercase tracking-[0.2em] text-stone transition-colors hover:text-ink">
            <ArrowLeft className="h-3.5 w-3.5" aria-hidden /> <span className="hidden sm:inline">Back to site</span><span className="sm:hidden">Site</span>
          </Link>
          <Link href="/" aria-label="ESB Brand, home"><Logo tone="dark" /></Link>
          <form action={signOutAction}>
            <button type="submit" className="text-[0.7rem] font-medium uppercase tracking-[0.2em] text-stone transition-colors hover:text-ink">Sign out</button>
          </form>
        </div>
      </div>
      <main id="main">{children}</main>
      <ConsentAndAnalytics />
    </>
  );
}
