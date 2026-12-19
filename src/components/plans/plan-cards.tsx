import type { Plan } from "@/lib/plans/queries";
import { planFeatures } from "@/lib/plans/features";
import { formatShortPrice } from "@/lib/format";

type Props = {
  plans: Plan[];
  /** Buttons for each plan, e.g. "Add to cart". */
  actions: (plan: Plan) => React.ReactNode;
  /** Promotion line for a plan, if one applies. */
  dealFor?: (plan: Plan) => React.ReactNode;
};

function Check({ on }: { on: boolean }) {
  return on ? (
    <svg viewBox="0 0 20 20" aria-hidden="true" className="mt-0.5 size-4 shrink-0 text-success">
      <path fill="currentColor" d="M7.6 14.2 3.4 10l1.4-1.4 2.8 2.8 7.6-7.6L16.6 5z" />
    </svg>
  ) : (
    <svg viewBox="0 0 20 20" aria-hidden="true" className="mt-0.5 size-4 shrink-0 text-muted/60">
      <path fill="currentColor" d="M5 9h10v2H5z" />
    </svg>
  );
}

/** Layout A: one card per plan, features as a checklist. */
export function PlanCards({ plans, actions, dealFor }: Props) {
  return (
    <ul className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4" data-layout="cards">
      {plans.map((plan) => (
        <li
          key={plan.id}
          className={`relative flex flex-col rounded-3xl border bg-white p-6 ${
            plan.isPopular ? "border-brand-600 shadow-xl shadow-brand-900/10 ring-1 ring-brand-600" : "border-line"
          }`}
        >
          {plan.isPopular && (
            <span className="absolute -top-3 left-6 rounded-full bg-brand-600 px-3 py-1 text-xs font-semibold text-white">
              Most popular
            </span>
          )}
          <h2 className="text-lg font-semibold whitespace-nowrap">{plan.name}</h2>
          <p className="mt-1 min-h-10 text-sm text-muted">{plan.tagline}</p>
          <p className="mt-4">
            <span className="text-4xl font-semibold tracking-tight">{formatShortPrice(plan.monthlyPriceCents)}</span>
            <span className="text-muted">/mo per line</span>
          </p>
          {dealFor?.(plan)}
          <ul className="mt-6 space-y-2 text-sm">
            {planFeatures(plan).map((row) => (
              <li key={row.label} className="flex gap-2">
                <Check on={row.included} />
                <span className={row.included ? "" : "text-muted"}>
                  <span className="font-medium">{row.label}:</span> {row.value}
                </span>
              </li>
            ))}
            {plan.perks
              .filter((perk) => perk !== "Wi-Fi calling")
              .map((perk) => (
                <li key={perk} className="flex gap-2">
                  <Check on />
                  <span>{perk}</span>
                </li>
              ))}
          </ul>
          <div className="mt-auto space-y-2 pt-6">{actions(plan)}</div>
        </li>
      ))}
    </ul>
  );
}
