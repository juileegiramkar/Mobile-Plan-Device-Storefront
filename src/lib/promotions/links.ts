import { phonesHref } from "@/lib/catalog/filters";
import type { PromotionRule } from "./engine";

/** Where a promotion's call to action should take the shopper. */
export function dealHref(rule: Pick<PromotionRule, "conditions" | "reward">): string {
  const c = rule.conditions;
  if (rule.reward.target === "plan" || c.requiresNoDevice) return "/plans";
  return phonesHref({
    brands: c.deviceBrands ?? [],
    fiveG: c.requires5g ?? false,
    minPrice: c.deviceMinPriceCents ? Math.floor(c.deviceMinPriceCents / 100) : null,
    maxPrice: c.deviceMaxPriceCents ? Math.ceil(c.deviceMaxPriceCents / 100) : null,
  });
}

export function formatEnds(endsAt: Date | null): string | null {
  if (!endsAt) return null;
  return `Ends ${new Date(endsAt).toLocaleDateString("en-US", { month: "short", day: "numeric", timeZone: "UTC" })}`;
}
