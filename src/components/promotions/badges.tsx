import { PromoBadge } from "@aster/react";
import type { PhoneSummary } from "@/lib/catalog/queries";
import { matchDeviceDeals, matchPlanDeals, type PromotionRule } from "@/lib/promotions/engine";

/** Returns a badge renderer for phone cards, using the best live device deal. */
export function phoneBadges(live: PromotionRule[]) {
  return function badgeFor(phone: Pick<PhoneSummary, "brandSlug" | "has5g" | "basePriceCents">) {
    const [best] = matchDeviceDeals(
      { brandSlug: phone.brandSlug, has5g: phone.has5g, priceCents: phone.basePriceCents },
      live,
    );
    return best ? <PromoBadge>{best.rule.badge}</PromoBadge> : null;
  };
}

/** Returns a renderer for plan credits shown under a plan's price. */
export function planDeals(live: PromotionRule[]) {
  return function dealFor(plan: { slug: string }) {
    const deals = matchPlanDeals(plan.slug, live);
    if (deals.length === 0) return null;
    return (
      <ul className="mt-3 space-y-1">
        {deals.map((deal) => (
          <li key={deal.slug} className="text-sm font-medium text-on-deal-soft">
            {deal.badge}
          </li>
        ))}
      </ul>
    );
  };
}
