import Link from "next/link";
import { ArrowRight } from "lucide-react";
import { PageHero } from "@/components/ui";
import { getSiteInfo } from "@/lib/site";
import { getBranches } from "@/lib/branch-status";
import { BRAND } from "@/lib/branches";
import { lagosDateKey } from "@/lib/time";

export const today = () => lagosDateKey();

export async function whatsappFor(branch) {
  const site = await getSiteInfo();
  return `${site.whatsappUrl.split("?")[0]}?text=${encodeURIComponent(`Hello ${BRAND.name}, I'd like to ask about ${branch.name}.`)}`;
}

export function BranchHero({ branch, children }) {
  return (
    <PageHero
      image={branch.image ?? undefined}
      crumbs={[{ name: "Our branches", href: "/#branches" }, { name: branch.name, href: branch.href }]}
      eyebrow={branch.open ? BRAND.name : `${BRAND.name} · Opening soon`}
      title={branch.name}
      intro={branch.line}
    >
      {children}
    </PageHero>
  );
}

/** Small in-page navigation under the hero. */
export function JumpLinks({ links }) {
  return (
    <nav aria-label="On this page" className="border-b border-ink/10 bg-cream">
      <ul className="container-page no-scrollbar flex gap-8 overflow-x-auto">
        {links.map(([href, label]) => (
          <li key={href}><a href={href} className="block whitespace-nowrap py-4 text-[0.7rem] font-medium uppercase tracking-[0.2em] text-stone transition hover:text-ink">{label}</a></li>
        ))}
      </ul>
    </nav>
  );
}

export async function MoreBranches({ current }) {
  const others = (await getBranches()).filter((x) => x.slug !== current);
  return (
    <section className="border-t border-ink/10 bg-paper" aria-labelledby="more-branches">
      <div className="container-page py-14">
        <p id="more-branches" className="eyebrow">More from {BRAND.name}</p>
        <ul className="mt-6 grid gap-x-8 gap-y-3 sm:grid-cols-2 lg:grid-cols-4">
          {others.map((x) => (
            <li key={x.slug}>
              <Link href={x.href} className="group flex items-center justify-between gap-4 border-b border-ink/10 py-3 text-ink">
                <span>
                  <span className="block font-display text-xl">{x.name}</span>
                  <span className="text-xs text-stone">{x.open ? "Open" : "Opening soon"}</span>
                </span>
                <ArrowRight className="h-4 w-4 shrink-0 transition-transform group-hover:translate-x-0.5" aria-hidden />
              </Link>
            </li>
          ))}
        </ul>
      </div>
    </section>
  );
}

export function branchMetadata(branch, description) {
  return {
    title: branch.name,
    description: description ?? `${branch.name}, part of ${BRAND.name} in Abuja. ${branch.line}`,
    alternates: { canonical: branch.href },
  };
}
