import Link from "next/link";
import { SubmitButton } from "@/components/cart/submit-button";
import { ExposureBeacon } from "@/components/experiments/exposure-beacon";
import { PlanCards } from "@/components/plans/plan-cards";
import { PlanTable } from "@/components/plans/plan-table";
import { planDeals } from "@/components/promotions/badges";
import { addPlanLine } from "@/lib/cart/actions";
import { PLAN_LAYOUT_EXPERIMENT, type PlanLayout } from "@/lib/experiments/plan-layout";
import { getPlans, type Plan } from "@/lib/plans/queries";
import { getStorefrontPromotions } from "@/lib/promotions/queries";

function PlanActions({ plan }: { plan: Plan }) {
  return (
    <>
      <Link
        href="/phones"
        className={`block rounded-full px-4 py-2.5 text-center text-sm font-semibold ${
          plan.isPopular ? "bg-brand-600 text-white hover:bg-brand-700" : "border border-ink/20 hover:border-ink"
        }`}
      >
        Choose a phone
      </Link>
      <form action={addPlanLine}>
        <input type="hidden" name="planId" value={plan.id} />
        <SubmitButton variant="secondary" pendingLabel="Adding…" className="w-full">
          Bring your own phone
        </SubmitButton>
      </form>
    </>
  );
}

/** The plans page body; `layout` is the experiment variant to show. */
export async function PlansView({ layout, logExposure }: { layout: PlanLayout; logExposure: boolean }) {
  const [plans, { live }] = await Promise.all([getPlans(), getStorefrontPromotions()]);
  const Layout = layout === "table" ? PlanTable : PlanCards;

  return (
    <div className="container-page py-10">
      <div className="max-w-2xl">
        <h1 className="text-3xl font-semibold tracking-tight sm:text-4xl">Pick a plan that fits</h1>
        <p className="mt-2 text-lg text-muted">
          Every plan includes 5G, unlimited talk and text, and no annual contract.
        </p>
      </div>
      <div className="mt-10">
        <Layout plans={plans} dealFor={planDeals(live)} actions={(plan) => <PlanActions plan={plan} />} />
      </div>
      {logExposure && <ExposureBeacon experiment={PLAN_LAYOUT_EXPERIMENT} variant={layout} />}
    </div>
  );
}
