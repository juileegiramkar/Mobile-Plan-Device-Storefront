import "server-only";
import Stripe from "stripe";
import { isTestKey } from "./session";

let client: Stripe | undefined;

/**
 * The Stripe client, or null when checkout should skip the card step: no key
 * is set, or the key is a live one. This store sells nothing, so it must never
 * be able to charge a real card.
 */
export function getStripe(): Stripe | null {
  const key = process.env.STRIPE_SECRET_KEY;
  if (!key) return null;
  if (!isTestKey(key)) {
    console.error("STRIPE_SECRET_KEY is not a test key (sk_test_ or rk_test_). Checkout will not ask for a card.");
    return null;
  }
  client ??= new Stripe(key);
  return client;
}
