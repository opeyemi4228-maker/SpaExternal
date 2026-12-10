import Header from "@/components/site/Header";
import Footer from "@/components/site/Footer";
import NotFoundContent from "@/components/site/NotFoundContent";

export const metadata = { title: "Page not found", robots: { index: false } };

/** Unmatched URLs render outside the (site) group, so bring the site chrome with us. */
export default function NotFound() {
  return (
    <>
      <Header />
      <main id="main"><NotFoundContent /></main>
      <Footer />
    </>
  );
}
