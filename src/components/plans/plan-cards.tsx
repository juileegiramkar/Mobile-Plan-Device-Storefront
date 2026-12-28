import { CardGrid, PlanCard } from "@aster/react";
import type { Plan } from "@/lib/plans/queries";
import { planFeatures } from "@/lib/plans/features";

type Props = {
  plans: Plan[];
  /** Buttons for each plan, e.g. "Add to cart". */
  actions: (plan: Plan) => React.ReactNode;
  /** Promotion line for a plan, if one applies. */
  dealFor?: (plan: Plan) => React.ReactNode;
};

/** Layout A: one card per plan, features as a checklist. */
export function PlanCards({ plans, actions, dealFor }: Props) {
  return (
    <div data-layout="cards">
      <CardGrid label="Plans">
        {plans.map((plan) => (
          <PlanCard
            key={plan.id}
            name={plan.name}
            headingLevel={2}
            tagline={plan.tagline}
            price={{ cents: plan.monthlyPriceCents, note: "per line" }}
            highlight={plan.isPopular ? "Most popular" : undefined}
            promo={dealFor?.(plan)}
            features={[
              ...planFeatures(plan),
              ...plan.perks.filter((perk) => perk !== "Wi-Fi calling").map((perk) => ({ label: perk })),
            ]}
            actions={actions(plan)}
          />
        ))}
      </CardGrid>
    </div>
  );
}
