import { PageHero } from "@/components/ui";
import EnquiryForm from "@/components/forms/EnquiryForm";

export const metadata = { title: "Plan a group, bridal or corporate visit" };

const COPY = {
  BRIDAL: ["Bridal parties", "Tell us about the big day — the date, how many are joining, and the vibe you want. We'll put together a plan and a quote."],
  GROUP: ["Group celebrations", "Birthdays, reunions, girls' days. Share your date and group size and we'll schedule everyone side by side."],
  CORPORATE: ["Corporate wellness", "Team wellness days, client gifting, gift card bulk orders and on-site chair massage. We'll send a proposal within two working days."],
};

export default async function EnquirePage({ searchParams }) {
  const { type: raw } = await searchParams;
  const type = COPY[raw] ? raw : "GROUP";
  const [title, intro] = COPY[type];
  return (
    <>
      <PageHero eyebrow="Plan with us" title={title} intro={intro} crumbs={[{ name: "Packages", href: "/packages" }, { name: title }]} />
      <section className="container-page max-w-3xl py-16">
        <EnquiryForm type={type} showGroup showCompany={type === "CORPORATE"} submitLabel="Send enquiry" placeholder="Anything we should know — treatments you're interested in, budget, timing…" />
      </section>
    </>
  );
}
