"use client";

import { useRouter } from "next/navigation";
import { useRef, useTransition } from "react";
import {
  BATTERY_OPTIONS,
  RAM_OPTIONS,
  SCREEN_SIZES,
  STORAGE_OPTIONS,
  YEAR_OPTIONS,
  parseFilters,
  phonesHref,
  type PhoneFilters,
  type SearchParams,
} from "@/lib/catalog/filters";
import { formatStorage } from "@/lib/format";

type Brand = { slug: string; name: string; count: number };

type Props = {
  filters: PhoneFilters;
  brands: Brand[];
  /** id the sort <select> uses to join this form. */
  formId: string;
};

const TOP_BRANDS = 10;

function Fieldset({ legend, children }: { legend: string; children: React.ReactNode }) {
  return (
    <fieldset className="border-t border-line py-4 first:border-t-0 first:pt-0">
      <legend className="mb-2 text-sm font-semibold">{legend}</legend>
      <div className="space-y-1.5 text-sm">{children}</div>
    </fieldset>
  );
}

function Check(props: { name: string; value: string; label: string; checked: boolean; type?: "checkbox" | "radio" }) {
  return (
    <label className="flex cursor-pointer items-center gap-2 text-muted hover:text-ink">
      <input
        type={props.type ?? "checkbox"}
        name={props.name}
        value={props.value}
        defaultChecked={props.checked}
        className="size-4 accent-brand-600"
      />
      <span>{props.label}</span>
    </label>
  );
}

/**
 * A plain GET form, so filtering works without JavaScript. With JavaScript,
 * each change navigates to the canonical URL for the new filters and the
 * server renders the filtered list.
 */
export function FilterPanel({ filters, brands, formId }: Props) {
  const formRef = useRef<HTMLFormElement>(null);
  const router = useRouter();
  const [pending, startTransition] = useTransition();

  function submit(form: HTMLFormElement) {
    const params: SearchParams = {};
    for (const [key, value] of new FormData(form)) {
      if (typeof value !== "string" || value === "") continue;
      const existing = params[key];
      params[key] = existing === undefined ? value : [existing, value].flat();
    }
    const next = parseFilters(params);
    startTransition(() => router.push(phonesHref({ ...next, page: 1 }), { scroll: false }));
  }

  const top = brands.slice(0, TOP_BRANDS);
  const rest = brands.slice(TOP_BRANDS);
  const restSelected = rest.some((b) => filters.brands.includes(b.slug));

  return (
    <form
      action="/phones"
      method="get"
      id={formId}
      ref={formRef}
      aria-busy={pending}
      onSubmit={(e) => {
        e.preventDefault();
        submit(e.currentTarget);
      }}
      onChange={(e) => {
        // Price inputs submit on blur or Enter instead of on every keystroke.
        if (e.target instanceof HTMLInputElement && e.target.type === "number") return;
        submit(e.currentTarget);
      }}
      className={pending ? "text-ink opacity-70 transition-opacity" : "text-ink"}
    >
      <Fieldset legend="Brand">
        {top.map((b) => (
          <Check key={b.slug} name="brand" value={b.slug} label={`${b.name} (${b.count})`} checked={filters.brands.includes(b.slug)} />
        ))}
        {rest.length > 0 && (
          <details open={restSelected} className="pt-1">
            <summary className="cursor-pointer text-sm font-medium text-brand-600">
              {rest.length} more brands
            </summary>
            <div className="mt-2 max-h-56 space-y-1.5 overflow-y-auto pr-1">
              {rest.map((b) => (
                <Check key={b.slug} name="brand" value={b.slug} label={`${b.name} (${b.count})`} checked={filters.brands.includes(b.slug)} />
              ))}
            </div>
          </details>
        )}
      </Fieldset>

      <Fieldset legend="Price">
        <div className="flex items-center gap-2">
          <label className="sr-only" htmlFor="min-price">Minimum price</label>
          <input
            id="min-price"
            type="number"
            name="min"
            min={0}
            step={50}
            placeholder="Min $"
            defaultValue={filters.minPrice ?? ""}
            onBlur={() => formRef.current && submit(formRef.current)}
            className="w-full rounded-lg border border-line px-2 py-1.5"
          />
          <span className="text-muted">to</span>
          <label className="sr-only" htmlFor="max-price">Maximum price</label>
          <input
            id="max-price"
            type="number"
            name="max"
            min={0}
            step={50}
            placeholder="Max $"
            defaultValue={filters.maxPrice ?? ""}
            onBlur={() => formRef.current && submit(formRef.current)}
            className="w-full rounded-lg border border-line px-2 py-1.5"
          />
        </div>
      </Fieldset>

      <Fieldset legend="Network">
        <Check name="5g" value="1" label="5G only" checked={filters.fiveG} />
      </Fieldset>

      <Fieldset legend="Operating system">
        <Check type="radio" name="os" value="" label="Any" checked={!filters.os} />
        <Check type="radio" name="os" value="android" label="Android" checked={filters.os === "android"} />
        <Check type="radio" name="os" value="ios" label="iOS" checked={filters.os === "ios"} />
      </Fieldset>

      <Fieldset legend="Storage">
        <div className="grid grid-cols-2 gap-1.5">
          {STORAGE_OPTIONS.map((gb) => (
            <Check key={gb} name="storage" value={String(gb)} label={formatStorage(gb)} checked={filters.storage.includes(gb)} />
          ))}
        </div>
      </Fieldset>

      <Fieldset legend="Memory (RAM)">
        <Check type="radio" name="ram" value="" label="Any" checked={!filters.minRam} />
        {RAM_OPTIONS.map((gb) => (
          <Check key={gb} type="radio" name="ram" value={String(gb)} label={`${gb} GB or more`} checked={filters.minRam === gb} />
        ))}
      </Fieldset>

      <Fieldset legend="Screen size">
        <Check type="radio" name="screen" value="" label="Any" checked={!filters.screen} />
        {Object.entries(SCREEN_SIZES).map(([key, size]) => (
          <Check key={key} type="radio" name="screen" value={key} label={size.label} checked={filters.screen === key} />
        ))}
      </Fieldset>

      <Fieldset legend="Battery">
        <Check type="radio" name="battery" value="" label="Any" checked={!filters.minBattery} />
        {BATTERY_OPTIONS.map((mah) => (
          <Check key={mah} type="radio" name="battery" value={String(mah)} label={`${mah.toLocaleString("en-US")} mAh or more`} checked={filters.minBattery === mah} />
        ))}
      </Fieldset>

      <Fieldset legend="Release year">
        <div className="grid grid-cols-2 gap-1.5">
          {YEAR_OPTIONS.map((year) => (
            <Check key={year} name="year" value={String(year)} label={String(year)} checked={filters.years.includes(year)} />
          ))}
        </div>
      </Fieldset>

      <button
        type="submit"
        className="mt-2 w-full rounded-full bg-brand-600 px-4 py-2 text-sm font-semibold text-white hover:bg-brand-700"
      >
        Apply filters
      </button>
    </form>
  );
}
