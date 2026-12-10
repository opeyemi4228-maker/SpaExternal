"use client";

import Link from "next/link";
import Image from "next/image";
import { usePathname } from "next/navigation";
import { useEffect, useRef, useState } from "react";
import { ShoppingBag, User, X, ArrowUpRight, Phone, CalendarCheck } from "lucide-react";
import Logo from "@/components/Logo";
import { IMG } from "@/lib/images";

const MENU = [
  { label: "Treatments", href: "/treatments", image: IMG.oilMassage, note: "Massage, facials, body, nails & grooming" },
  { label: "Packages", href: "/packages", image: IMG.hotStones2, note: "Half-days, couples & bridal" },
  { label: "Memberships", href: "/memberships", image: IMG.poolLounge, note: "A monthly ritual, member prices" },
  { label: "Gift cards", href: "/gift-cards", image: IMG.bottleTowel, note: "Delivered by WhatsApp or email" },
  { label: "Shop", href: "/shop", image: IMG.apothecary, note: "Skincare & home, delivered" },
  { label: "Journal", href: "/blog", image: IMG.yoga, note: "Notes on skin, rest & wellbeing" },
  { label: "Our story", href: "/about", image: IMG.bath, note: "The people & the place" },
];
const SECONDARY = [
  ["Contact", "/contact"],
  ["FAQ", "/faq"],
  ["Check a gift card", "/gift-cards/balance"],
  ["Corporate wellness", "/packages/enquire?type=CORPORATE"],
];
const INLINE = [
  ["Treatments", "/treatments"],
  ["Shop", "/shop"],
  ["Gift cards", "/gift-cards"],
];

export default function HeaderClient({ announcement, cartCount, clientName, categories, contact }) {
  const pathname = usePathname();
  const [open, setOpen] = useState(false);
  const [scrolled, setScrolled] = useState(false);
  const [hover, setHover] = useState(0);
  const [bump, setBump] = useState(false);
  const closeRef = useRef(null);
  const menuBtnRef = useRef(null);

  useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > 24);
    onScroll();
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => window.removeEventListener("scroll", onScroll);
  }, []);

  // Close the menu when the route changes (adjusting state during render, not in an effect).
  const [lastPath, setLastPath] = useState(pathname);
  if (pathname !== lastPath) {
    setLastPath(pathname);
    setOpen(false);
  }

  useEffect(() => {
    document.documentElement.style.overflow = open ? "hidden" : "";
    if (open) closeRef.current?.focus();
    const onKey = (e) => {
      if (e.key === "Escape" && open) {
        setOpen(false);
        menuBtnRef.current?.focus();
      }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [open]);

  useEffect(() => {
    const onAdded = () => {
      setBump(true);
      setTimeout(() => setBump(false), 900);
    };
    window.addEventListener("cart:added", onAdded);
    return () => window.removeEventListener("cart:added", onAdded);
  }, []);

  const isActive = (href) => pathname === href || pathname.startsWith(`${href}/`);
  const hideMobileBar = pathname.startsWith("/book") || pathname.startsWith("/checkout") || pathname.startsWith("/pay");

  return (
    <>
      <a href="#main" className="sr-only focus:not-sr-only focus:fixed focus:left-4 focus:top-4 focus:z-[100] focus:bg-forest focus:px-5 focus:py-3 focus:text-cream">
        Skip to content
      </a>

      {announcement && (
        <div className="relative z-[51] bg-forest-deep text-cream">
          <div className="container-page flex items-center justify-center gap-4 py-2.5 text-center text-[0.7rem] uppercase tracking-[0.22em]">
            <span>{announcement.title}</span>
            {announcement.href && (
              <Link href={announcement.href} className="hidden shrink-0 underline decoration-cream/40 underline-offset-4 hover:decoration-cream sm:inline">
                {announcement.cta ?? "Learn more"}
              </Link>
            )}
          </div>
        </div>
      )}

      <header className="site-header sticky top-0 z-50" data-scrolled={scrolled ? "true" : "false"}>
        <div className="container-page grid h-[var(--header-h)] grid-cols-[1fr_auto_1fr] items-center gap-4">
          {/* Left: menu + a few direct links */}
          <div className="flex items-center gap-7">
            <button
              ref={menuBtnRef}
              type="button"
              onClick={() => setOpen(true)}
              aria-expanded={open}
              aria-controls="site-menu"
              className="group flex items-center gap-3 py-2 text-[0.7rem] font-medium uppercase tracking-[0.24em]"
            >
              <span className="flex w-6 flex-col gap-[5px]" aria-hidden>
                <span className="h-px w-full bg-current transition-all duration-500 group-hover:w-4" />
                <span className="h-px w-4 bg-current transition-all duration-500 group-hover:w-full" />
              </span>
              <span className="hidden sm:inline">Menu</span>
              <span className="sr-only sm:hidden">Menu</span>
            </button>
            <nav aria-label="Quick links" className="hidden xl:block">
              <ul className="flex items-center gap-7">
                {INLINE.map(([label, href]) => (
                  <li key={href}>
                    <Link href={href} aria-current={isActive(href) ? "page" : undefined} className={`text-[0.7rem] font-medium uppercase tracking-[0.24em] transition-opacity hover:opacity-100 ${isActive(href) ? "opacity-100" : "opacity-75"}`}>
                      {label}
                    </Link>
                  </li>
                ))}
              </ul>
            </nav>
          </div>

          {/* Centre: logo */}
          <Link href="/" aria-label="Rejuvenating Spa, home" className="justify-self-center">
            <Logo tone="inherit" />
          </Link>

          {/* Right: account, bag, book */}
          <div className="flex items-center justify-end gap-1 sm:gap-3">
            <Link href={clientName ? "/account" : "/login"} className="hidden items-center gap-2 p-2 text-[0.7rem] font-medium uppercase tracking-[0.24em] opacity-80 transition-opacity hover:opacity-100 md:inline-flex">
              <User className="h-[18px] w-[18px]" strokeWidth={1.4} aria-hidden />
              <span className="hidden 2xl:inline">{clientName ? clientName : "Sign in"}</span>
              <span className="sr-only 2xl:hidden">{clientName ? "My account" : "Sign in"}</span>
            </Link>
            <Link href="/cart" className={`relative p-2 opacity-90 transition hover:opacity-100 ${bump ? "scale-125" : ""}`} aria-label={`Bag, ${cartCount} item${cartCount === 1 ? "" : "s"}`}>
              <ShoppingBag className="h-5 w-5" strokeWidth={1.4} aria-hidden />
              {cartCount > 0 && (
                <span className="absolute right-0 top-0 grid h-[18px] min-w-[18px] place-items-center rounded-full bg-clay px-1 text-[0.6rem] font-medium text-white">{cartCount}</span>
              )}
            </Link>
            <Link href="/book" className="header-cta btn-primary ml-2 hidden px-6 py-3 sm:inline-flex">Book</Link>
          </div>
        </div>
      </header>

      {/* ── Full-screen menu ── */}
      <div
        id="site-menu"
        role="dialog"
        aria-modal="true"
        aria-label="Site menu"
        aria-hidden={!open}
        inert={!open}
        className={`fixed inset-0 z-[70] bg-forest-deep text-cream transition-[opacity,visibility] duration-700 ${open ? "visible opacity-100" : "invisible opacity-0"}`}
      >
        <div className="grid h-full lg:grid-cols-[1fr_38%]">
          <div className="flex h-full flex-col overflow-y-auto">
            <div className="container-page flex h-[var(--header-h)] shrink-0 items-center justify-between lg:max-w-none">
              <button ref={closeRef} type="button" onClick={() => setOpen(false)} className="flex items-center gap-3 py-2 text-[0.7rem] font-medium uppercase tracking-[0.24em]">
                <X className="h-5 w-5" strokeWidth={1.3} aria-hidden />Close
              </button>
              <Link href="/" aria-label="Rejuvenating Spa, home" className="lg:hidden"><Logo tone="light" /></Link>
              <Link href="/book" className="btn-light px-6 py-3">Book</Link>
            </div>

            <div className="container-page flex flex-1 flex-col justify-between gap-12 pb-10 pt-6 lg:max-w-none lg:pl-[8vw]">
              <nav aria-label="Main">
                <ol className="space-y-1">
                  {MENU.map((m, i) => (
                    <li
                      key={m.href}
                      onMouseEnter={() => setHover(i)}
                      onFocus={() => setHover(i)}
                      className={`transition-all duration-700 ${open ? "translate-y-0 opacity-100" : "translate-y-6 opacity-0"}`}
                      style={{ transitionDelay: open ? `${120 + i * 55}ms` : "0ms" }}
                    >
                      <Link href={m.href} className="group flex items-baseline gap-5 py-1.5" aria-current={isActive(m.href) ? "page" : undefined}>
                        <span className="w-6 text-[0.65rem] tabular-nums tracking-[0.2em] text-cream/40">0{i + 1}</span>
                        <span className={`font-display text-[2.6rem] font-light leading-[1.05] transition-all duration-500 sm:text-6xl ${hover === i ? "translate-x-2 text-cream" : "text-cream/55"} group-hover:italic`}>
                          {m.label}
                        </span>
                      </Link>
                    </li>
                  ))}
                </ol>
              </nav>

              {categories.length > 0 && (
                <div className={`transition-opacity delay-500 duration-700 ${open ? "opacity-100" : "opacity-0"}`}>
                  <p className="eyebrow text-sand">Treatments</p>
                  <ul className="mt-4 flex flex-wrap gap-x-6 gap-y-2 text-sm text-cream/75">
                    {categories.map((c) => (
                      <li key={c.slug}><Link href={`/treatments?category=${c.slug}`} className="transition hover:text-cream">{c.name}</Link></li>
                    ))}
                  </ul>
                </div>
              )}

              <div className={`grid gap-8 border-t border-cream/15 pt-8 text-sm text-cream/75 transition-opacity delay-500 duration-700 sm:grid-cols-3 ${open ? "opacity-100" : "opacity-0"}`}>
                <div>
                  <p className="eyebrow-plain text-sand">Visit</p>
                  <a href={contact.mapUrl} target="_blank" rel="noopener noreferrer" className="mt-3 block hover:text-cream">{contact.address}</a>
                </div>
                <div>
                  <p className="eyebrow-plain text-sand">Talk to us</p>
                  <a href={`tel:${contact.phone}`} className="mt-3 block hover:text-cream">{contact.phoneDisplay}</a>
                  <a href={contact.whatsappUrl} target="_blank" rel="noopener noreferrer" className="mt-1 block hover:text-cream">WhatsApp us</a>
                </div>
                <div>
                  <p className="eyebrow-plain text-sand">More</p>
                  <ul className="mt-3 space-y-1">
                    {SECONDARY.map(([l, h]) => <li key={h}><Link href={h} className="hover:text-cream">{l}</Link></li>)}
                    <li><Link href={clientName ? "/account" : "/login"} className="hover:text-cream">{clientName ? "My account" : "Sign in"}</Link></li>
                  </ul>
                </div>
              </div>
            </div>
          </div>

          {/* Image panel follows the hovered item */}
          <div className="relative hidden overflow-hidden lg:block" aria-hidden>
            {MENU.map((m, i) => (
              <Image
                key={m.href}
                src={m.image}
                alt=""
                fill
                sizes="38vw"
                className={`object-cover transition-all duration-[1400ms] ease-[cubic-bezier(.22,1,.36,1)] ${hover === i ? "scale-100 opacity-100" : "scale-110 opacity-0"}`}
              />
            ))}
            <div className="absolute inset-0 bg-gradient-to-t from-forest-deep/70 via-transparent to-transparent" />
            <p className="absolute bottom-10 left-10 right-10 flex items-end justify-between gap-6 font-display text-3xl font-light italic text-cream">
              {MENU[hover].note}
              <ArrowUpRight className="h-6 w-6 shrink-0" strokeWidth={1.2} />
            </p>
          </div>
        </div>
      </div>

      {/* ── Mobile booking bar ── */}
      {!hideMobileBar && (
        <div className="fixed inset-x-0 bottom-0 z-40 grid grid-cols-[auto_1fr] border-t border-ink/10 bg-cream/95 backdrop-blur-lg sm:hidden">
          <a href={`tel:${contact.phone}`} className="grid w-16 place-items-center border-r border-ink/10 text-forest" aria-label={`Call ${contact.phoneDisplay}`}>
            <Phone className="h-5 w-5" strokeWidth={1.4} aria-hidden />
          </a>
          <Link href="/book" className="flex items-center justify-center gap-2.5 bg-forest py-4 text-[0.72rem] font-medium uppercase tracking-[0.22em] text-cream">
            <CalendarCheck className="h-4 w-4" strokeWidth={1.4} aria-hidden />Book a treatment
          </Link>
        </div>
      )}
    </>
  );
}
