import type { Metadata } from "next";
import Link from "next/link";
import { SubmitButton } from "@/components/cart/submit-button";
import { PlanCards } from "@/components/plans/plan-cards";
import { planDeals } from "@/components/promotions/badges";
import { addPlanLine } from "@/lib/cart/actions";
import { getPlans } from "@/lib/plans/queries";
import { getStorefrontPromotions } from "@/lib/promotions/queries";

export const metadata: Metadata = {
  title: "Compare plans",
  description: "Compare Aster Mobile plans side by side: data, hotspot, streaming quality and international use.",
};

export default async function PlansPage() {
  const [plans, { live }] = await Promise.all([getPlans(), getStorefrontPromotions()]);

  return (
    <div className="container-page py-10">
      <div className="max-w-2xl">
        <h1 className="text-3xl font-semibold tracking-tight sm:text-4xl">Pick a plan that fits</h1>
        <p className="mt-2 text-lg text-muted">
          Every plan includes 5G, unlimited talk and text, and no annual contract.
        </p>
      </div>
      <div className="mt-10">
        <PlanCards
          plans={plans}
          dealFor={planDeals(live)}
          actions={(plan) => (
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
          )}
        />
      </div>
    </div>
  );
}
