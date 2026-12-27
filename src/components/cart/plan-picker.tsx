import { PromoBadge, RadioGroup } from "@aster/react";
import type { Plan } from "@/lib/plans/queries";
import { formatPrice } from "@/lib/format";

type Props = { plans: Plan[]; defaultSlug?: string };

/** Radio list of plans for a new phone line, plus a phone-only option. */
export function PlanPicker({ plans, defaultSlug = "unlimited-plus" }: Props) {
  return (
    <RadioGroup
      legend="Plan for this line"
      name="planId"
      defaultValue={String(plans.find((plan) => plan.slug === defaultSlug)?.id ?? "")}
      options={[
        ...plans.map((plan) => ({
          value: String(plan.id),
          label: plan.isPopular ? (
            <>
              {plan.name}{" "}
              <PromoBadge tone="highlight" className="ml-1">
                Popular
              </PromoBadge>
            </>
          ) : (
            plan.name
          ),
          aside: `${formatPrice(plan.monthlyPriceCents)}/mo`,
        })),
        { value: "", label: "Phone only", hint: "Unlocked, use it on your current plan" },
      ]}
    />
  );
}
