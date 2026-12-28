import type Stripe from "stripe";
import { describe, expect, it } from "vitest";
import { cardFrom, isSettled, isTestKey, sessionParams } from "./session";

const order = {
  id: "0b7e6f0a-0000-4000-8000-000000000001",
  email: "test@example.com",
  dueTodayCents: 34900,
  items: ["Pixel 5 on Unlimited Plus", "Your own phone on Essentials"],
};

describe("isTestKey", () => {
  it("accepts only test keys", () => {
    expect(isTestKey("sk_test_abc")).toBe(true);
    expect(isTestKey("rk_test_abc")).toBe(true);
    expect(isTestKey("sk_live_abc")).toBe(false);
    expect(isTestKey("rk_live_sk_test_abc")).toBe(false);
    expect(isTestKey("pk_test_abc")).toBe(false);
  });
});

describe("sessionParams", () => {
  it("charges what is due today, on cards only", () => {
    const params = sessionParams(order, "https://store.example");
    expect(params.mode).toBe("payment");
    expect(params.allowed_payment_method_types).toEqual(["card"]);
    expect(params.line_items).toHaveLength(1);
    expect(params.line_items![0].price_data).toMatchObject({ currency: "usd", unit_amount: 34900 });
    expect(params.metadata).toEqual({ order_id: order.id });
  });

  it("only saves the card when nothing is due today", () => {
    const params = sessionParams({ ...order, dueTodayCents: 0 }, "https://store.example");
    expect(params.mode).toBe("setup");
    expect(params.currency).toBe("usd");
    expect(params.line_items).toBeUndefined();
  });

  it("returns to the address the shopper came from", () => {
    const params = sessionParams(order, "https://preview.example");
    // Stripe fills in the placeholder, so it must not be URL-encoded.
    expect(params.success_url).toBe("https://preview.example/checkout/complete?session_id={CHECKOUT_SESSION_ID}");
    expect(params.cancel_url).toBe("https://preview.example/checkout?payment=canceled");
  });
});

describe("isSettled", () => {
  it.each([
    ["complete", "paid", true],
    ["complete", "no_payment_required", true],
    ["complete", "unpaid", false],
    ["open", "unpaid", false],
    ["open", "no_payment_required", false],
    ["expired", "unpaid", false],
  ] as const)("%s and %s: %s", (status, payment_status, expected) => {
    expect(isSettled({ status, payment_status })).toBe(expected);
  });
});

describe("cardFrom", () => {
  const intent = { payment_method: { card: { brand: "visa", last4: "4242" } } };

  it("reads the card from a charge or from a saved card", () => {
    const paid = { payment_intent: intent as Stripe.PaymentIntent, setup_intent: null };
    const saved = { payment_intent: null, setup_intent: intent as Stripe.SetupIntent };
    expect(cardFrom(paid)).toEqual({ brand: "visa", last4: "4242" });
    expect(cardFrom(saved)).toEqual({ brand: "visa", last4: "4242" });
  });

  it("returns null when the details were not included", () => {
    expect(cardFrom({ payment_intent: "pi_123", setup_intent: null })).toBeNull();
  });
});
