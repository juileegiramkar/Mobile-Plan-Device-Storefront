import type { Plan } from "@/lib/plans/queries";
import { planFeatures } from "@/lib/plans/features";
import { formatShortPrice } from "@/lib/format";

type Props = {
  plans: Plan[];
  actions: (plan: Plan) => React.ReactNode;
  dealFor?: (plan: Plan) => React.ReactNode;
};

/**
 * Layout B: a side-by-side comparison table. Features are rows, plans are
 * columns, so differences line up across plans. Scrolls sideways on phones
 * with the feature names pinned.
 */
export function PlanTable({ plans, actions, dealFor }: Props) {
  const features = plans.map((plan) => planFeatures(plan));
  const labels = features[0]?.map((row) => row.label) ?? [];

  return (
    <div className="-mx-4 overflow-x-auto px-4 sm:mx-0 sm:px-0" data-layout="table">
      <table className="w-full min-w-[44rem] table-fixed border-separate border-spacing-0 text-sm">
        <caption className="sr-only">Plan comparison</caption>
        <colgroup>
          <col className="w-36 sm:w-44" />
          {plans.map((plan) => (
            <col key={plan.id} />
          ))}
        </colgroup>
        <thead>
          <tr>
            <td className="sticky left-0 z-10 bg-white" />
            {plans.map((plan) => (
              <th
                key={plan.id}
                scope="col"
                className={`relative rounded-t-3xl border-x border-t px-4 pt-10 pb-4 text-left align-top font-normal ${
                  plan.isPopular ? "border-brand-600 bg-brand-50" : "border-transparent"
                }`}
              >
                {plan.isPopular && (
                  <span className="absolute top-3 left-4 rounded-full bg-brand-600 px-2.5 py-0.5 text-xs font-semibold text-white">
                    Most popular
                  </span>
                )}
                <span className="block text-base font-semibold whitespace-nowrap">{plan.name}</span>
                <span className="mt-2 block">
                  <span className="text-3xl font-semibold tracking-tight">{formatShortPrice(plan.monthlyPriceCents)}</span>
                  <span className="text-muted">/mo</span>
                </span>
                {dealFor?.(plan)}
              </th>
            ))}
          </tr>
        </thead>
        <tbody>
          {labels.map((label, row) => (
            <tr key={label}>
              <th
                scope="row"
                className="sticky left-0 z-10 border-t border-line bg-white py-3 pr-3 text-left font-medium"
              >
                {label}
              </th>
              {plans.map((plan, col) => {
                const cell = features[col][row];
                return (
                  <td
                    key={plan.id}
                    className={`border-t px-4 py-3 ${plan.isPopular ? "border-x border-x-brand-600 border-t-brand-100 bg-brand-50" : "border-line"} ${
                      cell.included ? "" : "text-muted"
                    }`}
                  >
                    {cell.value}
                  </td>
                );
              })}
            </tr>
          ))}
          <tr>
            <th scope="row" className="sticky left-0 z-10 border-t border-line bg-white py-3 pr-3 text-left align-top font-medium">
              Extras
            </th>
            {plans.map((plan) => (
              <td
                key={plan.id}
                className={`border-t px-4 py-3 align-top ${plan.isPopular ? "border-x border-x-brand-600 border-t-brand-100 bg-brand-50" : "border-line"}`}
              >
                <ul className="space-y-1">
                  {plan.perks.map((perk) => (
                    <li key={perk}>{perk}</li>
                  ))}
                </ul>
              </td>
            ))}
          </tr>
          <tr>
            <th scope="row" className="sticky left-0 z-10 bg-white">
              <span className="sr-only">Choose</span>
            </th>
            {plans.map((plan) => (
              <td
                key={plan.id}
                className={`space-y-2 rounded-b-3xl border-x border-b px-4 pt-3 pb-6 ${
                  plan.isPopular ? "border-brand-600 bg-brand-50" : "border-transparent"
                }`}
              >
                {actions(plan)}
              </td>
            ))}
          </tr>
        </tbody>
      </table>
    </div>
  );
}
