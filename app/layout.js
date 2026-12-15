import { Cormorant_Garamond, Montserrat } from "next/font/google";
import "./globals.css";
import { SITE_URL } from "@/lib/seo";
import RevealObserver from "@/components/site/RevealObserver";

const display = Cormorant_Garamond({ subsets: ["latin"], weight: ["300", "400", "500", "600"], style: ["normal", "italic"], variable: "--font-cormorant", display: "swap" });
const sans = Montserrat({ subsets: ["latin"], weight: ["300", "400", "500", "600"], variable: "--font-body", display: "swap" });

export const metadata = {
  metadataBase: new URL(SITE_URL),
  title: { default: "ESB Brand | Spa, Derma, Skincare & Dental in Abuja", template: "%s · ESB Brand" },
  description:
    "A calm, premium day spa in Abuja. Book massages, facials, body treatments, nails and men's grooming online in under 2 minutes. Gift cards, memberships and skincare delivered across Nigeria.",
  applicationName: "ESB Brand",
  openGraph: { type: "website", locale: "en_NG", siteName: "ESB Brand" },
  twitter: { card: "summary_large_image" },
  formatDetection: { telephone: false },
};

export const viewport = {
  themeColor: "#22251e",
  width: "device-width",
  initialScale: 1,
};

export default function RootLayout({ children }) {
  return (
    <html lang="en-NG" data-scroll-behavior="smooth" className={`${display.variable} ${sans.variable}`} suppressHydrationWarning>
      <head>
        {/* Marks JS as running before first paint, so scroll-reveal styles never hide content for no-JS visitors. */}
        <script dangerouslySetInnerHTML={{ __html: "document.documentElement.classList.add('js')" }} />
      </head>
      <body className="min-h-dvh">
        {children}
        <RevealObserver />
      </body>
    </html>
  );
}
