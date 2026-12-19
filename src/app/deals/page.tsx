import type { Metadata } from "next";
import { PromoCards } from "@/components/promotions/promo-cards";
import { getStorefrontPromotions } from "@/lib/promotions/queries";

export const metadata: Metadata = {
  title: "Deals",
  description: "Current Aster Mobile deals on phones and plans.",
};

export default async function DealsPage() {
  const { live } = await getStorefrontPromotions();
  return (
    <div className="container-page py-10">
      <h1 className="text-3xl font-semibold tracking-tight sm:text-4xl">Deals</h1>
      <p className="mt-2 max-w-2xl text-lg text-muted">
        Discounts apply automatically in your cart. When more than one phone deal fits, you get the bigger one.
      </p>
      <div className="mt-8">
        {live.length > 0 ? (
          <PromoCards promotions={live} showTerms />
        ) : (
          <p className="text-muted">No deals are running right now. Check back soon.</p>
        )}
      </div>
    </div>
  );
}
