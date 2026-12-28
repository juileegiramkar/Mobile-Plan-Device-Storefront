import type Stripe from "stripe";
import { completeOrder } from "@/lib/payments/orders";
import { getStripe } from "@/lib/payments/stripe";

/**
 * Stripe calls this when a payment finishes, so the order completes even if
 * the shopper closes the tab before coming back. Optional: returns 404 until
 * STRIPE_WEBHOOK_SECRET is set.
 */
export async function POST(request: Request) {
  const stripe = getStripe();
  const secret = process.env.STRIPE_WEBHOOK_SECRET;
  if (!stripe || !secret) return new Response(null, { status: 404 });

  let event: Stripe.Event;
  try {
    event = stripe.webhooks.constructEvent(
      await request.text(),
      request.headers.get("stripe-signature") ?? "",
      secret,
    );
  } catch {
    return new Response("Invalid signature", { status: 400 });
  }

  // An error here returns a 500, and Stripe sends the event again later.
  if (event.type === "checkout.session.completed") await completeOrder(stripe, event.data.object.id);
  return new Response(null, { status: 204 });
}
