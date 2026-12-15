import Header from "@/components/site/Header";
import Footer from "@/components/site/Footer";
import WhatsAppButton from "@/components/site/WhatsAppButton";
import ConsentAndAnalytics from "@/components/site/ConsentAndAnalytics";
import BagDrawer from "@/components/shop/BagDrawer";
import { getSiteInfo } from "@/lib/site";
import { JsonLd, localBusinessLd } from "@/lib/seo";

export default async function SiteLayout({ children }) {
  const site = await getSiteInfo();
  return (
    <>
      <Header />
      <main id="main">{children}</main>
      <Footer />
      <WhatsAppButton href={site.whatsappUrl} />
      <BagDrawer />
      <ConsentAndAnalytics />
      <JsonLd data={localBusinessLd(site)} />
    </>
  );
}
