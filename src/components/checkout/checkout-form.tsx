"use client";

import { Checkbox, ErrorSummary, FormSection, RadioGroup, SelectField, TextField } from "@aster/react";
import { useActionState, useEffect, useRef } from "react";
import { SubmitButton } from "@/components/cart/submit-button";
import { placeOrder } from "@/lib/checkout/actions";
import { TEST_CARD } from "@/lib/payments/session";
import { US_STATES, type CheckoutField, type CheckoutState } from "@/lib/checkout/schema";

const STATE_OPTIONS = US_STATES.map((state) => ({ value: state, label: state }));

type Props = {
  /** The next step asks for a card, on Stripe's page. */
  cardStep: boolean;
  /** Details from an earlier try, when the shopper comes back from the payment page. */
  saved?: Partial<Record<CheckoutField, string>>;
};

export function CheckoutForm({ cardStep, saved }: Props) {
  const [state, formAction] = useActionState<CheckoutState, FormData>(placeOrder, saved ? { values: saved } : null);
  const errors = state?.errors ?? {};
  const summary = useRef<HTMLDivElement>(null);

  // Take the shopper to what went wrong; the summary links to each field.
  useEffect(() => {
    if (state?.errors) summary.current?.focus();
  }, [state]);

  const field = (name: CheckoutField) => ({
    id: name,
    name,
    error: errors[name],
    defaultValue: state?.values?.[name],
  });

  return (
    // React resets a form after its action. What was typed should stay when there are errors.
    <form action={formAction} onReset={(event) => event.preventDefault()} noValidate className="grid content-start gap-8">
      <ErrorSummary
        ref={summary}
        errors={Object.entries(errors).map(([name, message]) => ({
          message,
          fieldId: name === "form" ? undefined : name,
        }))}
      />

      <FormSection title="Contact">
        <div className="grid gap-4 sm:grid-cols-2">
          <TextField {...field("fullName")} label="Full name" autoComplete="name" />
          <TextField {...field("email")} label="Email" type="email" autoComplete="email" />
        </div>
      </FormSection>

      <FormSection title="Shipping address">
        <TextField {...field("line1")} label="Street address" autoComplete="address-line1" />
        <TextField {...field("line2")} label="Apartment, suite" autoComplete="address-line2" required={false} />
        <div className="grid gap-4 sm:grid-cols-[1fr_8rem_8rem]">
          <TextField {...field("city")} label="City" autoComplete="address-level2" />
          <SelectField
            {...field("state")}
            label="State"
            options={STATE_OPTIONS}
            prompt="Select"
            autoComplete="address-level1"
          />
          <TextField {...field("zip")} label="ZIP code" inputMode="numeric" autoComplete="postal-code" />
        </div>
      </FormSection>

      <RadioGroup
        {...field("number")}
        legend="Phone number"
        defaultValue={state?.values?.number ?? "new"}
        options={[
          { value: "new", label: "Get a new number" },
          { value: "transfer", label: "Keep my number", hint: "We'll email transfer steps" },
        ]}
      />

      <div className="rounded-2xl bg-surface p-4 text-sm">
        <p className="font-semibold">Payment</p>
        <p className="mt-1 text-muted">
          {cardStep ? (
            <>
              Next you&rsquo;ll enter a card on Stripe&rsquo;s page. This is a demo store, so it only takes test cards
              and nothing is charged. Use <span className="font-medium text-ink">{TEST_CARD}</span> with any future
              date and any CVC, not a real card.
            </>
          ) : (
            <>
              This is a demo store. No card is collected and nothing is charged; placing the order only saves it to the
              demo database.
            </>
          )}
        </p>
      </div>

      <Checkbox
        id="agree"
        name="agree"
        error={errors.agree}
        label="I understand this is a demo order and no phone or service will be delivered."
        required
      />

      <div>
        {cardStep ? (
          <SubmitButton pendingLabel="Opening payment…">Continue to payment</SubmitButton>
        ) : (
          <SubmitButton pendingLabel="Placing order…">Place order</SubmitButton>
        )}
      </div>
    </form>
  );
}
