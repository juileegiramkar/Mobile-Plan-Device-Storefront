import type { CartPricing } from "@/lib/promotions/engine";
import { formatPrice } from "@/lib/format";

type Props = { pricing: CartPricing; children?: React.ReactNode };

export function CartSummary({ pricing, children }: Props) {
  return (
    <section aria-labelledby="summary-heading" className="rounded-3xl border border-line bg-surface p-6">
      <h2 id="summary-heading" className="text-lg font-semibold">Order summary</h2>
      <dl className="mt-4 space-y-3 text-sm">
        <div className="flex items-baseline justify-between">
          <dt className="text-muted">Due today</dt>
          <dd className="text-2xl font-semibold" data-testid="due-today">{formatPrice(pricing.dueTodayCents)}</dd>
        </div>
        <div className="flex items-baseline justify-between">
          <dt className="text-muted">Monthly</dt>
          <dd className="text-lg font-semibold" data-testid="monthly">{formatPrice(pricing.monthlyCents)}/mo</dd>
        </div>
      </dl>
      {pricing.applied.length > 0 && (
        <div className="mt-5 border-t border-line pt-4">
          <p className="text-sm font-semibold text-success">
            You save {formatPrice(pricing.savings.totalCents)}
            <span className="font-normal text-muted"> over 24 months</span>
          </p>
          <ul className="mt-2 space-y-1 text-sm" aria-label="Applied promotions">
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
      <p className="mt-4 text-xs text-muted">Taxes and fees are not included. Demo store: no payment is taken.</p>
      {children && <div className="mt-5">{children}</div>}
    </section>
  );
}
