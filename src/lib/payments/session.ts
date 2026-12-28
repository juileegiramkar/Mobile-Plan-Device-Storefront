import type Stripe from "stripe";
import { SITE_NAME } from "@/lib/site";

export const TEST_CARD = "4242 4242 4242 4242";

/** Stripe's smallest charge in US dollars. */
const MIN_CHARGE_CENTS = 50;

export function isTestKey(key: string): boolean {
  return /^(sk|rk)_test_/.test(key);
}

export type PayableOrder = {
  id: string;
  email: string;
  dueTodayCents: number;
  /** What is being bought, one entry per line. */
  items: string[];
};

/**
 * Options for Stripe's hosted payment page. It charges what is due today, or
 * only saves the card when that is nothing (phones paid monthly are often $0
 * today). Cards only: other methods can take days to confirm.
 */
export function sessionParams(order: PayableOrder, origin: string): Stripe.Checkout.SessionCreateParams {
  const shared: Stripe.Checkout.SessionCreateParams = {
    allowed_payment_method_types: ["card"],
    // Link would add bank and pay-later options next to the card.
    wallet_options: { link: { display: "never" } },
    branding_settings: { display_name: SITE_NAME },
    customer_email: order.email,
    client_reference_id: order.id,
    metadata: { order_id: order.id },
    locale: "en",
    success_url: `${origin}/checkout/complete?session_id={CHECKOUT_SESSION_ID}`,
    cancel_url: `${origin}/checkout?payment=canceled`,
    custom_text: {
      submit: {
        message: `Demo store: no money moves and nothing ships. Use the test card ${TEST_CARD}, any future date and any CVC. Do not enter a real card.`,
      },
    },
  };
  if (order.dueTodayCents < MIN_CHARGE_CENTS) {
    return {
      ...shared,
      mode: "setup",
      currency: "usd",
      // Stripe's notice says the card will be charged later. This store never does.
      consent_collection: { payment_method_reuse_agreement: { position: "hidden" } },
    };
  }
  return {
    ...shared,
    mode: "payment",
    line_items: [
      {
        quantity: 1,
        price_data: {
          currency: "usd",
          unit_amount: order.dueTodayCents,
          product_data: { name: "Due today", description: order.items.join("; ").slice(0, 500) },
        },
      },
    ],
  };
}

/** True once the shopper has finished the page and any charge went through. */
export function isSettled(session: Pick<Stripe.Checkout.Session, "status" | "payment_status">): boolean {
  return session.status === "complete" && session.payment_status !== "unpaid";
}

/** The card used, from a session with its payment method expanded. */
export function cardFrom(
  session: Pick<Stripe.Checkout.Session, "payment_intent" | "setup_intent">,
): { brand: string; last4: string } | null {
  const intent = session.payment_intent ?? session.setup_intent;
  const method = intent && typeof intent === "object" ? intent.payment_method : null;
  const card = method && typeof method === "object" ? method.card : null;
  return card ? { brand: card.brand, last4: card.last4 } : null;
}
