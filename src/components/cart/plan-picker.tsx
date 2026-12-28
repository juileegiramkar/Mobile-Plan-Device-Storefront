import { PromoBadge } from "@aster/react";
import type { Plan } from "@/lib/plans/queries";
import { formatShortPrice } from "@/lib/format";

type Props = { plans: Plan[]; defaultSlug?: string };

/** Radio list of plans for a new phone line, plus a phone-only option. */
export function PlanPicker({ plans, defaultSlug = "unlimited-plus" }: Props) {
  const option =
    "flex cursor-pointer items-center justify-between gap-3 rounded-xl border border-line px-4 py-3 text-sm has-[:checked]:border-brand has-[:checked]:bg-brand-soft has-[:checked]:ring-1 has-[:checked]:ring-brand has-[:focus-visible]:outline-2";
  return (
    <fieldset>
      <legend className="mb-2 text-sm font-semibold">Plan for this line</legend>
      <div className="grid gap-2">
        {plans.map((plan) => (
          <label key={plan.id} className={option}>
            <span className="flex items-center gap-3">
              <input
                type="radio"
                name="planId"
                value={plan.id}
                defaultChecked={plan.slug === defaultSlug}
                className="size-4 accent-brand"
              />
              <span>
                <span className="font-semibold">{plan.name}</span>
                {plan.isPopular && (
                  <PromoBadge tone="highlight" className="ml-2">
                    Popular
                  </PromoBadge>
                )}
              </span>
            </span>
            <span className="font-medium">{formatShortPrice(plan.monthlyPriceCents)}/mo</span>
          </label>
        ))}
        <label className={option}>
          <span className="flex items-center gap-3">
            <input type="radio" name="planId" value="" className="size-4 accent-brand" />
            <span>
              <span className="font-semibold">Phone only</span>
              <span className="block text-xs text-muted">Unlocked, use it on your current plan</span>
            </span>
          </span>
        </label>
      </div>
    </fieldset>
  );
}
