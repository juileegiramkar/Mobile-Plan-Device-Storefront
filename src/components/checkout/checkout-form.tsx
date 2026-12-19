"use client";

import { useActionState } from "react";
import { SubmitButton } from "@/components/cart/submit-button";
import { placeOrder } from "@/lib/checkout/actions";
import { US_STATES, type CheckoutField, type CheckoutState } from "@/lib/checkout/schema";

function Field({
  name,
  label,
  state,
  autoComplete,
  type = "text",
  required = true,
  inputMode,
  className = "",
}: {
  name: CheckoutField;
  label: string;
  state: CheckoutState;
  autoComplete: string;
  type?: string;
  required?: boolean;
  inputMode?: "numeric" | "email";
  className?: string;
}) {
  const error = state?.errors?.[name];
  return (
    <div className={className}>
      <label htmlFor={name} className="mb-1 block text-sm font-medium">
        {label}
        {!required && <span className="font-normal text-muted"> (optional)</span>}
      </label>
      <input
        id={name}
        name={name}
        type={type}
        inputMode={inputMode}
        autoComplete={autoComplete}
        required={required}
        defaultValue={state?.values?.[name] ?? ""}
        aria-invalid={!!error}
        aria-describedby={error ? `${name}-error` : undefined}
        className="w-full rounded-xl border border-line px-3 py-2.5 aria-[invalid=true]:border-red-500"
      />
      {error && (
        <p id={`${name}-error`} className="mt-1 text-sm text-red-600">
          {error}
        </p>
      )}
    </div>
  );
}

export function CheckoutForm() {
  const [state, formAction] = useActionState<CheckoutState, FormData>(placeOrder, null);
  const values = state?.values;

  return (
    <form action={formAction} noValidate className="space-y-8">
      {state?.errors?.form && (
        <p role="alert" className="rounded-xl bg-red-50 px-4 py-3 text-sm text-red-700">
          {state.errors.form}
        </p>
      )}

      <fieldset className="space-y-4">
        <legend className="text-lg font-semibold">Contact</legend>
        <div className="grid gap-4 sm:grid-cols-2">
          <Field name="fullName" label="Full name" autoComplete="name" state={state} />
          <Field name="email" label="Email" type="email" inputMode="email" autoComplete="email" state={state} />
        </div>
      </fieldset>

      <fieldset className="space-y-4">
        <legend className="text-lg font-semibold">Shipping address</legend>
        <Field name="line1" label="Street address" autoComplete="address-line1" state={state} />
        <Field name="line2" label="Apartment, suite" autoComplete="address-line2" required={false} state={state} />
        <div className="grid gap-4 sm:grid-cols-[1fr_8rem_8rem]">
          <Field name="city" label="City" autoComplete="address-level2" state={state} />
          <div>
            <label htmlFor="state" className="mb-1 block text-sm font-medium">State</label>
            {/* React only applies a select's defaultValue on mount, so remount it
                with the submitted value after the form resets. */}
            <select
              key={values?.state ?? ""}
              id="state"
              name="state"
              autoComplete="address-level1"
              defaultValue={values?.state ?? ""}
              aria-invalid={!!state?.errors?.state}
              className="w-full rounded-xl border border-line bg-white px-3 py-2.5 aria-[invalid=true]:border-red-500"
            >
              <option value="" disabled>
                Select
              </option>
              {US_STATES.map((s) => (
                <option key={s} value={s}>
                  {s}
                </option>
              ))}
            </select>
            {state?.errors?.state && <p className="mt-1 text-sm text-red-600">{state.errors.state}</p>}
          </div>
          <Field name="zip" label="ZIP code" inputMode="numeric" autoComplete="postal-code" state={state} />
        </div>
      </fieldset>

      <fieldset className="space-y-2">
        <legend className="mb-2 text-lg font-semibold">Phone number</legend>
        {[
          { value: "new", label: "Get a new number" },
          { value: "transfer", label: "Keep my number (we'll email transfer steps)" },
        ].map((option) => (
          <label key={option.value} className="flex items-center gap-3 text-sm">
            <input
              type="radio"
              name="number"
              value={option.value}
              defaultChecked={(values?.number ?? "new") === option.value}
              className="size-4 accent-brand-600"
            />
            {option.label}
          </label>
        ))}
      </fieldset>

      <div className="rounded-2xl bg-surface p-4 text-sm">
        <p className="font-semibold">Payment</p>
        <p className="mt-1 text-muted">
          This is a demo store. No card is collected and nothing is charged; placing the order only saves it to the
          demo database.
        </p>
      </div>

      <div>
        <label className="flex items-start gap-3 text-sm">
          <input type="checkbox" name="agree" className="mt-0.5 size-4 accent-brand-600" />
          <span>I understand this is a demo order and no phone or service will be delivered.</span>
        </label>
        {state?.errors?.agree && <p className="mt-1 text-sm text-red-600">{state.errors.agree}</p>}
      </div>

      <SubmitButton pendingLabel="Placing order…" className="w-full sm:w-auto">
        Place order
      </SubmitButton>
    </form>
  );
}
