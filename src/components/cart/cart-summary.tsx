import { formatPrice, OrderSummary } from "@aster/react";
import { SAVINGS_HORIZON_MONTHS, type CartPricing } from "@/lib/promotions/engine";

type Props = { pricing: CartPricing; children?: React.ReactNode };

export function CartSummary({ pricing, children }: Props) {
  return (
    <OrderSummary
      rows={[
        { label: "Due today", cents: pricing.dueTodayCents, total: true },
        { label: "Monthly", cents: pricing.monthlyCents, per: "month", total: true },
      ]}
      savingsCents={pricing.savings.totalCents}
    >
      {pricing.applied.length > 0 && (
        <div className="mb-4 text-sm">
          <p className="text-xs text-muted">Your savings over {SAVINGS_HORIZON_MONTHS} months:</p>
          <ul className="mt-2 space-y-1" aria-label="Applied promotions">
            {pricing.applied.map((promo) => (
              <li key={promo.slug} className="flex justify-between gap-3" data-promo={promo.slug}>
                <span className="text-muted">{promo.title}</span>
                <span className="shrink-0 font-medium text-success">
                  −{formatPrice(promo.amountCents)}
                  {promo.target === "plan" ? "/mo" : ""}
                </span>
              </li>
            ))}
          </ul>
        </div>
      )}
      <p className="text-xs text-muted">Taxes and fees are not included. Demo store: no real payment is taken.</p>
      {children && <div className="mt-4">{children}</div>}
    </OrderSummary>
  );
}
