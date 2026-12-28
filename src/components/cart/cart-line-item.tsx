import { formatPrice, Price } from "@aster/react";
import Link from "next/link";
import { DeviceImage } from "@/components/catalog/device-image";
import { changeLinePayment, changeLinePlan, removeLine } from "@/lib/cart/actions";
import type { CartLine } from "@/lib/cart/queries";
import type { Plan } from "@/lib/plans/queries";
import type { PricedLine } from "@/lib/promotions/engine";
import { INSTALLMENT_MONTHS, formatStorage } from "@/lib/format";
import { AutoSubmitSelect } from "./auto-submit-select";
import { SubmitButton } from "./submit-button";

type Props = { index: number; line: CartLine; priced: PricedLine; plans: Plan[] };

export function CartLineItem({ index, line, priced, plans }: Props) {
  const color = line.device?.colors.find((c) => c.name === line.color) ?? line.device?.colors[0];
  const title = line.device ? line.device.name : `${line.plan?.name} · Bring your own phone`;

  return (
    <li className="rounded-3xl border border-line bg-raised p-5" data-testid="cart-line">
      <div className="grid grid-cols-[auto_1fr] gap-x-4 gap-y-3 sm:grid-cols-[auto_1fr_auto]">
        <div className="row-span-2 grid size-24 place-items-center overflow-hidden rounded-2xl bg-surface">
          {line.device && color ? (
            <DeviceImage imageKey={color.imageKey} alt="" sizes="96px" className="size-full object-contain p-1" />
          ) : (
            <svg viewBox="0 0 24 24" aria-hidden="true" className="size-10 text-link" fill="none" stroke="currentColor" strokeWidth="1.5">
              <rect x="6" y="2.5" width="12" height="19" rx="2.5" />
              <path d="M10 5h4" strokeLinecap="round" />
            </svg>
          )}
        </div>
        <div>
          <p className="text-xs font-semibold uppercase tracking-wide text-muted">Line {index + 1}</p>
          <h2 className="font-semibold">
            {line.device ? <Link href={`/phones/${line.device.slug}`} className="hover:underline">{title}</Link> : title}
          </h2>
          {line.device && line.variant && (
            <p className="text-sm text-muted">
              {formatStorage(line.variant.storageGb)} · {line.color} · {formatPrice(line.variant.priceCents)}
            </p>
          )}
        </div>
        <div className="flex flex-wrap items-baseline gap-x-3 sm:flex-col sm:items-end">
          {priced.dueTodayCents > 0 && <Price cents={priced.dueTodayCents} size="sm" note="today" />}
          <Price cents={priced.monthlyCents} per="month" size="sm" />
        </div>
        <div className="col-span-2 flex flex-wrap items-end gap-3 sm:col-start-2">
          <AutoSubmitSelect
            action={changeLinePlan}
            lineId={line.id}
            name="planId"
            label="Plan"
            required={!line.device}
            defaultValue={line.plan ? String(line.plan.id) : ""}
            options={[
              ...plans.map((plan) => ({
                value: String(plan.id),
                label: `${plan.name} (${formatPrice(plan.monthlyPriceCents)}/mo)`,
              })),
              ...(line.device ? [{ value: "", label: "No plan (phone only)" }] : []),
            ]}
            className="min-w-0 flex-1 basis-44 sm:max-w-64"
          />
          {line.device && (
            <AutoSubmitSelect
              action={changeLinePayment}
              lineId={line.id}
              name="payment"
              label="Payment"
              defaultValue={line.payment}
              options={[
                { value: "monthly", label: `Monthly, ${INSTALLMENT_MONTHS} months` },
                { value: "full", label: "Pay in full" },
              ]}
              className="min-w-0 flex-1 basis-44 sm:max-w-56"
            />
          )}
          <form action={removeLine} className="ml-auto">
            <input type="hidden" name="lineId" value={line.id} />
            <SubmitButton variant="quiet" pendingLabel="Removing…">
              Remove<span className="sr-only"> {title}</span>
            </SubmitButton>
          </form>
        </div>
      </div>

      {priced.adjustments.length > 0 && (
        <ul className="mt-4 space-y-1 rounded-2xl bg-success-soft px-4 py-3 text-sm" aria-label={`Promotions on line ${index + 1}`}>
          {priced.adjustments.map((a) => (
            <li key={a.slug} className="flex justify-between gap-3">
              <span>{a.title}</span>
              <span className="shrink-0 font-medium text-success">
                −{formatPrice(a.amountCents)}
                {a.target === "plan" ? `/mo${a.months ? ` for ${a.months} mo` : ""}` : ""}
                {a.target === "device" && line.payment === "monthly" ? " in bill credits" : ""}
              </span>
            </li>
          ))}
        </ul>
      )}
    </li>
  );
}
