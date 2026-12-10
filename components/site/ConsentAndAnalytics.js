"use client";

/**
 * Cookie consent (NDPA 2023): analytics and the Meta pixel load ONLY after the
 * visitor accepts. Essential cookies (session, cart) need no consent.
 */
import Script from "next/script";
import Link from "next/link";
import { useEffect, useState } from "react";

const KEY = "rs-consent";
const GA = process.env.NEXT_PUBLIC_GA_ID;
const PIXEL = process.env.NEXT_PUBLIC_META_PIXEL_ID;

export default function ConsentAndAnalytics() {
  const [consent, setConsent] = useState(null); // null = unknown, "granted" | "denied"
  const [ready, setReady] = useState(false);

  useEffect(() => {
    setConsent(localStorage.getItem(KEY));
    setReady(true);
  }, []);

  const choose = (value) => {
    localStorage.setItem(KEY, value);
    setConsent(value);
  };

  return (
    <>
      {consent === "granted" && GA && (
        <>
          <Script src={`https://www.googletagmanager.com/gtag/js?id=${GA}`} strategy="afterInteractive" />
          <Script id="ga" strategy="afterInteractive">{`window.dataLayer=window.dataLayer||[];function gtag(){dataLayer.push(arguments)}gtag('js',new Date());gtag('config','${GA}',{anonymize_ip:true});`}</Script>
        </>
      )}
      {consent === "granted" && PIXEL && (
        <Script id="pixel" strategy="afterInteractive">{`!function(f,b,e,v,n,t,s){if(f.fbq)return;n=f.fbq=function(){n.callMethod?n.callMethod.apply(n,arguments):n.queue.push(arguments)};if(!f._fbq)f._fbq=n;n.push=n;n.loaded=!0;n.version='2.0';n.queue=[];t=b.createElement(e);t.async=!0;t.src=v;s=b.getElementsByTagName(e)[0];s.parentNode.insertBefore(t,s)}(window,document,'script','https://connect.facebook.net/en_US/fbevents.js');fbq('init','${PIXEL}');fbq('track','PageView');`}</Script>
      )}
      {ready && !consent && (
        <div role="dialog" aria-label="Cookie preferences" className="fixed inset-x-3 bottom-[4.5rem] z-[65] max-w-sm animate-fade-up bg-paper p-6 shadow-lift ring-1 ring-ink/10 sm:bottom-6 sm:left-6 sm:right-auto">
          <p className="text-[13px] leading-relaxed text-ink/85">
            We use essential cookies to run bookings and your bag. With your permission we’d also like to use analytics cookies to improve the site.{" "}
            <Link href="/policies/privacy-policy" className="link">Privacy policy</Link>
          </p>
          <div className="mt-4 flex gap-2">
            <button type="button" onClick={() => choose("granted")} className="btn-primary btn-sm">Accept analytics</button>
            <button type="button" onClick={() => choose("denied")} className="btn-outline btn-sm">Essential only</button>
          </div>
        </div>
      )}
    </>
  );
}
