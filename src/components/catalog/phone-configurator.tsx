"use client";

import { RadioGroup } from "@aster/react";
import { useState } from "react";
import type { DeviceColor } from "@/db/schema";
import { INSTALLMENT_MONTHS, formatPrice, formatRam, formatStorage, monthlyInstallment } from "@/lib/format";
import { DeviceImage } from "./device-image";

export type ConfiguratorVariant = { id: number; storageGb: number; ramGb: number; priceCents: number };

type Props = {
  name: string;
  colors: DeviceColor[];
  variants: ConfiguratorVariant[];
  /** Title block shown above the options. */
  header: React.ReactNode;
  /** Rendered under the price summary, e.g. the plan picker and add-to-cart button. */
  children?: React.ReactNode;
};

export function PhoneConfigurator({ name, colors, variants, header, children }: Props) {
  const [colorIndex, setColorIndex] = useState(0);
  const [variantId, setVariantId] = useState(variants[0].id);
  const [payment, setPayment] = useState<"monthly" | "full">("monthly");

  const color = colors[colorIndex];
  const variant = variants.find((v) => v.id === variantId) ?? variants[0];

  return (
    <div className="grid gap-8 md:grid-cols-2 md:gap-12">
      <div className="md:sticky md:top-24 md:self-start">
        <div className="aspect-[4/5] rounded-3xl bg-surface">
          <DeviceImage
            imageKey={color.imageKey}
            alt={`${name} in ${color.name}`}
            sizes="(min-width: 1280px) 600px, (min-width: 768px) 45vw, 100vw"
            highPriority
            className="size-full object-contain p-6"
          />
        </div>
      </div>

      <div className="space-y-6">
        {header}
        <input type="hidden" name="variantId" value={variant.id} />
        <input type="hidden" name="color" value={color.name} />
        <input type="hidden" name="payment" value={payment} />

        <fieldset>
          <legend className="mb-2 text-sm font-medium">
            Color: <span className="font-normal text-muted">{color.name}</span>
          </legend>
          <div className="flex flex-wrap gap-2">
            {colors.map((c, i) => (
              <label key={c.name} title={c.name} className="cursor-pointer">
                <input
                  type="radio"
                  name="colorChoice"
                  value={c.name}
                  checked={i === colorIndex}
                  onChange={() => setColorIndex(i)}
                  className="peer sr-only"
                />
                <span
                  className="block size-9 rounded-full border border-black/15 ring-offset-2 peer-checked:ring-2 peer-checked:ring-brand peer-focus-visible:ring-2 peer-focus-visible:ring-ink"
                  style={{ backgroundColor: c.swatch }}
                />
                <span className="sr-only">{c.name}</span>
              </label>
            ))}
          </div>
        </fieldset>

        <RadioGroup
          legend="Storage"
          name="variantChoice"
          value={String(variant.id)}
          onValueChange={(id) => setVariantId(Number(id))}
          options={variants.map((v) => ({
            value: String(v.id),
            label: formatStorage(v.storageGb),
            hint: `${formatRam(v.ramGb)} RAM`,
            aside: formatPrice(v.priceCents),
          }))}
        />

        <RadioGroup
          legend="Payment"
          name="paymentChoice"
          value={payment}
          onValueChange={(value) => setPayment(value === "full" ? "full" : "monthly")}
          options={[
            {
              value: "monthly",
              label: "Pay monthly",
              hint: `$0 down, 0% APR for ${INSTALLMENT_MONTHS} months`,
              aside: `${formatPrice(monthlyInstallment(variant.priceCents))}/mo`,
            },
            {
              value: "full",
              label: "Pay in full",
              hint: "One payment at checkout",
              aside: formatPrice(variant.priceCents),
            },
          ]}
        />

        {children}
      </div>
    </div>
  );
}
