import Link from "next/link";
import type { StorefrontPromotion } from "@/lib/promotions/queries";
import { dealHref, formatEnds } from "@/lib/promotions/links";

const TYPE_LABEL: Record<StorefrontPromotion["type"], string> = {
  bundle: "Bundle deal",
  limited_time: "Limited time",
  byop: "Bring your own phone",
  multi_line: "Multi-line",
  activation: "Online exclusive",
};

export function PromoCards({ promotions, showTerms = false }: { promotions: StorefrontPromotion[]; showTerms?: boolean }) {
  return (
    <ul className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
      {promotions.map((promo) => {
        const ends = formatEnds(promo.endsAt);
        return (
          <li key={promo.slug} className="flex flex-col rounded-2xl border border-line bg-white p-6" data-promo={promo.slug}>
            <div className="flex items-center justify-between gap-2 text-xs font-semibold uppercase tracking-wide">
              <span className="text-brand-600">{TYPE_LABEL[promo.type]}</span>
              {ends && <span className="text-accent-600">{ends}</span>}
            </div>
            <h3 className="mt-2 text-lg font-semibold leading-snug">{promo.title}</h3>
            <p className="mt-2 text-sm text-muted">{promo.description}</p>
            {showTerms && <p className="mt-3 text-xs text-muted">{promo.terms}</p>}
            <Link href={dealHref(promo)} className="mt-auto pt-5 text-sm font-semibold text-brand-600 hover:underline">
              {promo.reward.target === "plan" ? "See plans" : "Shop eligible phones"} →
            </Link>
          </li>
        );
      })}
    </ul>
  );
}
