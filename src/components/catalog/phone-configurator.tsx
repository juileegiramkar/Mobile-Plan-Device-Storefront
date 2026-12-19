"use client";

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

function Option({
  name,
  value,
  checked,
  onChange,
  children,
}: {
  name: string;
  value: string;
  checked: boolean;
  onChange: () => void;
  children: React.ReactNode;
}) {
  return (
    <label
      className={`flex cursor-pointer items-center justify-between gap-3 rounded-xl border px-4 py-3 text-sm transition-colors ${
        checked ? "border-brand-600 bg-brand-50 ring-1 ring-brand-600" : "border-line hover:border-ink/40"
      }`}
    >
      <input type="radio" name={name} value={value} checked={checked} onChange={onChange} className="sr-only" />
      {children}
    </label>
  );
}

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
          <legend className="mb-2 text-sm font-semibold">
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
                  className="block size-9 rounded-full border border-black/15 ring-offset-2 peer-checked:ring-2 peer-checked:ring-brand-600 peer-focus-visible:ring-2 peer-focus-visible:ring-ink"
                  style={{ backgroundColor: c.swatch }}
                />
                <span className="sr-only">{c.name}</span>
              </label>
            ))}
          </div>
        </fieldset>

        <fieldset>
          <legend className="mb-2 text-sm font-semibold">Storage</legend>
          <div className="grid gap-2 sm:grid-cols-2">
            {variants.map((v) => (
              <Option key={v.id} name="variantChoice" value={String(v.id)} checked={v.id === variant.id} onChange={() => setVariantId(v.id)}>
                <span>
                  <span className="font-semibold">{formatStorage(v.storageGb)}</span>
                  <span className="block text-xs text-muted">{formatRam(v.ramGb)} RAM</span>
                </span>
                <span className="font-medium">{formatPrice(v.priceCents)}</span>
              </Option>
            ))}
          </div>
        </fieldset>

        <fieldset>
          <legend className="mb-2 text-sm font-semibold">Payment</legend>
          <div className="grid gap-2">
            <Option name="paymentChoice" value="monthly" checked={payment === "monthly"} onChange={() => setPayment("monthly")}>
              <span>
                <span className="font-semibold">Pay monthly</span>
                <span className="block text-xs text-muted">$0 down, 0% APR for {INSTALLMENT_MONTHS} months</span>
              </span>
              <span className="font-medium">{formatPrice(monthlyInstallment(variant.priceCents))}/mo</span>
            </Option>
            <Option name="paymentChoice" value="full" checked={payment === "full"} onChange={() => setPayment("full")}>
              <span>
                <span className="font-semibold">Pay in full</span>
                <span className="block text-xs text-muted">One payment at checkout</span>
              </span>
              <span className="font-medium">{formatPrice(variant.priceCents)}</span>
            </Option>
          </div>
        </fieldset>

        {children}
      </div>
    </div>
  );
}
