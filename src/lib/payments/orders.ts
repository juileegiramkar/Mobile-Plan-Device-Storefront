import "server-only";
import { and, eq } from "drizzle-orm";
import { cookies } from "next/headers";
import type Stripe from "stripe";
import { db, schema } from "@/db";
import { CART_COOKIE, getCartId } from "@/lib/cart/queries";
import { recordConversion } from "@/lib/experiments/events";
import { isUuid } from "@/lib/visitor";
import { cardFrom, isSettled } from "./session";

const { orders, carts } = schema;

/**
 * Asks Stripe how a payment went and, if it is done, completes its order and
 * deletes the cart. Never trusts the caller: the return page and the webhook
 * both pass only a session id. Safe to run more than once.
 */
export async function completeOrder(stripe: Stripe, sessionId: string) {
  const session = await stripe.checkout.sessions.retrieve(sessionId, {
    expand: ["payment_intent.payment_method", "setup_intent.payment_method"],
  });
  const orderId = session.metadata?.order_id;
  if (!isUuid(orderId) || !isSettled(session)) return null;

  const card = cardFrom(session);
  const [completed] = await db()
    .update(orders)
    .set({ paymentStatus: "complete", stripeSessionId: session.id, cardBrand: card?.brand, cardLast4: card?.last4 })
    .where(and(eq(orders.id, orderId), eq(orders.paymentStatus, "pending")))
    .returning({ cartId: orders.cartId });
  if (completed?.cartId) await db().delete(carts).where(eq(carts.id, completed.cartId));

  const [order] = await db().select().from(orders).where(eq(orders.id, orderId));
  return order ?? null;
}

/**
 * Empties the buyer's cart badge and counts the sale in the A/B test. Does
 * nothing for anyone else, whose browser does not hold the order's cart. Only
 * callable where cookies can be written.
 */
export async function leaveCart(order: typeof orders.$inferSelect) {
  if (!order.cartId || order.cartId !== (await getCartId())) return;
  (await cookies()).delete(CART_COOKIE);
  const { lines } = order.summary as { lines: { plan: string | null }[] };
  if (lines.some((line) => line.plan)) await recordConversion("checkout");
}

/** The order a shopper started paying for but has not finished, if any. */
export async function getPendingOrder(cartId: string) {
  const [order] = await db()
    .select()
    .from(orders)
    .where(and(eq(orders.cartId, cartId), eq(orders.paymentStatus, "pending")));
  return order ?? null;
}
