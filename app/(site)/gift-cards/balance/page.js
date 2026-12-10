import { PageHero } from "@/components/ui";
import BalanceForm from "@/components/gifts/BalanceForm";

export const metadata = { title: "Check gift card balance" };

export default function BalancePage() {
  return (
    <>
      <PageHero eyebrow="Gift cards" title="Check your balance" intro="Enter the code from your gift card. You can use it online at checkout or when you book." crumbs={[{ name: "Gift cards", href: "/gift-cards" }, { name: "Balance" }]} />
      <section className="container-page py-16"><BalanceForm /></section>
    </>
  );
}
